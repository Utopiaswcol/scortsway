import { createHash } from 'node:crypto';
import type { Request } from 'express';
import type { SwayDatabase } from './swayPgSync';

interface RateBucket {
  hits: Map<string, number[]>;
}

const buckets = new Map<string, RateBucket>();

function bucketOf(name: string): RateBucket {
  let b = buckets.get(name);
  if (!b) {
    b = { hits: new Map() };
    buckets.set(name, b);
  }
  return b;
}

// Periodic cleanup so long-running processes never leak rate-limit memory.
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const bucket of buckets.values()) {
    for (const [key, list] of bucket.hits.entries()) {
      const kept = list.filter((ts) => ts >= cutoff);
      if (kept.length === 0) bucket.hits.delete(key);
      else bucket.hits.set(key, kept);
    }
  }
}, 10 * 60 * 1000).unref();

/** Privacy-preserving IP fingerprint (never stores raw IP addresses). */
export function hashClientIp(req: Request, salt = 'sway-sec-v1'): string {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const raw = forwarded || req.ip || req.socket?.remoteAddress || 'unknown';
  return createHash('sha256').update(`${salt}:${raw}`).digest('hex').slice(0, 16);
}

/** Fuera de producción el tope sube para poder probar sin bloqueos. En producción se respeta el límite pedido. */
const TEST_RATE_LIMIT = 200;

function effectiveLimit(maxRequests: number): number {
  if (process.env.NODE_ENV === 'production') return maxRequests;
  return Math.max(maxRequests, TEST_RATE_LIMIT);
}

/** Sliding-window rate limiter. Returns whether the request is allowed. */
export function checkRateLimit(
  bucketName: string,
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const limit = effectiveLimit(maxRequests);
  const now = Date.now();
  const bucket = bucketOf(bucketName);
  const cutoff = now - windowMs;
  const list = (bucket.hits.get(key) || []).filter((ts) => ts > cutoff);
  if (list.length >= limit) {
    const oldest = list[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    bucket.hits.set(key, list);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }
  list.push(now);
  bucket.hits.set(key, list);
  return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, limit - list.length) };
}

/** Peek failure count without recording a new hit (used for login lockout). */
export function isLockedOut(bucketName: string, key: string, maxFailures: number, windowMs: number): { locked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = bucketOf(bucketName);
  const cutoff = now - windowMs;
  const list = (bucket.hits.get(key) || []).filter((ts) => ts > cutoff);
  bucket.hits.set(key, list);
  if (list.length >= effectiveLimit(maxFailures)) {
    const oldest = list[0] || now;
    return { locked: true, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordFailure(bucketName: string, key: string, windowMs: number) {
  const now = Date.now();
  const bucket = bucketOf(bucketName);
  const cutoff = now - windowMs;
  const list = (bucket.hits.get(key) || []).filter((ts) => ts > cutoff);
  list.push(now);
  bucket.hits.set(key, list);
}

export function clearFailures(bucketName: string, key: string) {
  bucketOf(bucketName).hits.delete(key);
}

/** Atomic SQLite transaction wrapper (BEGIN IMMEDIATE prevents concurrent token double-spends). */
export function withTx<T>(database: SwayDatabase, fn: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    database.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      database.exec('ROLLBACK');
    } catch {
      /* ignore rollback error */
    }
    throw err;
  }
}

export const SECURITY_EVENT_LABELS: Record<string, string> = {
  login_ok: 'Inicio de sesión',
  login_fail: 'Intento fallido de acceso',
  login_locked: 'Bloqueo temporal por intentos fallidos',
  signup: 'Creación de cuenta',
  email_verified: 'Correo verificado',
  password_change: 'Cambio de contraseña',
  recover_request: 'Solicitud de recuperación de clave',
  recover_ok: 'Recuperación de clave completada',
  session_revoke: 'Cierre de sesión en otros dispositivos',
  block_user: 'Usuario bloqueado',
  unblock_user: 'Usuario desbloqueado',
  report_user: 'Reporte de seguridad enviado',
  report_post: 'Reporte de publicación enviado',
  report_chat: 'Reporte de conversación enviado',
  high_risk_reports: 'Alerta interna de reportes múltiples',
  payout_request: 'Solicitud de retiro registrada',
};
