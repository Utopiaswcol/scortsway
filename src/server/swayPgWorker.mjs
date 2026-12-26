import fs from 'node:fs';
import { parentPort } from 'node:worker_threads';
import pg from 'pg';

pg.types.setTypeParser(20, (value) => Number(value));
pg.types.setTypeParser(1700, (value) => Number(value));

const ID_TABLES = new Set([
  'users', 'posts', 'comments', 'messages', 'gallery', 'events', 'verifications',
  'verification_requests', 'password_resets', 'email_verification_codes',
  'membership_purchases', 'post_reports', 'user_reports', 'token_transactions',
  'payout_requests', 'token_ledger', 'payments', 'payment_events', 'notifications',
  'token_withdrawals', 'content_purchases', 'education_posts', 'security_audit_logs',
]);

const UTC_NOW = `to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')`;

let client = null;

function utcShift(amount, unit) {
  const n = Number(amount);
  const interval = `${Math.abs(n)} ${unit}`;
  const op = n < 0 ? '-' : '+';
  return `to_char(timezone('utc', now()) ${op} interval '${interval}', 'YYYY-MM-DD HH24:MI:SS')`;
}

function translateSql(sql) {
  let text = String(sql || '').trim();
  if (!text) return { kind: 'empty' };

  const pragma = text.match(/^PRAGMA\s+table_info\((\w+)\)\s*;?$/i);
  if (pragma) {
    return {
      kind: 'query',
      sql: `select column_name as name from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position`,
      params: [pragma[1]],
    };
  }
  if (/^PRAGMA\b/i.test(text)) return { kind: 'empty' };

  const create = text.match(/^CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+(\w+)/i);
  if (create) return { kind: 'skip-existing-table', table: create[1] };

  text = text.replace(/^BEGIN\s+IMMEDIATE\b/i, 'BEGIN');
  text = text.replace(/datetime\(\s*'now'\s*,\s*'(-?\d+)\s+(hours?|days?|minutes?)'\s*\)/gi, (_all, amount, unit) => utcShift(amount, unit));
  text = text.replace(/datetime\(\s*'now'\s*\)/gi, UTC_NOW);

  const ignore = /^INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(text);
  if (ignore) text = text.replace(/^INSERT\s+OR\s+IGNORE\s+INTO\b/i, 'INSERT INTO');

  let index = 0;
  let out = '';
  let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      out += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === '?') {
      index += 1;
      out += `$${index}`;
      continue;
    }
    out += ch;
  }
  text = out;

  if (ignore && !/\bON\s+CONFLICT\b/i.test(text)) text += ' ON CONFLICT DO NOTHING';

  const insert = text.match(/^INSERT\s+INTO\s+(\w+)/i);
  if (insert && ID_TABLES.has(insert[1]) && !/\bRETURNING\b/i.test(text)) text += ' RETURNING id';

  return { kind: 'query', sql: text, params: null };
}

function splitStatements(sql) {
  const parts = [];
  let current = '';
  let quote = '';
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (quote) {
      current += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '-' && next === '-') {
      while (i < sql.length && sql[i] !== '\n') i += 1;
      current += '\n';
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ';') {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

async function tableExists(name) {
  const result = await client.query(
    `select 1 from information_schema.tables where table_schema = 'public' and table_name = $1`,
    [name],
  );
  return result.rowCount > 0;
}

async function runQuery(sql, params) {
  const translated = translateSql(sql);
  if (translated.kind === 'empty') return { rows: [], changes: 0, lastInsertRowid: 0 };
  if (translated.kind === 'skip-existing-table') {
    if (await tableExists(translated.table)) return { rows: [], changes: 0, lastInsertRowid: 0 };
    throw new Error(`Falta la tabla ${translated.table} en Postgres.`);
  }
  const values = translated.params || params || [];
  const result = await client.query(translated.sql, values);
  const lastId = result.rows?.[0]?.id;
  return {
    rows: result.rows || [],
    changes: result.rowCount || 0,
    lastInsertRowid: lastId == null ? 0 : Number(lastId),
  };
}

async function handle(request) {
  if (request.op === 'connect') {
    client = new pg.Client({
      connectionString: request.url,
      ssl: String(request.url).includes('supabase.') ? { rejectUnauthorized: false } : undefined,
      connectionTimeoutMillis: 8000,
      query_timeout: 12000,
    });
    await client.connect();
    await client.query('select 1');
    await client.query("set statement_timeout = 12000");
    await client.query("set idle_in_transaction_session_timeout = 12000");
    return {};
  }
  if (!client) throw new Error('Postgres no está conectado.');
  if (request.op === 'exec') {
    for (const statement of splitStatements(request.sql)) await runQuery(statement, []);
    return {};
  }
  if (request.op === 'query') return runQuery(request.sql, request.params || []);
  throw new Error('Operación Postgres desconocida.');
}

let queue = Promise.resolve();

parentPort.on('message', (message) => {
  queue = queue.then(() => respond(message)).catch(() => {});
});

async function respond(message) {
  const flag = new Int32Array(message.sab);
  try {
    const request = JSON.parse(fs.readFileSync(message.reqPath, 'utf8'));
    const result = await handle(request);
    fs.writeFileSync(message.resPath, JSON.stringify({ ok: true, result }));
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    fs.writeFileSync(message.resPath, JSON.stringify({ ok: false, error: text.replace(/postgresql:\/\/\S+/gi, '[oculto]') }));
  }
  Atomics.store(flag, 0, 1);
  Atomics.notify(flag, 0);
}
