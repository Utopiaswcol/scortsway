/** Directory services offered by models. Shared by client and server. */

export const MODEL_SERVICES = [
  'Cena',
  'Acompañamiento',
  'Solo conversar',
  'Masaje',
  'Soft',
  'Full',
  'Videollamada',
  'Viajes',
  'A domicilio',
  'Sitio propio',
  'Hoteles',
  'Tríos',
  'Anal',
  'BDSM',
  'Orgías',
  'Oral',
  'Dominación',
  'Fetichismo',
  'Otros',
] as const;

export type ModelService = (typeof MODEL_SERVICES)[number];

/** «Lugar» del servicio: su propio filtro en Explorar y línea propia en la tarjeta. */
export const PLACE_SERVICES = ['A domicilio', 'Sitio propio', 'Hoteles'] as const satisfies readonly ModelService[];

/** Principales sugeridos: los que se ofrecen al elegir los 4 de la tarjeta. */
export const PRIMARY_SERVICES = [
  'Cena',
  'Acompañamiento',
  'Solo conversar',
  'Masaje',
  'Soft',
  'Full',
  'Videollamada',
  'A domicilio',
  'Sitio propio',
  'Hoteles',
] as const satisfies readonly ModelService[];

/** Secundarios: solo en el perfil completo. */
export const SECONDARY_SERVICES = ['Tríos', 'Anal', 'BDSM', 'Orgías', 'Oral', 'Dominación', 'Fetichismo', 'Viajes', 'Otros'] as const satisfies readonly ModelService[];

export function isSecondaryService(service: string): boolean {
  return (SECONDARY_SERVICES as readonly string[]).includes(service);
}

/**
 * Explorar · Servicios, por importancia (los de lugar tienen su propia fila). Los más explícitos se abren con
 * «Otros». Filtra sobre principales + secundarios de cada modelo.
 */
export const EXPLORE_MAIN_SERVICES = ['Full', 'Soft', 'Masaje', 'Cena', 'Acompañamiento', 'Solo conversar', 'Videollamada', 'Viajes'] as const satisfies readonly ModelService[];
export const EXPLORE_OTHER_SERVICES = ['Tríos', 'Anal', 'BDSM', 'Orgías', 'Oral', 'Dominación', 'Fetichismo', 'Otros'] as const satisfies readonly ModelService[];

/** Exclusive tag: a model offering only conversation carries no other service tag. */
export const SOLO_CONVERSAR: ModelService = 'Solo conversar';

/** Principal tags: exactly this many (shown on her Explorar card and highlighted in the profile). */
export const MAX_SERVICE_TAGS = 4;

export const SOLO_CONVERSAR_NOTICE = 'Si activas Solo conversar no podrás usar otros tags.';

/** Rules for what a model saves: «Solo conversar» excludes everything else; at most MAX_SERVICE_TAGS. */
export function normalizeModelServices(value: unknown): ModelService[] {
  const list = parseServices(value);
  if (list.includes(SOLO_CONVERSAR)) return [SOLO_CONVERSAR];
  return list.slice(0, MAX_SERVICE_TAGS);
}

/** Principal tags are complete: exactly MAX_SERVICE_TAGS, or only «Solo conversar». */
export function mainServicesReady(list: readonly string[]): boolean {
  return (list.length === 1 && list[0] === SOLO_CONVERSAR) || (list.length === MAX_SERVICE_TAGS && !list.includes(SOLO_CONVERSAR));
}

/** UI toggle that applies the same rules as normalizeModelServices. */
export function toggleModelService(list: readonly string[], service: string): ModelService[] {
  const current = normalizeModelServices(list);
  if (current.includes(service as ModelService)) return current.filter((item) => item !== service);
  if (service === SOLO_CONVERSAR) return [SOLO_CONVERSAR];
  if (current.includes(SOLO_CONVERSAR) || current.length >= MAX_SERVICE_TAGS) return current;
  return normalizeModelServices([...current, service]);
}

/** Secondary tags (profile only): any number, never a principal tag, none with «Solo conversar». */
export function normalizeExtraServices(value: unknown, main: readonly string[]): ModelService[] {
  if (main.includes(SOLO_CONVERSAR)) return [];
  return parseServices(value).filter((item) => item !== SOLO_CONVERSAR && !main.includes(item));
}

