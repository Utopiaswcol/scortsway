export type Role = 'solo_male' | 'solo_female' | 'couple';

export const PRACTICES = ['Full Swap', 'Soft Swap', 'Tríos', 'Voyeur', 'BDSM', 'Cena'] as const;
export const LIMITS = ['Preservativo', 'Derecho a parar', 'Sin fotos', 'Misma habitación', 'Habitaciones separadas', 'Acuerdo escrito'] as const;
export const INTERESTS = ['Cena', 'Vino', 'Arte', 'Casa', 'Hotel', 'Música', 'Conversación'] as const;
export const BONDS = [
  { id: 'pareja_que_juega', label: 'Pareja que juega junta' },
  { id: 'solo_selectivo', label: 'Solo, con calma' },
  { id: 'unicornio', label: 'Se suma a una pareja' },
  { id: 'social', label: 'Primero la conversación' }
] as const;

const PRACTICE_NEAR: Record<string, Record<string, number>> = {
  'Full Swap': { 'Full Swap': 1, 'Soft Swap': 0.45, 'Tríos': 0.7, 'Cena': 0.35 },
  'Soft Swap': { 'Soft Swap': 1, 'Full Swap': 0.45, 'Tríos': 0.55, 'Voyeur': 0.5, 'Cena': 0.6, 'BDSM': 0.25 },
  'Tríos': { 'Tríos': 1, 'Full Swap': 0.7, 'Soft Swap': 0.55, 'Voyeur': 0.4, 'Cena': 0.35 },
  'Voyeur': { 'Voyeur': 1, 'Soft Swap': 0.5, 'Tríos': 0.4, 'Cena': 0.3 },
  'BDSM': { 'BDSM': 1, 'Soft Swap': 0.25 },
  'Cena': { 'Cena': 1, 'Soft Swap': 0.6, 'Full Swap': 0.35, 'Voyeur': 0.3, 'Tríos': 0.35 }
};

const INTEREST_NEAR: Record<string, Record<string, number>> = {
  'Cena': { 'Cena': 1, 'Vino': 0.75, 'Conversación': 0.45, 'Casa': 0.4 },
  'Vino': { 'Vino': 1, 'Cena': 0.75, 'Conversación': 0.35 },
  'Arte': { 'Arte': 1, 'Música': 0.45, 'Conversación': 0.4 },
  'Casa': { 'Casa': 1, 'Hotel': 0.55, 'Cena': 0.4 },
  'Hotel': { 'Hotel': 1, 'Casa': 0.55, 'Cena': 0.3 },
  'Música': { 'Música': 1, 'Arte': 0.45, 'Conversación': 0.25 },
  'Conversación': { 'Conversación': 1, 'Cena': 0.45, 'Arte': 0.4, 'Vino': 0.35 }
};

const BOND_FIT: Record<string, Record<string, number>> = {
  pareja_que_juega: { pareja_que_juega: 78, solo_selectivo: 86, unicornio: 92, social: 70 },
  solo_selectivo: { pareja_que_juega: 86, solo_selectivo: 34, unicornio: 48, social: 62 },
  unicornio: { pareja_que_juega: 92, solo_selectivo: 48, unicornio: 40, social: 66 },
  social: { pareja_que_juega: 70, solo_selectivo: 62, unicornio: 66, social: 74 }
};

const CONFLICTS: Array<[string, string]> = [['Misma habitación', 'Habitaciones separadas']];

export interface Taste {
  role: Role;
  seeks: string[];
  styles: string[];
  bond: string;
  limits: string[];
  interests: string[];
}

export interface AffinityBar {
  label: string;
  value: number;
  detail: string;
}

export interface AffinityReading {
  score: number;
  bars: AffinityBar[];
  reason: string;
  because: string;
  self: boolean;
}

