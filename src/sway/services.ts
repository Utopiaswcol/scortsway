/** Directory services offered by models. Shared by client and server. */

export const MODEL_SERVICES = ['Cena', 'Acompañamiento', 'Solo conversar', 'Masaje', 'Soft', 'Full', 'Viajes', 'Otros'] as const;

export type ModelService = (typeof MODEL_SERVICES)[number];

/** Exclusive tag: a model offering only conversation carries no other service tag. */
export const SOLO_CONVERSAR: ModelService = 'Solo conversar';

/** Tags a model can pick (also the most shown on her Explorar card). */
export const MAX_SERVICE_TAGS = 4;

export const SOLO_CONVERSAR_NOTICE = 'Si activas Solo conversar no podrás usar otros tags.';

/** Rules for what a model saves: «Solo conversar» excludes everything else; at most MAX_SERVICE_TAGS. */
export function normalizeModelServices(value: unknown): ModelService[] {
  const list = parseServices(value);
  if (list.includes(SOLO_CONVERSAR)) return [SOLO_CONVERSAR];
  return list.slice(0, MAX_SERVICE_TAGS);
}

/** UI toggle that applies the same rules as normalizeModelServices. */
export function toggleModelService(list: readonly string[], service: string): ModelService[] {
  const current = normalizeModelServices(list);
  if (current.includes(service as ModelService)) return current.filter((item) => item !== service);
  if (service === SOLO_CONVERSAR) return [SOLO_CONVERSAR];
  if (current.includes(SOLO_CONVERSAR) || current.length >= MAX_SERVICE_TAGS) return current;
  return normalizeModelServices([...current, service]);
}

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

/** fantasma: explora sin cuenta completa · registrado: sigue, comenta, guarda · vip: además WhatsApp y verificación de comunidad. */
export type UserLevel = 'fantasma' | 'registrado' | 'vip';

export const USER_LEVEL_LABELS: Record<UserLevel, string> = {
  fantasma: 'Fantasma',
  registrado: 'Registrado',
  vip: 'VIP',
};

export function parseUserLevel(value: unknown): UserLevel {
  const raw = String(value || '').trim().toLowerCase();
  return raw === 'vip' || raw === 'fantasma' ? raw : 'registrado';
}

/** Mensaje fijo que manda un usuario fantasma con «Pedir información». */
export const INFO_REQUEST_BODY = 'Hola, quisiera más información 🙂';

/** Si la modelo no configuró respuesta automática. */
export const INFO_REQUEST_FALLBACK = 'Gracias por tu interés. Crea tu cuenta gratis para conversar conmigo.';

/** Mensaje predefinido base: toda modelo tiene uno (obligatorio) para «Pedir información». */
export const DEFAULT_INFO_MESSAGE = 'Hola, gracias por tu interés 💋 Escríbeme por aquí y te cuento tarifas y disponibilidad.';

export const INFO_MESSAGE_MIN = 10;
export const INFO_MESSAGE_MAX = 280;

/** Quién ve el WhatsApp verificado de la modelo. publico = todos (incluye fantasma); miembros = cuentas registradas (registrado + VIP). */
export type WhatsappVisibility = 'publico' | 'miembros';

export const WHATSAPP_VISIBILITY_LABELS: Record<WhatsappVisibility, string> = {
  publico: 'Público general',
  miembros: 'Solo miembros de la app',
};

export function parseWhatsappVisibility(value: unknown): WhatsappVisibility {
  return String(value || '').trim().toLowerCase() === 'publico' ? 'publico' : 'miembros';
}

/** Can a visitor of this level see a verified WhatsApp with this visibility? */
export function whatsappVisibleTo(visibility: WhatsappVisibility, level: UserLevel): boolean {
  return visibility === 'publico' || level !== 'fantasma';
}

/**
 * Número de WhatsApp en formato internacional, solo dígitos (8–15, E.164).
 * Colombia (57): 57 + 10 dígitos de celular que empiezan por 3. Un celular colombiano de 10 dígitos sin indicativo se completa con 57.
 */