export function toggleExtraService(extra: readonly string[], main: readonly string[], service: string): ModelService[] {
  const current = normalizeExtraServices(extra, main);
  if (current.includes(service as ModelService)) return current.filter((item) => item !== service);
  return normalizeExtraServices([...current, service], main);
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

/** fantasma: explora sin cuenta completa · registrado: sigue, comenta, guarda · vip: además WhatsApp y verificación de comunidad. */
/** Estado de la cuenta: fantasma (sin cuenta) o registrado. La membresía va aparte (vencimiento propio). */
export type UserLevel = 'fantasma' | 'registrado';

export const USER_LEVEL_LABELS: Record<UserLevel, string> = {
  fantasma: 'Fantasma',
  registrado: 'Registrado',
};

export function parseUserLevel(value: unknown): UserLevel {
  return String(value || '').trim().toLowerCase() === 'fantasma' ? 'fantasma' : 'registrado';
}

/** Educación (solo creadoras): cada post pertenece a un área. Agregar un área = sumarla aquí. */
export type EducationArea = 'seguridad' | 'marketing' | 'finanzas' | 'bienestar';

export const EDUCATION_AREAS: EducationArea[] = ['seguridad', 'marketing', 'finanzas', 'bienestar'];

export const EDUCATION_AREA_LABELS: Record<EducationArea, string> = {
  seguridad: 'Seguridad',
  marketing: 'Marketing',
  finanzas: 'Finanzas',
  bienestar: 'Bienestar',
};

export function parseEducationArea(value: unknown): EducationArea | null {
  const raw = String(value || '').trim().toLowerCase();
  return (EDUCATION_AREAS as string[]).includes(raw) ? (raw as EducationArea) : null;
}

/** Membresía Caballero: comentar y ver el WhatsApp directo. No incluye Club de fans ni desbloqueos (tokens). */
export const MEMBERSHIP_PRICE_COP = 20000;
export const MEMBERSHIP_DAYS = 30;

/** Nivel visual con membresía activa, según los tokens que el usuario mantiene en su cuenta. */
export type MemberTier = 'caballero' | 'oro' | 'platino' | 'diamante';

/** Badge del usuario (cliente). Las modelos no llevan badge de membresía. */
export type MemberBadge = 'fantasma' | 'registrado' | MemberTier;

/** Mínimo de tokens en cuenta para cada nivel, de mayor a menor. */
export const MEMBER_TIER_MIN_TOKENS: [MemberTier, number][] = [
  ['diamante', 2000],
  ['platino', 500],
  ['oro', 100],
  ['caballero', 0],
];

export const MEMBER_BADGE_LABELS: Record<MemberBadge, string> = {
  fantasma: 'Usuario Fantasma',
  registrado: 'Registrado',
  caballero: 'Caballero',
  oro: 'Caballero Oro',
  platino: 'Caballero Platino',
  diamante: 'Caballero Diamante',
};

export function memberTierFor(tokens: number): MemberTier {
  const balance = Math.max(0, Number(tokens) || 0);
  return MEMBER_TIER_MIN_TOKENS.find(([, min]) => balance >= min)![0];
}

export function memberBadgeFor(input: { ghost: boolean; membershipActive: boolean; tokens: number }): MemberBadge {
  if (input.ghost) return 'fantasma';
  if (!input.membershipActive) return 'registrado';
  return memberTierFor(input.tokens);
}

/** Tokens que faltan para el siguiente nivel (null en Diamante). */
export function nextMemberTier(tokens: number): { tier: MemberTier; missing: number } | null {
  const balance = Math.max(0, Number(tokens) || 0);
  const ordered = [...MEMBER_TIER_MIN_TOKENS].reverse();
  const next = ordered.find(([, min]) => min > balance);
  return next ? { tier: next[0], missing: next[1] - balance } : null;
}

export function isMemberTier(badge: MemberBadge | null | undefined): badge is MemberTier {
  return badge === 'caballero' || badge === 'oro' || badge === 'platino' || badge === 'diamante';
}

/** Mensaje fijo que manda un usuario fantasma con «Pedir información». */
export const INFO_REQUEST_BODY = 'Hola, quisiera más información 🙂';

/** Si la modelo no configuró respuesta automática. */
export const INFO_REQUEST_FALLBACK = 'Gracias por tu interés. Crea tu cuenta gratis para conversar conmigo.';

/** Mensaje predefinido base: toda modelo tiene uno (obligatorio) para «Pedir información». */
export const DEFAULT_INFO_MESSAGE = 'Hola, gracias por tu interés 💋 Escríbeme por aquí y te cuento tarifas y disponibilidad.';

export const INFO_MESSAGE_MIN = 10;
export const INFO_MESSAGE_MAX = 280;

/** Quién ve el WhatsApp verificado de la modelo. publico = todos (incluye fantasma); miembros = usuarios con membresía Caballero activa. */
export type WhatsappVisibility = 'publico' | 'miembros';

export const WHATSAPP_VISIBILITY_LABELS: Record<WhatsappVisibility, string> = {
  publico: 'Público general',
  miembros: 'Solo Caballeros (membresía)',
};

export function parseWhatsappVisibility(value: unknown): WhatsappVisibility {
  return String(value || '').trim().toLowerCase() === 'publico' ? 'publico' : 'miembros';
}

/** Can a visitor of this level see a verified WhatsApp with this visibility? */
/** «publico»: cualquiera. «miembros»: solo usuarios con membresía Caballero activa. */
export function whatsappVisibleTo(visibility: WhatsappVisibility, membershipActive: boolean): boolean {
  return visibility === 'publico' || membershipActive;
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

/** «En vivo / Mis transmisiones»: un campo fijo por plataforma + un enlace libre opcional. */
export const LIVE_STREAM_PLATFORMS = [
  { id: 'stripchat', label: 'Stripchat', host: /(^|\.)stripchat\.com$/i, base: 'https://stripchat.com/' },
  { id: 'camsoda', label: 'CamSoda', host: /(^|\.)camsoda\.com$/i, base: 'https://www.camsoda.com/' },
  { id: 'chaturbate', label: 'Chaturbate', host: /(^|\.)chaturbate\.com$/i, base: 'https://chaturbate.com/' },
  { id: 'onlyfans', label: 'OnlyFans', host: /(^|\.)onlyfans\.com$/i, base: 'https://onlyfans.com/' },
] as const;

export type LivePlatformId = (typeof LIVE_STREAM_PLATFORMS)[number]['id'] | 'otro';

export interface LiveLink {
  platform: LivePlatformId;
  label: string;
  url: string;
}

export const LIVE_LINKS_MAX = LIVE_STREAM_PLATFORMS.length + 1;
export const LIVE_OTHER_LABEL_MAX = 24;

const LIVE_ORDER: LivePlatformId[] = [...LIVE_STREAM_PLATFORMS.map((platform) => platform.id), 'otro'];
const LIVE_USERNAME = /^@?[A-Za-z0-9_.-]{2,40}$/;

function livePlatformOf(id: unknown) {
  return LIVE_STREAM_PLATFORMS.find((platform) => platform.id === id);
}

/**
 * Valida los enlaces «En vivo»: cada plataforma acepta su URL (https, dominio propio) o solo el usuario;
 * «otro» acepta cualquier https con nombre opcional. Máximo uno por plataforma.
 */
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
    const fixed = livePlatformOf(source.platform);
    if (fixed && LIVE_USERNAME.test(text)) {
      if (!links.some((link) => link.platform === fixed.id)) {
        links.push({ platform: fixed.id, label: fixed.label, url: `${fixed.base}${text.replace(/^@/, '')}` });
      }
      continue;
    }
    let url: URL;
    try {
      url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
      return { ok: false, error: `Enlace no válido: ${text.slice(0, 60)}` };
    }
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
      return { ok: false, error: 'Usa enlaces completos que empiecen por https://' };
    }
    const byHost = LIVE_STREAM_PLATFORMS.find((platform) => platform.host.test(url.hostname));
    if (fixed && byHost?.id !== fixed.id) {
      return { ok: false, error: `El enlace de ${fixed.label} debe ser de ${fixed.base.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}.` };
    }
    const declaredOther = source.platform === 'otro';
    const platform: LivePlatformId = fixed?.id ?? (!declaredOther && byHost ? byHost.id : 'otro');
    if (links.some((link) => link.platform === platform)) continue;
    const label = platform === 'otro'
      ? (String(source.label || '').trim() || url.hostname.replace(/^www\./, '')).slice(0, LIVE_OTHER_LABEL_MAX)
      : livePlatformOf(platform)!.label;
    links.push({ platform, label, url: url.href });
  }
  links.sort((a, b) => LIVE_ORDER.indexOf(a.platform) - LIVE_ORDER.indexOf(b.platform));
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

