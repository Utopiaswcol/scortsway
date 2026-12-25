import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';

export type SwayRunResult = { changes: number; lastInsertRowid: number };

export type SwayStatement = {
  get: (...params: unknown[]) => unknown;
  all: (...params: unknown[]) => unknown[];
  run: (...params: unknown[]) => SwayRunResult;
};

export type SwayDatabase = {
  prepare: (sql: string) => SwayStatement;
  exec: (sql: string) => void;
};

const workerPath = path.join(process.cwd(), 'src', 'server', 'swayPgWorker.mjs');
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sway-pg-'));
const reqPath = path.join(workDir, 'req.json');
const resPath = path.join(workDir, 'res.json');
const flagBuffer = new SharedArrayBuffer(4);
const flag = new Int32Array(flagBuffer);

let worker: Worker | null = null;

function call(request: Record<string, unknown>) {
  if (!worker) throw new Error('El trabajador de Postgres no está iniciado.');
  fs.writeFileSync(reqPath, JSON.stringify(request));
  Atomics.store(flag, 0, 0);
  worker.postMessage({ reqPath, resPath, sab: flagBuffer });
  const waited = Atomics.wait(flag, 0, 0, 30000);
  if (waited === 'timed-out') throw new Error('Postgres no respondió a tiempo.');
  const payload = JSON.parse(fs.readFileSync(resPath, 'utf8')) as { ok: boolean; error?: string; result?: { rows?: unknown[]; changes?: number; lastInsertRowid?: number } };
  if (!payload.ok) throw new Error(payload.error || 'Error de Postgres.');
  return payload.result || {};
}

export function openPostgresDatabase(url: string): SwayDatabase {
  if (!worker) {
    worker = new Worker(workerPath);
    worker.on('error', (error) => {
      console.error('[sway-db] trabajador Postgres:', error.message);
    });
  }
  call({ op: 'connect', url });
  return {
    prepare(sql: string) {
      return {
        get(...params: unknown[]) {
          const result = call({ op: 'query', sql, params });
          return result.rows?.[0];
        },
        all(...params: unknown[]) {
          const result = call({ op: 'query', sql, params });
          return result.rows || [];
        },
        run(...params: unknown[]) {
          const result = call({ op: 'query', sql, params });
          return {
            changes: Number(result.changes || 0),
            lastInsertRowid: Number(result.lastInsertRowid || 0),
          };
        },
      };
    },
    exec(sql: string) {
      call({ op: 'exec', sql });
    },
  };
}