/** Seeded room tastes — pairwise affinity should feel plausible (similar Soft/Cena ~70–90; Voyeur/BDSM/Full Swap diverge lower). */
export const ROOM: { alias: string; taste: Taste }[] = [
  { alias: 'Javier', taste: { role: 'solo_male', seeks: ['Pareja', 'Mujer'], styles: ['Soft Swap', 'Cena'], bond: 'solo_selectivo', limits: ['Preservativo', 'Derecho a parar', 'Sin fotos'], interests: ['Cena', 'Vino', 'Conversación', 'Casa'] } },
  { alias: 'Felipe & Juliana', taste: { role: 'couple', seeks: ['Hombre', 'Pareja'], styles: ['Soft Swap', 'Cena'], bond: 'pareja_que_juega', limits: ['Preservativo', 'Derecho a parar', 'Misma habitación'], interests: ['Cena', 'Vino', 'Casa', 'Conversación'] } },
  { alias: 'Valentina', taste: { role: 'solo_female', seeks: ['Pareja', 'Hombre'], styles: ['Soft Swap', 'Tríos', 'Cena'], bond: 'unicornio', limits: ['Preservativo', 'Derecho a parar', 'Acuerdo escrito'], interests: ['Conversación', 'Arte', 'Cena', 'Vino'] } },
  { alias: 'Laura & Andrés', taste: { role: 'couple', seeks: ['Mujer', 'Pareja'], styles: ['Full Swap', 'Cena'], bond: 'pareja_que_juega', limits: ['Preservativo', 'Habitaciones separadas'], interests: ['Cena', 'Vino', 'Hotel'] } },
  { alias: 'Camila', taste: { role: 'solo_female', seeks: ['Pareja'], styles: ['Voyeur', 'Cena'], bond: 'social', limits: ['Preservativo', 'Derecho a parar', 'Sin fotos'], interests: ['Arte', 'Música', 'Casa'] } },
  { alias: 'Andrés', taste: { role: 'solo_male', seeks: ['Pareja', 'Mujer'], styles: ['BDSM', 'Soft Swap'], bond: 'solo_selectivo', limits: ['Acuerdo escrito', 'Derecho a parar', 'Preservativo'], interests: ['Música', 'Conversación', 'Hotel'] } }
];

export function kindOf(role: Role) {
  return role === 'couple' ? 'Pareja' : role === 'solo_female' ? 'Mujer' : 'Hombre';
}

export function bondLabel(id: string) {
  return BONDS.find((item) => item.id === id)?.label || 'Primero la conversación';
}

function closeness(left: string[], right: string[], near: Record<string, Record<string, number>>) {
  if (left.length === 0 || right.length === 0) return 12;
  const side = (from: string[], to: string[]) => from.reduce((sum, item) => {
    const best = Math.max(...to.map((other) => near[item]?.[other] ?? (item === other ? 1 : 0)));
    return sum + best;
  }, 0) / from.length;
  return Math.round(((side(left, right) + side(right, left)) / 2) * 100);
}

function wants(seeks: string[], role: Role) {
  return seeks.includes(kindOf(role));
}

function relacion(viewer: Taste, other: Taste) {
  const forward = wants(viewer.seeks, other.role);
  const back = wants(other.seeks, viewer.role);
  const seek = forward && back ? 100 : forward || back ? 58 : 18;
  const bond = BOND_FIT[viewer.bond]?.[other.bond] ?? 50;
  return Math.round(seek * 0.65 + bond * 0.35);
}

