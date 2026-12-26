import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronLeft,
  Coins,
  Crown,
  EyeOff,
  Flag,
  Heart,
  Info,
  MessageCircle,
  MessageSquareText,
  MoreHorizontal,
  Pin,
  PinOff,
  Search,
  Sparkles,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import { swayApi, type SwayBoostedCompanion, type SwayInboxThread, type SwayNotice, type SwayNoticeCategory } from '../sway/client';

/* ───────────────────────── tiempo ───────────────────────── */

/** Acepta ISO o el formato UTC de SQLite («2026-12-22 08:00:00»). */
export function parseAt(at?: string | null): number {
  const raw = String(at || '').trim();
  if (!raw) return NaN;
  const normalized = /(?:[zZ]|[+-]\d\d:\d\d)$/.test(raw) ? raw : `${raw.replace(' ', 'T')}Z`;
  return Date.parse(normalized);
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** «Ahora», «hace 5 min», «hace 2 h», «Ayer», «hace 3 d», «14 dic». */
export function timeAgo(at?: string | null) {
  const ms = parseAt(at);
  if (Number.isNaN(ms)) return '';
  const mins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (mins < 1) return 'Ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const days = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / 86400000);
  if (days <= 1) return 'Ayer';
  if (days < 7) return `hace ${days} d`;
  try {
    return new Date(ms).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

/** Hora corta para la lista de chats: «14:05», «Ayer», «lun», «14/12». */
export function threadTime(at?: string | null) {
  const ms = parseAt(at);
  if (Number.isNaN(ms)) return '';
  const days = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / 86400000);
  try {
    if (days <= 0) return new Date(ms).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (days === 1) return 'Ayer';
    if (days < 7) return new Date(ms).toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '');
    return new Date(ms).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}

export function clockTime(at?: string | null) {
  const ms = parseAt(at);
  if (Number.isNaN(ms)) return '';
  try {
    return new Date(ms).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

/** Separador de fecha del chat: «Hoy», «Ayer», «lunes, 14 de diciembre». */
export function dayLabel(at?: string | null) {
  const ms = parseAt(at);
  if (Number.isNaN(ms)) return '';
  const days = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / 86400000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  try {
    const sameYear = new Date(ms).getFullYear() === new Date().getFullYear();
    return new Date(ms).toLocaleDateString('es-CO', {
      weekday: days < 7 ? 'long' : undefined,
      day: 'numeric',
      month: 'long',
      year: sameYear ? undefined : 'numeric',
    });
  } catch {
    return '';
  }
}

export function dayKey(at?: string | null) {
  const ms = parseAt(at);
  return Number.isNaN(ms) ? '' : String(startOfDay(ms));
}

/* ───────────────────────── avatar ───────────────────────── */

export function Avatar({
  alias,
  photo,
  size = 'h-12 w-12',
  online = false,
  textSize = 'text-xl',
}: {
  alias: string;
  photo: string;
  size?: string;
  online?: boolean;
  textSize?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  return (
    <span className={`relative inline-flex shrink-0 ${size}`}>
      {photo && !failed ? (
        <img src={photo} alt="" onError={() => setFailed(true)} className={`sway-ring ${size} rounded-full object-cover`} />
      ) : (
        <span className={`sway-ring flex ${size} items-center justify-center rounded-full bg-[#2a221c] font-sway ${textSize} text-[#C17A4A]`}>
          {alias.slice(0, 1).toUpperCase() || '?'}
        </span>
      )}
      {online && (
        <span
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#12100e] bg-[#3ddc84]"
          title="En línea"
          aria-label="En línea"
        />
      )}
    </span>
  );
}

function OnlineTag({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 font-sans tracking-[0.03em] text-[#9fe3b8] ${compact ? 'text-[0.6rem]' : 'text-[0.66rem]'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
      En línea
    </span>
  );
}

function CountBadge({ count, muted = false }: { count: number; muted?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      className={`inline-flex h-[1.15rem] min-w-[1.15rem] shrink-0 items-center justify-center rounded-full px-1.5 text-[0.62rem] font-semibold tabular-nums leading-none ${
        muted ? 'bg-[#f3ebe3]/16 text-[#f3ebe3]/70' : 'bg-[#C17A4A] text-[#1a0d06]'
      }`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

/* ───────────────────────── hoja de acciones ───────────────────────── */

export type SheetItem = {
  key: string;
  label: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'danger';
  /** Devuelve un texto para mostrar como aviso dentro de la hoja. */
  run: () => Promise<string | void> | string | void;
  /** Cierra la hoja al terminar. */
  close?: boolean;
};

const REPORT_REASONS = [
  { id: 'spam', label: 'Spam o publicidad' },
  { id: 'acoso', label: 'Acoso o insultos' },
  { id: 'inapropiado', label: 'Contenido inapropiado' },
  { id: 'suplantacion', label: 'Perfil falso o suplantación' },
  { id: 'estafa', label: 'Estafa o pedido de dinero' },
  { id: 'otro', label: 'Otro motivo' },
];

/**
 * Menú por persona (conversación, notificación o chat): acciones propias + Denunciar (con motivo) + Bloquear (con confirmación).
 */
export function SafetyActionSheet({
  title,
  subtitle,
  photo,
  items,
  onReport,
  onBlock,
  onClose,
}: {
  title: string;
  subtitle?: string;
  photo?: string;
  items: SheetItem[];
  onReport?: (reason: string) => Promise<void>;
  onBlock?: () => Promise<void>;
  onClose: () => void;
}) {
  const [stage, setStage] = useState<'menu' | 'report' | 'block'>('menu');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [reported, setReported] = useState(false);

  const run = async (task: () => Promise<string | void> | string | void, close?: boolean) => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const message = await task();
      if (close) {
        onClose();
        return;
      }
      if (typeof message === 'string') setNote(message);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(false);
    }
  };

  const row = (key: string, label: string, onClick: () => void, opts: { icon?: React.ReactNode; tone?: 'default' | 'danger'; hint?: string } = {}) => (
    <button
      key={key}
      type="button"
      disabled={busy}
      onClick={onClick}
      className={`flex w-full items-center gap-3 border-b border-[#b0947a]/10 px-5 py-3.5 text-left text-[0.95rem] transition-colors last:border-b-0 hover:bg-white/[0.03] disabled:opacity-50 phl:py-2.5 ${
        opts.tone === 'danger' ? 'text-[#eba0a0]' : 'text-[#f3ebe3]'
      }`}
    >
      {opts.icon && <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${opts.tone === 'danger' ? 'text-[#eba0a0]' : 'text-[#C17A4A]'}`}>{opts.icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        {opts.hint && <span className="mt-0.5 block text-[0.72rem] leading-snug text-[#f3ebe3]/55">{opts.hint}</span>}
      </span>
    </button>
  );

  return createPortal(
    <div className="sway-dialog-overlay fixed inset-0 z-[130] flex items-end justify-center md:items-center md:px-5 phl:items-center phl:px-5">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        role="dialog"
        aria-label={title}
        className="sway-dialog relative z-[131] flex max-h-[88dvh] w-full max-w-[26rem] flex-col overflow-hidden rounded-t-[1.35rem] pb-[max(0.25rem,var(--sab))] md:rounded-[1.25rem] md:pb-0 phl:max-h-[92dvh] phl:rounded-[1.1rem] phl:pb-0"
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#f3ebe3]/15 md:hidden phl:hidden" />
        <div className="flex items-center gap-3 border-b border-[#b0947a]/12 px-5 pb-3 pt-3 phl:py-2">
          {photo !== undefined && <Avatar alias={title} photo={photo} size="h-9 w-9" textSize="text-base" />}
          <div className="min-w-0 flex-1">
            <p className="truncate font-sway text-[1.2rem] leading-tight text-[#f3ebe3]">
              {stage === 'report' ? `Denunciar a ${title}` : stage === 'block' ? `¿Bloquear a ${title}?` : title}
            </p>
            {stage === 'menu' && subtitle && <p className="mt-0.5 truncate text-[0.72rem] text-[#f3ebe3]/58">{subtitle}</p>}
            {stage === 'report' && <p className="mt-0.5 text-[0.72rem] text-[#f3ebe3]/58">Elige el motivo. Es anónimo.</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full p-1.5 text-[#f3ebe3]/55 hover:text-[#f3ebe3]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {stage === 'menu' && (
            <>
              {items.map((item) =>
                row(item.key, item.label, () => void run(item.run, item.close), { icon: item.icon, tone: item.tone })
              )}
              {onReport && !reported &&
                row('report', 'Denunciar', () => { setNote(''); setStage('report'); }, {
                  icon: <Flag className="h-4 w-4" strokeWidth={1.8} />,
                  tone: 'danger',
                })}
              {onBlock &&
                row('block', 'Bloquear', () => { setNote(''); setStage('block'); }, {
                  icon: <Ban className="h-4 w-4" strokeWidth={1.8} />,
                  tone: 'danger',
                })}
            </>
          )}
          {stage === 'report' && onReport && (
            <>
              {REPORT_REASONS.map((reason) =>
                row(reason.id, reason.label, () =>
                  void run(async () => {
                    await onReport(reason.id);
                    setReported(true);
                    setStage('menu');
                    return 'Denuncia enviada. Gracias por cuidar la comunidad.';
                  })
                )
              )}
              {row('back', 'Volver', () => setStage('menu'), { icon: <ChevronLeft className="h-4 w-4" /> })}
            </>
          )}
          {stage === 'block' && onBlock && (
            <>
              <p className="px-5 pb-1 pt-3 text-[0.82rem] leading-relaxed text-[#f3ebe3]/62">
                No podrá escribirte ni ver tu actividad, y la conversación desaparece de tu bandeja. Puedes desbloquear desde Ajustes › Bloqueados.
              </p>
              {row('confirm', `Sí, bloquear a ${title}`, () => void run(onBlock, true), {
                icon: <Ban className="h-4 w-4" strokeWidth={1.8} />,
                tone: 'danger',
              })}
              {row('back', 'Cancelar', () => setStage('menu'), { icon: <ChevronLeft className="h-4 w-4" /> })}
            </>
          )}
        </div>
        {note && <p className="border-t border-[#b0947a]/12 px-5 py-2.5 text-center text-[0.76rem] text-[#f0c9a6]">{note}</p>}
      </div>
    </div>,
    document.body
  );
}

/* ───────────────────────── chips ───────────────────────── */

function FilterChip({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[0.5rem] border px-3 text-[0.76rem] tracking-[0.02em] transition-colors phl:h-7 phl:px-2.5 phl:text-[0.7rem] ${
        on
          ? 'border-[#C17A4A]/70 bg-[#C17A4A]/16 text-[#f3d2b6]'
          : 'border-[#b0947a]/20 bg-[#1c1816]/40 text-[#f3ebe3]/62 hover:border-[#C17A4A]/40 hover:text-[#f3ebe3]/85'
      }`}
    >
      {children}
      {count !== undefined && count > 0 && <span className={`tabular-nums ${on ? 'text-[#f3d2b6]' : 'text-[#C17A4A]'}`}>{count > 99 ? '99+' : count}</span>}
    </button>
  );
}

function BellButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  const count = Math.max(0, Math.min(99, Math.round(unread)));
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `Notificaciones, ${count} sin leer` : 'Notificaciones'}
      className="relative mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#b0947a]/28 bg-[#1c1816]/55 text-[#f3ebe3]/75 phl:mt-0 phl:h-9 phl:w-9"
    >
      <Bell className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.3} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[1.05rem] min-w-[1.05rem] items-center justify-center rounded-full border border-[#3a1418] bg-[#c47852] px-1 text-[0.58rem] font-medium tabular-nums leading-none text-[#1a0a0c]">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="sway-card flex flex-col items-center rounded-[1.2rem] px-6 py-10 text-center phl:py-6">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C17A4A]/30 bg-[#C17A4A]/10 text-[#C17A4A] phl:h-11 phl:w-11">
        {icon}
      </span>
      <p className="mt-4 font-sway text-[1.55rem] leading-snug text-[#f3ebe3] phl:mt-2 phl:text-[1.3rem]">{title}</p>
      <p className="mt-2 max-w-[20rem] text-sm leading-relaxed text-[#f3ebe3]/76">{hint}</p>
    </div>
  );
}

/* ───────────────────────── conversación (fila) ───────────────────────── */

function useLongPress(onLong: () => void, ms = 480) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  return {
    fired,
    handlers: {
      onPointerDown: (event: React.PointerEvent) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        fired.current = false;
        clear();
        timer.current = window.setTimeout(() => {
          fired.current = true;
          try { navigator.vibrate?.(12); } catch { /* ignore */ }
          onLong();
        }, ms);
      },
      onPointerUp: clear,
      onPointerLeave: clear,
      onPointerCancel: clear,
      onPointerMove: (event: React.PointerEvent) => {
        if (Math.abs(event.movementX) + Math.abs(event.movementY) > 6) clear();
      },
      onContextMenu: (event: React.MouseEvent) => {
        event.preventDefault();
        clear();
        fired.current = true;
        onLong();
      },
    },
  };
}

function ThreadRow({
  thread,
  active,
  showInfoTag,
  onOpen,
  onMenu,
}: {
  thread: SwayInboxThread;
  active: boolean;
  showInfoTag: boolean;
  onOpen: () => void;
  onMenu: () => void;
}) {
  const press = useLongPress(onMenu);
  const unreadCount = thread.unreadCount ?? (thread.unread ? 1 : 0);
  const bold = unreadCount > 0 && !thread.muted;
  return (
    <div
      className={`group relative flex items-center rounded-[1rem] border transition-colors ${
        active
          ? 'border-[#C17A4A]/60 bg-[#2a1e18]/85'
          : bold
            ? 'border-[#C17A4A]/22 bg-[#1c1612]/70 hover:border-[#C17A4A]/40'
            : 'border-transparent hover:border-[#b0947a]/16 hover:bg-[#1c1816]/45'
      }`}
    >
      <button
        type="button"
        {...press.handlers}
        onClick={() => {
          if (press.fired.current) return;
          onOpen();
        }}
        className="flex min-w-0 flex-1 select-none items-center gap-3 px-3 py-3 text-left phl:gap-2.5 phl:px-2 phl:py-2"
        aria-label={`Abrir conversación con ${thread.alias}${unreadCount > 0 ? `, ${unreadCount} sin leer` : ''}`}
      >
        <Avatar alias={thread.alias} photo={thread.photo} online={Boolean(thread.online)} size="h-12 w-12 phl:h-10 phl:w-10" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className={`truncate font-sway text-[1.14rem] leading-tight phl:text-[1rem] ${bold ? 'text-[#fbf3ec]' : 'text-[#f3ebe3]/90'}`}>
              {thread.alias}
            </span>
            {thread.online && <OnlineTag compact />}
            <span className="ml-auto flex shrink-0 items-center gap-1 pl-1">
              {thread.pinned && <Pin className="h-3 w-3 rotate-45 text-[#C17A4A]/80" strokeWidth={2} aria-label="Fijada" />}
              {thread.muted && <BellOff className="h-3 w-3 text-[#f3ebe3]/38" strokeWidth={2} aria-label="Silenciada" />}
              <span className={`text-[0.68rem] tabular-nums ${bold ? 'text-[#e9a877]' : 'text-[#f3ebe3]/38'}`}>{threadTime(thread.at)}</span>
            </span>
          </span>
          <span className="mt-1 flex items-center gap-1.5">
            {thread.lastFromMe && (
              thread.lastDelivery === 'sent'
                ? <Check className="h-3.5 w-3.5 shrink-0 text-[#f3ebe3]/38" strokeWidth={2.2} aria-label="Enviado" />
                : <CheckCheck className={`h-3.5 w-3.5 shrink-0 ${thread.lastDelivery === 'seen' ? 'text-[#d9956a]' : 'text-[#f3ebe3]/38'}`} strokeWidth={2.2} aria-label={thread.lastDelivery === 'seen' ? 'Visto' : 'Entregado'} />
            )}
            <span className={`min-w-0 flex-1 truncate text-[0.84rem] phl:text-[0.78rem] ${bold ? 'text-[#f3ebe3]/85' : 'text-[#f3ebe3]/58'}`}>
              {thread.lastFromMe ? `Tú: ${thread.preview}` : thread.preview}
            </span>
            <CountBadge count={unreadCount} muted={thread.muted} />
          </span>
          {showInfoTag && thread.infoRequest && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-[0.35rem] border border-[#C17A4A]/30 px-1.5 py-[1px] text-[0.6rem] tracking-[0.04em] text-[#e9a877]/90 phl:hidden">
              <Info className="h-2.5 w-2.5" strokeWidth={2} />
              {thread.peerGhost ? 'Pedido de información · fantasma' : 'Pedido de información'}
            </span>
          )}
        </span>
      </button>
      <button
        type="button"
        onClick={onMenu}
        aria-label={`Opciones de ${thread.alias}`}
        className="mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#f3ebe3]/72 transition hover:bg-white/5 hover:text-[#f3ebe3]/85 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100 phl:h-8 phl:w-8"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
    </div>
  );
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/* ───────────────────────── Mensajes (lista) ───────────────────────── */

type ThreadFilter = 'all' | 'unread' | 'info';

export function Inbox({
  onOpen,
  onNotify,
  onProfile,
  noticeUnread = 0,
  activeId = null,
  viewerKind,
}: {
  onOpen: (id: number) => void;
  onNotify?: () => void;
  onProfile?: (id: number) => void;
  noticeUnread?: number;
  activeId?: number | null;
  viewerKind?: 'acompanante' | 'cliente';
}) {
  const [threads, setThreads] = useState<SwayInboxThread[]>([]);
  const [boosted, setBoosted] = useState<SwayBoostedCompanion[]>([]);
  const [ghost, setGhost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ThreadFilter>('all');
  const [menuThread, setMenuThread] = useState<SwayInboxThread | null>(null);

  const reload = (quiet = false) => {
    if (!quiet) setLoading(true);
    return swayApi.inbox()
      .then((data) => {
        setThreads(data.threads || []);
        setBoosted(data.boosted || []);
        setGhost(Boolean(data.ghost));
        setFailed(false);
      })
      .catch(() => {
        if (!quiet) setFailed(true);
      })
      .finally(() => setLoading(false));
  };
  useEffect(() => { void reload(); }, []);
  // Al leer un chat en el panel derecho, su contador baja aquí.
  useEffect(() => {
    if (activeId == null) return;
    const id = window.setTimeout(() => void reload(true), 900);
    return () => window.clearTimeout(id);
  }, [activeId]);
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') void reload(true);
    };
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, []);

  const patch = (id: number, next: Partial<SwayInboxThread>) =>
    setThreads((prev) => prev.map((item) => (item.id === id ? { ...item, ...next } : item)));
  const drop = (id: number) => setThreads((prev) => prev.filter((item) => item.id !== id));

  const isCreator = viewerKind === 'acompanante';
  const infoCount = threads.filter((item) => item.infoRequest).length;
  const unreadThreads = threads.filter((item) => (item.unreadCount ?? (item.unread ? 1 : 0)) > 0 && !item.muted).length;
  const visible = useMemo(() => {
    const needle = normalize(query);
    const list = threads.filter((item) => {
      if (filter === 'unread' && !((item.unreadCount ?? (item.unread ? 1 : 0)) > 0)) return false;
      if (filter === 'info' && !item.infoRequest) return false;
      if (needle && !normalize(item.alias).includes(needle) && !normalize(item.preview).includes(needle)) return false;
      return true;
    });
    return [...list].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || Number(Boolean(b.peerBoosted)) - Number(Boolean(a.peerBoosted))
    );
  }, [threads, query, filter]);

  const menuItems = (thread: SwayInboxThread): SheetItem[] => {
    const unreadCount = thread.unreadCount ?? (thread.unread ? 1 : 0);
    const items: SheetItem[] = [];
    if (onProfile) {
      items.push({ key: 'profile', label: 'Ver perfil', icon: <UserRound className="h-4 w-4" strokeWidth={1.8} />, close: true, run: () => onProfile(thread.id) });
    }
    items.push({
      key: 'pin',
      label: thread.pinned ? 'Desfijar' : 'Fijar arriba',
      icon: thread.pinned ? <PinOff className="h-4 w-4" strokeWidth={1.8} /> : <Pin className="h-4 w-4" strokeWidth={1.8} />,
      close: true,
      run: async () => {
        if (ghost) {
          window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: 'account' } }));
          return;
        }
        const next = !thread.pinned;
        await swayApi.pinChat(thread.id, next);
        patch(thread.id, { pinned: next });
      },
    });
    if (unreadCount > 0) {
      items.push({
        key: 'read',
        label: 'Marcar como leída',
        icon: <CheckCheck className="h-4 w-4" strokeWidth={1.8} />,
        close: true,
        run: async () => {
          await swayApi.markSeen(thread.id);
          void reload(true);
        },
      });
    }
    items.push({
      key: 'mute',
      label: thread.muted ? 'Quitar silencio' : 'Silenciar',
      icon: <BellOff className="h-4 w-4" strokeWidth={1.8} />,
      run: async () => {
        if (ghost) {
          window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: 'account' } }));
          return;
        }
        const next = !thread.muted;
        await swayApi.muteChat(thread.id, next);
        patch(thread.id, { muted: next, unread: next ? false : (thread.unreadCount ?? 0) > 0 });
        setMenuThread((prev) => (prev ? { ...prev, muted: next } : prev));
        return next ? 'Silenciada: no te avisaremos de sus mensajes.' : 'Silencio quitado.';
      },
    });
    items.push({
      key: 'hide',
      label: 'Archivar conversación',
      icon: <EyeOff className="h-4 w-4" strokeWidth={1.8} />,
      close: true,
      run: async () => {
        if (ghost) {
          window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: 'account' } }));
          return;
        }
        await swayApi.deleteChat(thread.id);
        drop(thread.id);
      },
    });
    return items;
  };

  const showInfoTag = isCreator;
  const emptyAll = !loading && !failed && threads.length === 0;

  return (
    <div className="px-5 pb-28 pt-6 md:pb-12 lg:px-4 lg:pt-8 phl:px-3 phl:pb-6 phl:pt-3">
      <div className="flex items-start justify-between gap-3 lg:px-1">
        <div>
          <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/70 phl:hidden">CONVERSACIONES</p>
          <h1 className="mt-2 font-sway text-[2.55rem] leading-none tracking-[0.02em] text-[#f3ebe3] phl:mt-0 phl:text-[1.6rem]">Mensajes</h1>
        </div>
        {onNotify && <BellButton unread={noticeUnread} onClick={onNotify} />}
      </div>

      {ghost && (
        <div className="mt-4 rounded-[0.9rem] border border-[#C17A4A]/30 bg-[#C17A4A]/8 px-4 py-3 text-[0.8rem] leading-relaxed text-[#f0d6c2]/85 phl:mt-2 phl:py-2 phl:text-[0.72rem]">
          Estás explorando sin cuenta. Aquí solo ves las respuestas a «Pedir información». Crea tu cuenta para chatear.
        </div>
      )}

      {boosted.length > 0 && (
        <div className="mt-4 rounded-[0.95rem] border border-[#C17A4A]/28 bg-[#181310]/85 px-3.5 py-3 phl:mt-2 phl:py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[0.66rem] font-medium uppercase tracking-[0.14em] text-[#C17A4A]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
              Destacadas ahora
            </p>
          </div>
          <div className="-mx-1 mt-2.5 flex gap-3 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {boosted.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => (onProfile ? onProfile(person.id) : onOpen(person.id))}
                className="flex w-[4.4rem] shrink-0 flex-col items-center text-center"
              >
                <span className="relative inline-flex rounded-full p-[2px] ring-1 ring-[#C17A4A]/70">
                  <Avatar alias={person.alias} photo={person.photo} size="h-12 w-12" online={person.online} />
                </span>
                <span className="mt-1.5 w-full truncate text-[0.72rem] font-medium text-[#f3ebe3]">{person.alias}</span>
                {person.city && (
                  <span className="w-full truncate text-[0.62rem] text-[#f3ebe3]/74">{person.city}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {threads.length > 0 && (
        <>
          <label className="relative mt-5 block phl:mt-2.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f3ebe3]/38" strokeWidth={1.8} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre o mensaje"
              className="h-11 w-full rounded-[0.8rem] border border-[#b0947a]/20 bg-[#141110]/70 pl-10 pr-9 text-[0.88rem] text-[#f3ebe3] placeholder:text-[#f3ebe3]/32 focus:border-[#C17A4A]/55 focus:outline-none phl:h-9 phl:text-[0.8rem]"
              aria-label="Buscar conversaciones"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#f3ebe3]/74">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] phl:mt-2">
            <FilterChip on={filter === 'all'} onClick={() => setFilter('all')}>Todas</FilterChip>
            <FilterChip on={filter === 'unread'} onClick={() => setFilter('unread')} count={unreadThreads}>No leídos</FilterChip>
            {(isCreator || infoCount > 0) && (
              <FilterChip on={filter === 'info'} onClick={() => setFilter('info')} count={infoCount}>Pedidos de información</FilterChip>
            )}
          </div>
        </>
      )}

      <div className="mt-3 space-y-1.5 phl:mt-2 phl:space-y-1">
        {loading && threads.length === 0 && (
          <div className="space-y-2" aria-label="Cargando">
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex animate-pulse items-center gap-3 px-3 py-3">
                <span className="h-12 w-12 rounded-full bg-[#f3ebe3]/8" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/3 rounded bg-[#f3ebe3]/10" />
                  <span className="block h-3 w-2/3 rounded bg-[#f3ebe3]/6" />
                </span>
              </div>
            ))}
          </div>
        )}
        {failed && !loading && (
          <EmptyState
            icon={<MessageCircle className="h-6 w-6" strokeWidth={1.4} />}
            title="No pudimos cargar tus chats"
            hint="Revisa tu conexión y vuelve a intentarlo."
          />
        )}
        {emptyAll && (
          <EmptyState
            icon={<MessageCircle className="h-6 w-6" strokeWidth={1.4} />}
            title="Tu bandeja está tranquila"
            hint={
              ghost
                ? 'Toca «Pedir información» en un perfil y su respuesta llegará aquí.'
                : isCreator
                  ? 'Cuando un cliente te escriba o pida información, la conversación aparece aquí.'
                  : 'Abre un perfil y toca «Escribir» o «Pedir información» para empezar una conversación.'
            }
          />
        )}
        {!loading && threads.length > 0 && visible.length === 0 && (
          <p className="px-2 py-8 text-center text-sm text-[#f3ebe3]/58">
            {query ? `Sin resultados para «${query}».` : filter === 'unread' ? 'Estás al día: no hay mensajes sin leer.' : 'No hay pedidos de información por ahora.'}
          </p>
        )}
        {visible.map((thread) => (
          <ThreadRow
            key={thread.id}
            thread={thread}
            active={activeId === thread.id}
            showInfoTag={showInfoTag}
            onOpen={() => {
              if ((thread.unreadCount ?? 0) > 0) patch(thread.id, { unread: false, unreadCount: 0 });
              onOpen(thread.id);
            }}
            onMenu={() => setMenuThread(thread)}
          />
        ))}
      </div>

      {menuThread && (
        <SafetyActionSheet
          title={menuThread.alias}
          subtitle={menuThread.online ? 'En línea' : menuThread.muted ? 'Silenciada' : 'Conversación'}
          photo={menuThread.photo}
          items={menuItems(menuThread)}
          onReport={async (reason) => {
            if (ghost) {
              window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: 'account' } }));
              return;
            }
            await swayApi.reportChat(menuThread.id, reason);
          }}
          onBlock={async () => {
            if (ghost) {
              window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: 'account' } }));
              return;
            }
            await swayApi.blockUser(menuThread.id);
            drop(menuThread.id);
          }}
          onClose={() => setMenuThread(null)}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Notificaciones ───────────────────────── */

