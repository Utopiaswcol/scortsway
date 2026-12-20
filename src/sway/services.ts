/** Directory services offered by models. Shared by client and server. */

export const MODEL_SERVICES = ['Cena', 'Soft', 'Full', 'Masaje', 'Acompañamiento', 'Otros'] as const;

export type ModelService = (typeof MODEL_SERVICES)[number];

export type ProfileKind = 'modelo' | 'cliente';

export function parseProfileKind(value: unknown): ProfileKind {
  return String(value || '').trim().toLowerCase() === 'cliente' ? 'cliente' : 'modelo';
}

export function parseServices(value: unknown): ModelService[] {
  const raw = Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string'
      ? (() => {
          try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.map(String) : [];
          } catch {
            return value.split(',').map((item) => item.trim());
          }
        })()
      : [];
  const allowed = new Set<string>(MODEL_SERVICES);
  const out: ModelService[] = [];
  for (const item of raw) {
    if (!allowed.has(item) || out.includes(item as ModelService)) continue;
    out.push(item as ModelService);
  }
  return out;
}

/** Las modelos publican gratis; un usuario (cliente) paga esto por cada post. */
export const CLIENT_POST_TOKENS = 20;

export type UserLevel = 'registrado' | 'vip';

export const USER_LEVEL_LABELS: Record<UserLevel, string> = {
  registrado: 'Registrado',
  vip: 'VIP',
};

export const MODEL_TYPES = ['chica', 'hombre', 'pareja', 'trans'] as const;

export type ModelType = (typeof MODEL_TYPES)[number];

export const MODEL_TYPE_LABELS: Record<ModelType, string> = {
  chica: 'Chica',
  hombre: 'Hombre',
  pareja: 'Pareja',
  trans: 'Trans',
};

export function parseModelType(value: unknown, fallbackProfileType?: unknown): ModelType {
  const raw = String(value || '').trim().toLowerCase();
  if ((MODEL_TYPES as readonly string[]).includes(raw)) return raw as ModelType;
  const legacy = String(fallbackProfileType || '').trim().toLowerCase();
  if (legacy === 'hombre') return 'hombre';
  if (legacy === 'pareja') return 'pareja';
  return 'chica';
}

export const RATE_MAX = 10000;

export interface ModelRate {
  rateMin: number;
  rateMax: number;
  rateOnRequest: boolean;
}

/** Normalizes an hourly rate. Missing or invalid numbers fall back to "a consultar". */
export function parseRate(min: unknown, max: unknown, onRequest: unknown): ModelRate {
  const lo = Math.round(Number(min) || 0);
  const hi = Math.round(Number(max) || 0);
  const ask = onRequest === true || onRequest === 1 || onRequest === '1' || onRequest === 'true';
  if (ask || lo <= 0 || lo > RATE_MAX) return { rateMin: 0, rateMax: 0, rateOnRequest: true };
  const top = hi >= lo && hi <= RATE_MAX ? hi : lo;
  return { rateMin: lo, rateMax: top, rateOnRequest: false };
}

export function rateLabel(rate: Partial<ModelRate> | null | undefined): string {
  if (!rate || rate.rateOnRequest || !rate.rateMin) return 'A consultar';
  if (!rate.rateMax || rate.rateMax === rate.rateMin) return `$${rate.rateMin} / h`;
  return `$${rate.rateMin}–${rate.rateMax} / h`;
}

export function defaultServicesFor(id: number): ModelService[] {
  const picks: ModelService[][] = [
    ['Cena', 'Acompañamiento'],
    ['Soft', 'Masaje'],
    ['Full', 'Cena'],
    ['Masaje', 'Acompañamiento'],
    ['Cena', 'Soft', 'Otros'],
    ['Full', 'Acompañamiento'],
  ];
  return picks[Math.abs(id) % picks.length];
}