export function normalizeWhatsapp(raw: unknown): { ok: true; number: string } | { ok: false; error: string } {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (/^3\d{9}$/.test(digits)) digits = `57${digits}`;
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) {
    return { ok: false, error: 'Escribe el número con indicativo de país (ej. 573001234567).' };
  }
  if (digits.startsWith('57') && !/^573\d{9}$/.test(digits)) {
    return { ok: false, error: 'Número de Colombia no válido: 57 + celular de 10 dígitos que empieza por 3.' };
  }
  return { ok: true, number: digits };
}

export interface LiveLink {
  label: string;
  url: string;
}

export const LIVE_LINKS_MAX = 5;

const LIVE_PLATFORMS: [RegExp, string][] = [
  [/(^|\.)chaturbate\.com$/i, 'Chaturbate'],
  [/(^|\.)stripchat\.com$/i, 'Stripchat'],
  [/(^|\.)camsoda\.com$/i, 'CamSoda'],
  [/(^|\.)bongacams\.com$/i, 'BongaCams'],
  [/(^|\.)myfreecams\.com$/i, 'MyFreeCams'],
  [/(^|\.)livejasmin\.com$/i, 'LiveJasmin'],
  [/(^|\.)onlyfans\.com$/i, 'OnlyFans'],
];

/** «En vivo / Mis transmisiones»: solo https, máx. LIVE_LINKS_MAX. Plataformas conocidas reciben su nombre. */
export function parseLiveLinks(value: unknown): { ok: true; links: LiveLink[] } | { ok: false; error: string } {
  let raw: unknown = value;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = [];
    }
  }
  if (!Array.isArray(raw)) return { ok: true, links: [] };
  const links: LiveLink[] = [];
  for (const item of raw) {
    const source = typeof item === 'string' ? { url: item } : (item as Partial<LiveLink>) || {};
    const text = String(source.url || '').trim();
    if (!text) continue;
    let url: URL;
    try {
      url = new URL(text);
    } catch {
      return { ok: false, error: `Enlace no válido: ${text.slice(0, 60)}` };
    }
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
      return { ok: false, error: 'Usa enlaces completos que empiecen por https://' };
    }
    const known = LIVE_PLATFORMS.find(([pattern]) => pattern.test(url.hostname))?.[1];
    const label = (String(source.label || '').trim() || known || url.hostname.replace(/^www\./, '')).slice(0, 24);
    if (links.some((link) => link.url === url.href)) continue;
    links.push({ label, url: url.href });
  }
  if (links.length > LIVE_LINKS_MAX) return { ok: false, error: `Máximo ${LIVE_LINKS_MAX} enlaces.` };
  return { ok: true, links };
}

export const MODEL_TYPES = ['chica', 'hombre', 'pareja', 'trans'] as const;

export type ModelType = (typeof MODEL_TYPES)[number];

export const MODEL_TYPE_LABELS: Record<ModelType, string> = {
  chica: 'Chica',
  hombre: 'Hombre',
  pareja: 'Pareja',
  trans: 'Trans',
};

/** «Qué quiero ver»: etiquetas en plural para el selector de preferencias. */
export const WANT_TYPE_LABELS: Record<ModelType, string> = {
  chica: 'Mujeres',
  hombre: 'Hombres',
  pareja: 'Parejas',
  trans: 'Trans',
};

/** Preferencia «Qué quiero ver». Lista vacía = aún no elegida (se trata como todas). */
export function parseWantTypes(value: unknown): ModelType[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      raw = Array.isArray(parsed) ? parsed : [];
    } catch {
      raw = value.split(',');
    }
  }
  const picked = new Set(raw.map((item) => String(item).trim().toLowerCase()));
  if (picked.has('todas')) return [...MODEL_TYPES];
  return MODEL_TYPES.filter((type) => picked.has(type));
}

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
