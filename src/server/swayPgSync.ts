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

let worker: Worker | null = null;
let databaseUrl = '';
let callSeq = 0;

function startWorker() {
  const next = new Worker(workerPath);
  next.on('error', (error) => {
    console.error('[sway-db] trabajador Postgres:', error.message);
  });
  next.on('exit', () => {
    if (worker === next) worker = null;
  });
  worker = next;
}

function dropWorker() {
  const current = worker;
  worker = null;
  if (!current) return;
  void current.terminate();
}

function call(request: Record<string, unknown>) {
  if (!worker) {
    if (!databaseUrl) throw new Error('El trabajador de Postgres no está iniciado.');
    startWorker();
    if (request.op !== 'connect') call({ op: 'connect', url: databaseUrl });
  }
  if (!worker) throw new Error('El trabajador de Postgres no está iniciado.');
  callSeq += 1;
  const reqPath = path.join(workDir, `req-${callSeq}.json`);
  const resPath = path.join(workDir, `res-${callSeq}.json`);
  const flagBuffer = new SharedArrayBuffer(4);
  const flag = new Int32Array(flagBuffer);
  fs.writeFileSync(reqPath, JSON.stringify(request));
  Atomics.store(flag, 0, 0);
  worker.postMessage({ reqPath, resPath, sab: flagBuffer });
  const waitMs = request.op === 'exec' ? 60000 : 20000;
  const waited = Atomics.wait(flag, 0, 0, waitMs);
  if (waited === 'timed-out') {
    dropWorker();
    throw new Error('Postgres no respondió a tiempo.');
  }
  const payload = JSON.parse(fs.readFileSync(resPath, 'utf8')) as { ok: boolean; error?: string; result?: { rows?: unknown[]; changes?: number; lastInsertRowid?: number } };
  try {
    fs.unlinkSync(reqPath);
    fs.unlinkSync(resPath);
  } catch {
    /* ignore cleanup */
  }
  if (!payload.ok) throw new Error(payload.error || 'Error de Postgres.');
  return payload.result || {};
}

export function openPostgresDatabase(url: string): SwayDatabase {
  databaseUrl = url;
  if (!worker) startWorker();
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
