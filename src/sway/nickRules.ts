/** Nick rules for sexosfera — clear, premium, memorable. Shared by client and server. */

export type NickReason =
  | 'ok'
  | 'empty'
  | 'short'
  | 'long'
  | 'start'
  | 'chars'
  | 'space'
  | 'digits'
  | 'edge'
  | 'double'
  | 'reserved';

export interface NickCheck {
  ok: boolean;
  reason: NickReason;
  message: string;
}

const MESSAGES: Record<NickReason, string> = {
  ok: 'Disponible',
  empty: '',
  short: 'Mínimo 3 caracteres',
  long: 'Máximo 18 caracteres',
  start: 'Debe empezar con una letra',
  chars: 'Solo letras, números, punto, guion o guion bajo',
  space: 'Sin espacios',
  digits: 'No puede ser solo números',
  edge: 'No empieces ni termines con . _ o -',
  double: 'Sin símbolos seguidos (.. __ --)',
  reserved: 'Ese nick no está disponible',
};

/** Reserved / brand / system names (folded, no accents). */
const RESERVED = new Set([
  'admin', 'administrador', 'administrator', 'root', 'system', 'sistema',
  'sway', 'swaysala', 'utopia', 'utopiasw', 'null', 'undefined', 'test',
  'prueba', 'demo', 'soporte', 'support', 'moderador', 'moderator', 'mod',
  'staff', 'oficial', 'official', 'ayuda', 'help', 'info', 'contacto',
  'anonimo', 'anonymous', 'guest', 'invitado', 'usuario', 'user', 'pareja',
  'hombre', 'mujer', 'couple', 'everyone', 'all', 'me', 'yo',
]);

function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Validates nick shape for Sway identity.
 * - 3–18 chars
 * - Starts with a letter (accents allowed)
 * - Letters, numbers, . _ - only — no spaces
 * - Not only digits; no leading/trailing separators; no consecutive separators
 * - Not a reserved room name
 */
export function validateNick(raw: string): NickCheck {
  const nick = raw.trim();
  if (!nick) return { ok: false, reason: 'empty', message: MESSAGES.empty };
  if (/\s/.test(nick)) return { ok: false, reason: 'space', message: MESSAGES.space };
  if (nick.length < 3) return { ok: false, reason: 'short', message: MESSAGES.short };
  if (nick.length > 18) return { ok: false, reason: 'long', message: MESSAGES.long };
  if (!/^[\p{L}]/u.test(nick)) return { ok: false, reason: 'start', message: MESSAGES.start };
  if (!/^[\p{L}\p{N}._-]+$/u.test(nick)) return { ok: false, reason: 'chars', message: MESSAGES.chars };
  if (/^[0-9]+$/.test(nick)) return { ok: false, reason: 'digits', message: MESSAGES.digits };
  if (/^[._-]|[._-]$/.test(nick)) return { ok: false, reason: 'edge', message: MESSAGES.edge };
  if (/[._-]{2,}/.test(nick)) return { ok: false, reason: 'double', message: MESSAGES.double };
  if (RESERVED.has(fold(nick))) return { ok: false, reason: 'reserved', message: MESSAGES.reserved };
  return { ok: true, reason: 'ok', message: MESSAGES.ok };
}

export function nickMessage(reason: NickReason | string | undefined, available?: boolean): string {
  if (available === false && (!reason || reason === 'ok' || reason === 'taken')) return 'Ya está en uso';
  if (reason && reason in MESSAGES) return MESSAGES[reason as NickReason];
  if (available) return MESSAGES.ok;
  return 'Elige otro nick';
}