const CATEGORY_META: Record<SwayNoticeCategory, { label: string; icon: React.ReactNode; tint: string }> = {
  likes: { label: 'Me gusta', icon: <Heart className="h-2.5 w-2.5" strokeWidth={2.4} fill="currentColor" />, tint: 'bg-[#c4566a] text-white' },
  comments: { label: 'Comentarios', icon: <MessageSquareText className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#5f86c9] text-white' },
  followers: { label: 'Seguidores', icon: <UserPlus className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#6a9e7a] text-white' },
  fans: { label: 'Fans', icon: <Crown className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#d4a24a] text-[#1a0d06]' },
  money: { label: 'Compras y propinas', icon: <Coins className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#C17A4A] text-[#1a0d06]' },
  verification: { label: 'Verificación', icon: <BadgeCheck className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#4aa3c4] text-white' },
  info: { label: 'Pedidos de información', icon: <Info className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#a07ac9] text-white' },
  system: { label: 'Sistema', icon: <Sparkles className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#b0947a] text-[#12100e]' },
  message: { label: 'Mensajes', icon: <MessageCircle className="h-2.5 w-2.5" strokeWidth={2.4} />, tint: 'bg-[#3d9c6a] text-white' },
};

const CATEGORY_ORDER: SwayNoticeCategory[] = ['likes', 'comments', 'followers', 'fans', 'money', 'verification', 'info', 'system'];

function NoticeAvatar({ notice }: { notice: SwayNotice }) {
  const meta = CATEGORY_META[notice.category] || CATEGORY_META.system;
  const actors = notice.actors?.length ? notice.actors : [{ id: 0, alias: notice.alias || 'S', photo: notice.photo }];
  const stacked = notice.count > 1 && actors.length > 1;
  return (
    <span className="relative h-12 w-12 shrink-0 phl:h-10 phl:w-10">
      {stacked ? (
        <>
          <span className="absolute left-0 top-0"><Avatar alias={actors[1].alias} photo={actors[1].photo} size="h-8 w-8 phl:h-7 phl:w-7" textSize="text-sm" /></span>
          <span className="absolute bottom-0 right-0 rounded-full ring-2 ring-[#12100e]"><Avatar alias={actors[0].alias} photo={actors[0].photo} size="h-8 w-8 phl:h-7 phl:w-7" textSize="text-sm" /></span>
        </>
      ) : notice.fromId == null ? (
        <span className="sway-ring flex h-12 w-12 items-center justify-center rounded-full bg-[#2a1e18] text-[#C17A4A] phl:h-10 phl:w-10">
          {notice.category === 'verification' ? <BadgeCheck className="h-6 w-6" strokeWidth={1.5} /> : <Sparkles className="h-6 w-6" strokeWidth={1.5} />}
        </span>
      ) : (
        <Avatar alias={actors[0].alias} photo={actors[0].photo} size="h-12 w-12 phl:h-10 phl:w-10" />
      )}
      <span className={`absolute -bottom-0.5 -right-0.5 flex h-[1.15rem] w-[1.15rem] items-center justify-center rounded-full ring-2 ring-[#12100e] ${meta.tint}`}>
        {meta.icon}
      </span>
    </span>
  );
}

function NoticeRow({
  notice,
  busy,
  onGo,
  onMenu,
  onRespond,
  onWrite,
}: {
  notice: SwayNotice;
  busy: boolean;
  onGo: () => void;
  onMenu: () => void;
  onRespond: (action: 'accept' | 'reject') => void;
  onWrite?: () => void;
}) {
  const quoted = notice.category === 'comments' || notice.category === 'message';
  return (
    <article
      className={`rounded-[0.95rem] transition-colors ${
        notice.read ? 'hover:bg-white/[0.03]' : 'bg-[#C17A4A]/[0.07] hover:bg-[#C17A4A]/[0.1]'
      }`}
    >
      <div className="flex gap-3 px-2.5 py-2.5 phl:py-1.5">
        <button type="button" onClick={onGo} className="flex min-w-0 flex-1 gap-3 text-left" aria-label={`${notice.lead} ${notice.text}`}>
          <NoticeAvatar notice={notice} />
          <span className="min-w-0 flex-1 pt-0.5">
            <span className="block text-[0.86rem] leading-snug text-[#f3ebe3]/78 phl:text-[0.8rem]">
              <span className="font-semibold text-[#fbf3ec]">{notice.lead}</span> {notice.text}
              {(timeAgo(notice.at) || notice.kind === 'affinity') && (
                <span className="whitespace-nowrap text-[0.72rem] text-[#f3ebe3]/38"> · {timeAgo(notice.at) || 'Sugerencia'}</span>
              )}
            </span>
            {notice.detail && (
              <span className="mt-1 block truncate text-[0.78rem] text-[#f3ebe3]/58 phl:text-[0.72rem]">
                {quoted ? `«${notice.detail}»` : notice.detail}
              </span>
            )}
          </span>
        </button>
        <div className="flex shrink-0 flex-col items-end justify-between gap-1">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Opciones de la notificación"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#f3ebe3]/72 hover:bg-white/5 hover:text-[#f3ebe3]/85"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {!notice.read && <span className="mb-1.5 mr-2.5 h-2 w-2 rounded-full bg-[#C17A4A]" aria-label="Sin leer" />}
        </div>
      </div>
      {notice.action === 'connect' && notice.fromId != null && (
        <div className="flex gap-2 pb-2.5 pl-[4.35rem] pr-3 phl:pl-[3.85rem]">
          <button
            type="button"
            disabled={busy}
            onClick={() => onRespond('accept')}
            className="h-8 flex-1 rounded-[0.5rem] bg-[#C17A4A] text-[0.76rem] font-medium text-[#1a0d06] disabled:opacity-50"
          >
            Aceptar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRespond('reject')}
            className="h-8 flex-1 rounded-[0.5rem] border border-[#b0947a]/28 text-[0.76rem] text-[#f3ebe3]/75 disabled:opacity-50"
          >
            Rechazar
          </button>
        </div>
      )}
      {notice.action === 'write' && onWrite && (
        <div className="pb-2.5 pl-[4.35rem] phl:pl-[3.85rem]">
          <button
            type="button"
            onClick={onWrite}
            className="inline-flex h-8 items-center gap-1.5 rounded-[0.5rem] border border-[#C17A4A]/55 px-3 text-[0.76rem] text-[#f0c9a6] hover:bg-[#C17A4A]/10"
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
            Escribirle
          </button>
        </div>
      )}
    </article>
  );
}

function sectionOf(notice: SwayNotice): string {
  const ms = parseAt(notice.at);
  if (Number.isNaN(ms)) return notice.kind === 'affinity' ? 'Sugerencias' : 'Anteriores';
  const days = Math.round((startOfDay(Date.now()) - startOfDay(ms)) / 86400000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return 'Esta semana';
  return 'Anteriores';
}

type NoticeTab = 'all' | 'interactions' | 'messages';

export function Notices({
  onClose,
  onOpen,
  onChat,
  onMyProfile,
  onChanged,
  onUnread,
  initialTab = 'all',
}: {
  onClose: () => void;
  /** Abrir el perfil de alguien. */
  onOpen?: (id: number) => void;
  onChat?: (id: number) => void;
  /** Publicaciones propias y verificación viven en Mi perfil. */
  onMyProfile?: () => void;
  onChanged?: () => void;
  onUnread?: (count: number) => void;
  initialTab?: NoticeTab;
}) {
  const [tab, setTab] = useState<NoticeTab>(initialTab);
  const [category, setCategory] = useState<SwayNoticeCategory | 'all'>('all');
  const [items, setItems] = useState<SwayNotice[]>([]);
  const [threads, setThreads] = useState<SwayInboxThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [menu, setMenu] = useState<SwayNotice | null>(null);
  const [mutedCount, setMutedCount] = useState(0);

  const pushUnread = (list: SwayNotice[]) => onUnread?.(list.filter((item) => !item.read).length);

  const reload = async () => {
    setLoadError('');
    try {
      const [data, inbox] = await Promise.all([swayApi.notices(), swayApi.inbox().catch(() => ({ threads: [] as SwayInboxThread[] }))]);
      setItems(data.notices || []);
      setThreads(inbox.threads || []);
      setMutedCount(Number(data.mutedCount) || 0);
      onUnread?.(Math.max(0, Number(data.unread) || 0));
    } catch (err) {
      setItems([]);
      const aborted = err instanceof Error && (err.name === 'AbortError' || /abort/i.test(err.message));
      setLoadError(aborted ? 'Los avisos tardaron demasiado. Intenta de nuevo.' : err instanceof Error ? err.message : 'No pudimos cargar los avisos.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void reload(); }, []);

  const markRead = (ids: string[]) => {
    const fresh = ids.filter((id) => items.some((item) => item.id === id && !item.read));
    if (fresh.length === 0) return;
    const next = items.map((item) => (fresh.includes(item.id) ? { ...item, read: true } : item));
    setItems(next);
    pushUnread(next);
    void swayApi.readNotices(fresh).catch(() => undefined);
  };

  const respond = async (notice: SwayNotice, action: 'accept' | 'reject') => {
    if (busyId || notice.fromId == null) return;
    setBusyId(notice.id);
    try {
      if (action === 'accept') await swayApi.acceptConnect(notice.fromId);
      else await swayApi.rejectConnect(notice.fromId);
      markRead([notice.id]);
      await reload();
      onChanged?.();
    } catch {
      /* la lista queda igual */
    } finally {
      setBusyId(null);
    }
  };

  const go = (notice: SwayNotice) => {
    markRead([notice.id]);
    const target = notice.target;
    if (!target) return;
    if (target.type === 'chat' && target.id != null) onChat?.(target.id);
    else if (target.type === 'profile' && target.id != null) onOpen?.(target.id);
    else if (target.type === 'post') {
      // Avisos oficiales y respuestas abren el perfil de quien publicó.
      if ((notice.kind === 'reply' || notice.kind === 'official') && notice.fromId != null) onOpen?.(notice.fromId);
      else onMyProfile?.();
    } else if (target.type === 'verify') onMyProfile?.();
  };

  const interactions = items.filter((item) => item.category !== 'message');
  const interactionUnread = interactions.filter((item) => !item.read).length;
  const messageUnread = threads.filter((item) => (item.unreadCount ?? (item.unread ? 1 : 0)) > 0 && !item.muted).length;
  const allUnread = items.filter((item) => !item.read).length;
  const categoriesPresent = CATEGORY_ORDER.filter((key) => interactions.some((item) => item.category === key));

  const listed = tab === 'all'
    ? items
    : interactions.filter((item) => category === 'all' || item.category === category);

  const sections = useMemo(() => {
    const out: { title: string; items: SwayNotice[] }[] = [];
    for (const item of listed) {
      const title = sectionOf(item);
      const last = out[out.length - 1];
      if (last && last.title === title) last.items.push(item);
      else out.push({ title, items: [item] });
    }
    return out;
  }, [listed]);

  const menuItems = (notice: SwayNotice): SheetItem[] => {
    const list: SheetItem[] = [];
    if (notice.fromId != null && onOpen) {
      list.push({ key: 'profile', label: 'Ver perfil', icon: <UserRound className="h-4 w-4" strokeWidth={1.8} />, close: true, run: () => onOpen(notice.fromId!) });
    }
    if (!notice.read) {
      list.push({ key: 'read', label: 'Marcar como leída', icon: <Check className="h-4 w-4" strokeWidth={1.8} />, close: true, run: () => markRead([notice.id]) });
    }
    list.push({
      key: 'hide',
      label: 'Ocultar esta notificación',
      icon: <EyeOff className="h-4 w-4" strokeWidth={1.8} />,
      close: true,
      run: async () => {
        await swayApi.hideNotice(notice.id);
        const next = items.filter((item) => item.id !== notice.id);
        setItems(next);
        pushUnread(next);
      },
    });
    if (notice.fromId != null) {
      list.push({
        key: 'mute',
        label: `Silenciar a ${notice.alias}`,
        icon: <BellOff className="h-4 w-4" strokeWidth={1.8} />,
        close: true,
        run: async () => {
          await swayApi.muteNotices(notice.fromId!, true);
          await reload();
        },
      });
    }
    return list;
  };

  const markAll = () => markRead(items.filter((item) => !item.read).map((item) => item.id));

  const tabs: { id: NoticeTab; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: allUnread },
    { id: 'interactions', label: 'Interacciones', count: interactionUnread },
    { id: 'messages', label: 'Mensajes', count: messageUnread },
  ];

  return (
    <div className="sway-panel-sheet sway-notices-backdrop fixed inset-0 z-50 mx-auto flex max-w-md flex-col text-[#f3ebe3]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-5 pt-5 md:px-7 md:pt-7 phl:grid-cols-[minmax(0,1fr)_auto_auto] phl:px-4 phl:pt-2.5">
        <h2 className="col-start-1 row-start-1 truncate font-sway text-[2.3rem] leading-none tracking-[0.02em] text-[#f3ebe3] phl:text-[1.5rem]">Notificaciones</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="col-start-2 row-start-1 rounded-full border border-[#b0947a]/28 p-2 phl:col-start-3 phl:p-1.5">
          <X className="h-4 w-4" />
        </button>
        <div className="col-span-2 row-start-2 mt-2 flex min-h-[2rem] items-center justify-between gap-3 phl:col-span-1 phl:col-start-2 phl:row-start-1 phl:mt-0">
          <p className="text-[0.8rem] text-[#f3ebe3]/58 phl:hidden">
            {loadError ? 'No se pudieron cargar' : allUnread > 0 ? `${allUnread} sin leer` : 'Estás al día'}
          </p>
          {allUnread > 0 && tab !== 'messages' && (
            <button
              type="button"
              onClick={markAll}
              className="inline-flex h-8 items-center gap-1.5 rounded-[0.5rem] border border-[#C17A4A]/40 px-2.5 text-[0.74rem] text-[#f0c9a6] hover:bg-[#C17A4A]/10 phl:h-7 phl:text-[0.7rem]"
            >
              <CheckCheck className="h-3.5 w-3.5" strokeWidth={2} />
              Marcar todo como leído
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex gap-1 border-b border-[#b0947a]/14 px-5 md:px-7 phl:mt-2 phl:px-4" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`relative -mb-px inline-flex h-10 flex-1 items-center justify-center gap-1.5 border-b-2 px-1 font-sway text-[0.98rem] tracking-[0.02em] transition-colors phl:h-8 phl:text-[0.88rem] ${
              tab === item.id ? 'border-[#C17A4A] text-[#f3ebe3]' : 'border-transparent text-[#f3ebe3]/76 hover:text-[#f3ebe3]/80'
            }`}
          >
            {item.label}
            {item.count > 0 && <CountBadge count={item.count} />}
          </button>
        ))}
      </div>

      {tab === 'interactions' && categoriesPresent.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-5 pb-1 pt-3 [scrollbar-width:none] md:px-7 phl:px-4 phl:pt-2">
          <FilterChip on={category === 'all'} onClick={() => setCategory('all')}>Todo</FilterChip>
          {categoriesPresent.map((key) => (
            <FilterChip
              key={key}
              on={category === key}
              onClick={() => setCategory(key)}
              count={interactions.filter((item) => item.category === key && !item.read).length}
            >
              {CATEGORY_META[key].label}
            </FilterChip>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-10 pt-2 md:px-5 phl:px-2 phl:pb-4">
        {loading && <p className="px-2 py-8 text-center text-sm text-[#f3ebe3]/55">Cargando…</p>}

        {!loading && tab === 'messages' && (
          threads.length === 0 ? (
            <div className="px-2 pt-3">
              <EmptyState
                icon={<MessageCircle className="h-6 w-6" strokeWidth={1.4} />}
                title="Sin mensajes todavía"
                hint="Cuando alguien te escriba, lo verás aquí y en Mensajes."
              />
            </div>
          ) : (
            <div className="space-y-1 pt-1">
              {[...threads]
                .sort((a, b) => Number((b.unreadCount ?? 0) > 0 && !b.muted) - Number((a.unreadCount ?? 0) > 0 && !a.muted))
                .map((thread) => {
                  const count = thread.unreadCount ?? (thread.unread ? 1 : 0);
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => onChat?.(thread.id)}
                      className={`flex w-full items-center gap-3 rounded-[0.95rem] px-2.5 py-2.5 text-left transition-colors hover:bg-white/[0.03] phl:py-1.5 ${count > 0 && !thread.muted ? 'bg-[#C17A4A]/[0.06]' : ''}`}
                    >
                      <Avatar alias={thread.alias} photo={thread.photo} online={Boolean(thread.online)} size="h-11 w-11 phl:h-9 phl:w-9" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-sway text-[1.05rem] leading-tight text-[#f3ebe3]">{thread.alias}</span>
                          {thread.online && <OnlineTag compact />}
                          {thread.muted && <BellOff className="h-3 w-3 shrink-0 text-[#f3ebe3]/38" strokeWidth={2} />}
                          <span className="ml-auto shrink-0 text-[0.66rem] text-[#f3ebe3]/76">{timeAgo(thread.at)}</span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span className={`min-w-0 flex-1 truncate text-[0.8rem] ${count > 0 ? 'text-[#f3ebe3]/80' : 'text-[#f3ebe3]/58'}`}>
                            {thread.lastFromMe ? `Tú: ${thread.preview}` : thread.preview}
                          </span>
                          <CountBadge count={count} muted={thread.muted} />
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          )
        )}

        {!loading && loadError && tab !== 'messages' && (
          <div className="px-2 pt-3">
            <EmptyState
              icon={<Bell className="h-6 w-6" strokeWidth={1.4} />}
              title="No pudimos cargar los avisos"
              hint={loadError}
            />
            <button
              type="button"
              onClick={() => { setLoading(true); void reload(); }}
              className="mx-auto mt-3 flex h-10 items-center rounded-[0.6rem] border border-[#C17A4A]/40 px-4 text-[0.78rem] text-[#f0c9a6]"
            >
              Intentar de nuevo
            </button>
          </div>
        )}

        {!loading && !loadError && tab !== 'messages' && listed.length === 0 && (
          <div className="px-2 pt-3">
            <EmptyState
              icon={<Bell className="h-6 w-6" strokeWidth={1.4} />}
              title={tab === 'all' ? 'Todo en calma por aquí' : 'Sin interacciones nuevas'}
              hint={
                tab === 'all'
                  ? 'Los me gusta, comentarios, seguidores, compras y mensajes nuevos aparecerán aquí.'
                  : category === 'all'
                    ? 'Cuando alguien reaccione, comente o te siga, lo verás aquí.'
                    : `No hay avisos de ${CATEGORY_META[category].label.toLowerCase()} por ahora.`
              }
            />
          </div>
        )}

        {!loading && tab !== 'messages' && sections.map((section) => (
          <section key={section.title} className="mt-3 first:mt-1 phl:mt-2">
            <p className="px-2.5 pb-1.5 text-[0.66rem] tracking-[0.14em] text-[#C17A4A]/70">{section.title.toUpperCase()}</p>
            <div className="space-y-0.5">
              {section.items.map((notice) => (
                <NoticeRow
                  key={notice.id}
                  notice={notice}
                  busy={busyId === notice.id}
                  onGo={() => go(notice)}
                  onMenu={() => setMenu(notice)}
                  onRespond={(action) => void respond(notice, action)}
                  onWrite={
                    onChat && notice.fromId != null
                      ? () => {
                        markRead([notice.id]);
                        onChat(notice.fromId!);
                      }
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        ))}

        {!loading && tab !== 'messages' && mutedCount > 0 && (
          <MutedFooter count={mutedCount} onChanged={() => void reload()} />
        )}
      </div>

      {menu && (
        <SafetyActionSheet
          title={menu.fromId != null ? menu.alias : 'Notificación'}
          subtitle={[CATEGORY_META[menu.category]?.label || 'Aviso', timeAgo(menu.at)].filter(Boolean).join(' · ')}
          photo={menu.fromId != null ? menu.photo : undefined}
          items={menuItems(menu)}
          onReport={menu.fromId != null ? (reason) => swayApi.reportUser(menu.fromId!, reason, 'notice').then(() => undefined) : undefined}
          onBlock={menu.fromId != null ? async () => {
            await swayApi.blockUser(menu.fromId!);
            await reload();
            onChanged?.();
          } : undefined}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}

function MutedFooter({ count, onChanged }: { count: number; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState<{ id: number; alias: string; photo: string }[]>([]);
  useEffect(() => {
    if (!open) return;
    swayApi.noticeMutes().then((data) => setPeople(data.muted || [])).catch(() => setPeople([]));
  }, [open, count]);
  return (
    <div className="mx-2 mt-6 rounded-[0.9rem] border border-[#b0947a]/14 px-4 py-3 text-[0.78rem] text-[#f3ebe3]/76">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center gap-2 text-left">
        <BellOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
        <span className="flex-1">Silenciaste los avisos de {count} {count === 1 ? 'perfil' : 'perfiles'}.</span>
        <span className="text-[#e9a877]">{open ? 'Ocultar' : 'Gestionar'}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-2">
          {people.map((person) => (
            <div key={person.id} className="flex items-center gap-2.5">
              <Avatar alias={person.alias} photo={person.photo} size="h-8 w-8" textSize="text-sm" />
              <span className="min-w-0 flex-1 truncate text-[#f3ebe3]/80">{person.alias}</span>
              <button
                type="button"
                onClick={() => void swayApi.muteNotices(person.id, false).then(onChanged)}
                className="rounded-[0.45rem] border border-[#C17A4A]/45 px-2.5 py-1 text-[0.7rem] text-[#f0c9a6]"
              >
                Quitar silencio
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