/** Horario de atención. days: 0 = lunes … 6 = domingo. «to» antes que «from» = cruza la medianoche. */
export type ScheduleMode = 'consultar' | '24h' | 'horario';

export interface ModelSchedule {
  mode: ScheduleMode;
  days: number[];
  from: string;
  to: string;
}

export const SCHEDULE_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_SCHEDULE: ModelSchedule = { mode: 'consultar', days: ALL_DAYS, from: '10:00', to: '23:00' };

const TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;

/** Validates a schedule sent by the model. Empty/unknown input means «A consultar». */
export function parseSchedule(value: unknown): { ok: true; schedule: ModelSchedule } | { ok: false; error: string } {
  let raw: unknown = value;
  if (typeof raw === 'string') {
    if (!raw.trim()) return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'Horario inválido.' };
    }
  }
  if (!raw || typeof raw !== 'object') return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
  const input = raw as Partial<ModelSchedule>;
  const mode: ScheduleMode = input.mode === '24h' || input.mode === 'horario' ? input.mode : 'consultar';
  const days = Array.isArray(input.days)
    ? [...new Set(input.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b)
    : ALL_DAYS;
  const from = String(input.from || DEFAULT_SCHEDULE.from);
  const to = String(input.to || DEFAULT_SCHEDULE.to);
  if (mode === 'consultar') return { ok: true, schedule: { ...DEFAULT_SCHEDULE } };
  if (days.length === 0) return { ok: false, error: 'Elige al menos un día.' };
  if (mode === 'horario') {
    if (!TIME_RE.test(from) || !TIME_RE.test(to)) return { ok: false, error: 'Usa horas en punto o y media.' };
    if (from === to) return { ok: false, error: 'La hora de inicio y fin no pueden ser iguales.' };
  }
  return { ok: true, schedule: { mode, days, from: mode === 'horario' ? from : DEFAULT_SCHEDULE.from, to: mode === 'horario' ? to : DEFAULT_SCHEDULE.to } };
}

