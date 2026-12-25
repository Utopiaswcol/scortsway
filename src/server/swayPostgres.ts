import pg from 'pg';

const SCORTSWAY_REF = 'lbimslqxpmuzaivcmalb';
const OTHER_PROJECT_REFS = ['qvuvtrpytvbhfwmwhvja', 'nrlfzcqsxqjkcekgmtuj'];

export type PostgresProbe = {
  configured: boolean;
  reachable: boolean;
  users: number | null;
  error: string;
};

let pool: pg.Pool | null = null;

export function postgresUrlConfigured(): boolean {
  return Boolean(databaseUrl());
}

function databaseUrl(): string {
  return String(process.env.DATABASE_URL || '').trim();
}

function sanitizedError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'error');
  return raw
    .replace(/postgresql:\/\/\S+/gi, '[oculto]')
    .replace(/password[=:]\s*\S+/gi, 'password=[oculto]')
    .slice(0, 180);
}

function assertScortswayUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('DATABASE_URL no es una URL válida.');
  }
  const haystack = `${parsed.hostname} ${decodeURIComponent(parsed.username)}`;
  if (OTHER_PROJECT_REFS.some((ref) => haystack.includes(ref))) {
    throw new Error('DATABASE_URL apunta a otro proyecto. Usa solo el proyecto de Scortsway.');
  }
  if (!haystack.includes(SCORTSWAY_REF)) {
    throw new Error('DATABASE_URL no corresponde al proyecto de Scortsway.');
  }
  if (parsed.port === '6543') {
    throw new Error('Usa el Session pooler en el puerto 5432. El puerto 6543 no sirve para este servidor.');
  }
}

export function postgresPool(): pg.Pool | null {
  const url = databaseUrl();
  if (!url) return null;
  if (pool) return pool;
  assertScortswayUrl(url);
  pool = new pg.Pool({
    connectionString: url,
    max: 4,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
    ssl: url.includes('supabase.') ? { rejectUnauthorized: false } : undefined,
  });
  pool.on('error', (err) => {
    console.error('[sway-db] conexión Postgres inactiva:', sanitizedError(err));
  });
  return pool;
}

export async function probePostgres(): Promise<PostgresProbe> {
  if (!postgresUrlConfigured()) {
    return { configured: false, reachable: false, users: null, error: '' };
  }
  try {
    const active = postgresPool();
    if (!active) return { configured: false, reachable: false, users: null, error: '' };
    const result = await active.query<{ users: number }>('select count(*)::int as users from public.users');
    const users = Number(result.rows[0]?.users ?? 0);
    return { configured: true, reachable: true, users, error: '' };
  } catch (err) {
    return { configured: true, reachable: false, users: null, error: sanitizedError(err) };
  }
}