function acuerdos(viewer: Taste, other: Taste) {
  if (viewer.limits.length === 0 && other.limits.length === 0) return 40;
  const shared = viewer.limits.filter((item) => other.limits.includes(item)).length;
  const only = viewer.limits.length + other.limits.length - shared * 2;
  const total = shared + only;
  let score = total === 0 ? 40 : ((shared + only * 0.35) / total) * 100;
  for (const [a, b] of CONFLICTS) {
    const clash = (viewer.limits.includes(a) && other.limits.includes(b)) || (viewer.limits.includes(b) && other.limits.includes(a));
    if (clash) score -= 28;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

function joinList(items: string[]) {
  if (items.length <= 1) return items[0] || '';
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

function aside(items: string[]) {
  return items.length ? ` Del otro lado: ${joinList(items)}.` : '';
}

export function parseAge(value: unknown) {
  const raw = String(value ?? '').trim().toLowerCase().replace(/años?/g, '').replace(/[^\d]/g, '');
  if (!String(value ?? '').trim()) return { error: 'Escribe la edad.' };
  if (!raw || !/^\d{1,2}$/.test(raw)) return { error: 'La edad va en números, por ejemplo 34.' };
  const years = Number(raw);
  if (years < 18) return { error: 'En SWAY se entra desde los 18.' };
  if (years > 80) return { error: 'Escribe una edad entre 18 y 80.' };
  return { years };
}

export function parseEmail(value: unknown) {
  const email = String(value ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (!email) return { error: 'Escribe el correo.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'Revisa el correo. Tiene que verse como nombre@correo.com.' };
  return { email };
}

export function readAffinity(viewer: Taste, other: Taste): AffinityReading {
  const practicas = closeness(viewer.styles, other.styles, PRACTICE_NEAR);
  const relacionScore = relacion(viewer, other);
  const acuerdosScore = acuerdos(viewer, other);
  const intereses = closeness(viewer.interests, other.interests, INTEREST_NEAR);
  const score = Math.max(0, Math.min(100, Math.round(practicas * 0.4 + relacionScore * 0.25 + acuerdosScore * 0.2 + intereses * 0.15)));
  const sharedStyles = viewer.styles.filter((item) => other.styles.includes(item));
  const sharedLimits = viewer.limits.filter((item) => other.limits.includes(item));
  const sharedInterests = viewer.interests.filter((item) => other.interests.includes(item));
  const otherStyles = other.styles.filter((item) => !sharedStyles.includes(item));
  const otherLimits = other.limits.filter((item) => !sharedLimits.includes(item));
  const otherInterests = other.interests.filter((item) => !sharedInterests.includes(item));
  const forward = wants(viewer.seeks, other.role);
  const back = wants(other.seeks, viewer.role);
  const clash = CONFLICTS.some(([a, b]) => (viewer.limits.includes(a) && other.limits.includes(b)) || (viewer.limits.includes(b) && other.limits.includes(a)));
  const search = forward && back
    ? `la búsqueda cierra: tú buscas ${kindOf(other.role).toLowerCase()} y del otro lado buscan ${kindOf(viewer.role).toLowerCase()}`
    : forward
      ? `encaja en lo que buscas (${kindOf(other.role).toLowerCase()}), del otro lado buscan ${joinList(other.seeks).toLowerCase()}`
      : back
        ? `del otro lado te buscan, tú buscas ${joinList(viewer.seeks).toLowerCase()}`
        : 'la búsqueda no se cruza';
  const practice = sharedStyles.length ? `Comparten ${joinList(sharedStyles)}` : 'No comparten una práctica';
  const limit = sharedLimits.length ? `En los acuerdos coinciden ${joinList(sharedLimits).toLowerCase()}.` : '';
  return {
    score,
    bars: [
      { label: 'Qué hacen', value: practicas, detail: `${sharedStyles.length ? `En común: ${joinList(sharedStyles)}.` : 'Ninguna práctica igual.'}${aside(otherStyles)}` },
      { label: 'A quién buscan', value: relacionScore, detail: `Tú buscas ${joinList(viewer.seeks).toLowerCase() || 'sin definir'}. Del otro lado buscan ${joinList(other.seeks).toLowerCase() || 'sin definir'}.` },
      { label: 'Qué acuerdan', value: acuerdosScore, detail: `${sharedLimits.length ? `En común: ${joinList(sharedLimits)}.` : 'Ningún acuerdo igual.'}${aside(otherLimits)}${clash ? ' Chocan misma habitación y habitaciones separadas.' : ''}` },
      { label: 'Qué les gusta', value: intereses, detail: `${sharedInterests.length ? `En común: ${joinList(sharedInterests)}.` : 'Ningún interés igual.'}${aside(otherInterests)}` }
    ],
    reason: `${practice}, y ${search}. ${limit}`.trim(),
    because: sharedStyles.length ? sharedStyles.slice(0, 2).join(' · ') : 'Prácticas distintas',
    self: false
  };
}

export function readSelf(): AffinityReading {
  return {
    score: 0,
    bars: [],
    reason: 'Esto es lo que declaraste. El porcentaje aparece cuando miras a otra persona.',
    because: '',
    self: true
  };
}