export function scheduleOf(value: unknown): ModelSchedule {
  const parsed = parseSchedule(value);
  return parsed.ok ? parsed.schedule : { ...DEFAULT_SCHEDULE };
}

/** "10 am", "11:30 pm". */
export function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'am' : 'pm';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''} ${suffix}`;
}

/** "Todos los días", "Lun–Vie", "Lun, Mié, Sáb". */
export function daysLabel(days: readonly number[]): string {
  if (days.length === 7) return 'Todos los días';
  const contiguous = days.length > 2 && days.every((day, index) => index === 0 || day === days[index - 1] + 1);
  if (contiguous) return `${SCHEDULE_DAYS[days[0]]}–${SCHEDULE_DAYS[days[days.length - 1]]}`;
  return days.map((day) => SCHEDULE_DAYS[day]).join(', ');
}

export function scheduleLabel(schedule: ModelSchedule | null | undefined): string {
  if (!schedule || schedule.mode === 'consultar') return 'A consultar';
  const time = schedule.mode === '24h' ? '24 horas' : `${timeLabel(schedule.from)} – ${timeLabel(schedule.to)}`;
  return `${daysLabel(schedule.days)} · ${time}`;
}

export function defaultServicesFor(id: number): ModelService[] {
  const picks: ModelService[][] = [
    ['Cena', 'Acompañamiento', 'Masaje', 'Hoteles'],
    ['Soft', 'Masaje', 'Videollamada', 'Hoteles'],
    ['Full', 'Cena', 'Sitio propio', 'Acompañamiento'],
    ['Masaje', 'Acompañamiento', 'A domicilio', 'Soft'],
    ['Cena', 'Soft', 'Hoteles', 'Videollamada'],
    ['Full', 'Acompañamiento', 'Masaje', 'Sitio propio'],
  ];
  return picks[Math.abs(id) % picks.length];
}
