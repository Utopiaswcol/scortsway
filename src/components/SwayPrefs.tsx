import React, { useMemo, useRef, useState } from 'react';
import { swayApi, type SwayPerson, type SwayProfileType } from '../sway/client';
import { QuitSignupControl } from './QuitSignupControl';

/** Seek gender keys stored in DB / used by the explorer filter. */
export type SeekGender = 'hombres' | 'mujeres' | 'parejas';

/**
 * Typical seek targets by the user's own profile role (conscious baseline):
 * - hombre  → mujeres + parejas
 * - mujer   → hombres + parejas
 * - pareja  → hombres + mujeres + parejas
 */
export function defaultSeekGenders(profileType: SwayProfileType): SeekGender[] {
  if (profileType === 'hombre') return ['mujeres', 'parejas'];
  if (profileType === 'mujer') return ['hombres', 'parejas'];
  return ['hombres', 'mujeres', 'parejas'];
}

export function seekGenderLabel(id: SeekGender): string {
  if (id === 'hombres') return 'hombres';
  if (id === 'mujeres') return 'mujeres';
  return 'parejas';
}

function formatSeekList(ids: SeekGender[]): string {
  const labels = ids.map(seekGenderLabel);
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} y ${labels[1]}`;
  return `${labels[0]}, ${labels[1]} y ${labels[2]}`;
}

function sameSet(a: SeekGender[], b: SeekGender[]) {
  if (a.length !== b.length) return false;
  const set = new Set(b);
  return a.every((item) => set.has(item));
}

/** Uncommon for role: not “all”, not the defaults, and not a subset of the defaults. */
export function isUncommonSeek(profileType: SwayProfileType, selected: SeekGender[]): boolean {
  if (selected.length === 0) return false;
  if (selected.length === OPTIONS.length) return false;
  const defaults = defaultSeekGenders(profileType);
  if (sameSet(selected, defaults)) return false;
  const allowed = new Set(defaults);
  return selected.some((item) => !allowed.has(item));
}

const OPTIONS: { id: SeekGender; label: string }[] = [
  { id: 'hombres', label: 'Hombres' },
  { id: 'mujeres', label: 'Mujeres' },
  { id: 'parejas', label: 'Parejas' },
];

const AGE_MIN = 18;
const AGE_MAX = 70;
const DEFAULT_AGE_LO = 28;
const DEFAULT_AGE_HI = 42;

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)';

function softVibrate() {
  try {
    navigator.vibrate?.(110);
  } catch {
    /* ignore */
  }
}

function DualAgeSlider({
  lo,
  hi,
  onChange,
}: {
  lo: number;
  hi: number;
  onChange: (lo: number, hi: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<'lo' | 'hi' | null>(null);

  const pct = (value: number) => ((value - AGE_MIN) / (AGE_MAX - AGE_MIN)) * 100;

  const valueFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return AGE_MIN;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(AGE_MIN + ratio * (AGE_MAX - AGE_MIN));
  };

  const move = (clientX: number) => {
    if (!drag.current) return;
    const next = valueFromClientX(clientX);
    if (drag.current === 'lo') {
      onChange(Math.min(next, hi - 1), hi);
    } else {
      onChange(lo, Math.max(next, lo + 1));
    }
  };

  const start = (which: 'lo' | 'hi') => (event: React.PointerEvent) => {
    event.preventDefault();
    drag.current = which;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    softVibrate();
  };

  const end = () => {
    drag.current = null;
  };

  return (
    <div className="w-full px-1 pt-2">
      <div
        ref={trackRef}
        className="relative h-8 w-full touch-none"
        onPointerMove={(event) => move(event.clientX)}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#C17A4A]/35" />
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#d4af37]/90"
          style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }}
        />
        <button
          type="button"
          aria-label={`Edad mínima ${lo}`}
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f0e0c0]/80 bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.55)]"
          style={{ left: `${pct(lo)}%` }}
          onPointerDown={start('lo')}
        />
        <button
          type="button"
          aria-label={`Edad máxima ${hi}`}
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f0e0c0]/80 bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.55)]"
          style={{ left: `${pct(hi)}%` }}
          onPointerDown={start('hi')}
        />
      </div>
      <div className="relative mt-1 h-5 text-[0.85rem] text-[#f3ebe3]/85">
        <span className="absolute -translate-x-1/2 font-sway" style={{ left: `${pct(lo)}%` }}>{lo}</span>
        <span className="absolute -translate-x-1/2 font-sway" style={{ left: `${pct(hi)}%` }}>{hi >= AGE_MAX ? '70+' : hi}</span>
      </div>
    </div>
  );
}

export function SwayPrefs({
  profile,
  onDone,
  onExit,
}: {
  profile: SwayPerson;
  onDone: (next: SwayPerson) => void;
  onExit?: () => void;
}) {
  const defaults = useMemo(() => defaultSeekGenders(profile.profileType), [profile.profileType]);
  const [selected, setSelected] = useState<SeekGender[]>(() => {
    if (profile.seekGenders.length > 0) return profile.seekGenders;
    if (profile.visibleTo?.length) return profile.visibleTo;
    return [...defaults];
  });
  const [ageLo, setAgeLo] = useState(() => profile.seekAgeMin || DEFAULT_AGE_LO);
  const [ageHi, setAgeHi] = useState(() => profile.seekAgeMax || DEFAULT_AGE_HI);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const allOn = selected.length === OPTIONS.length;

  const toggle = (id: SeekGender) => {
    softVibrate();
    setError('');
    setConfirmOpen(false);
    const on = selected.includes(id);
    if (on) {
      if (selected.length <= 1) return;
      setSelected(selected.filter((item) => item !== id));
      return;
    }
    setSelected([...selected, id]);
  };

  const onSelectAll = () => {
    softVibrate();
    setError('');
    setConfirmOpen(false);
    if (allOn) {
      setSelected([...defaults]);
      return;
    }
    setSelected(OPTIONS.map((item) => item.id));
  };

  const persist = async () => {
    if (selected.length === 0 || busy) return;
    softVibrate();
    setBusy(true);
    setError('');
    setConfirmOpen(false);
    try {
      const result = await swayApi.savePrefs({
        seekGenders: selected,
        visibleTo: selected,
        seekAgeMin: ageLo,
        seekAgeMax: ageHi,
      });
      onDone(result.profile);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const submit = () => {
    if (selected.length === 0 || busy) return;
    softVibrate();
    setError('');
    if (isUncommonSeek(profile.profileType, selected)) {
      setConfirmOpen(true);
      return;
    }
    void persist();
  };

  const confirmCopy = `Vas a ver y ser visible para ${formatSeekList(selected)}. ¿Continuar?`;

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-8 pb-10 text-[#f3ebe3]"
      style={{ background: quizBackdrop }}
    >
      {onExit && <QuitSignupControl onConfirm={onExit} />}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative pt-12 text-center" style={{ animation: 'swayRise 420ms ease-out' }}>
        <h1
          className="font-sway text-[clamp(1.7rem,6.5vw,2.15rem)] font-medium leading-[1.2] tracking-[0.01em]"
          style={{ textShadow: '0 0 18px rgba(232,238,246,0.18)' }}
        >
          Busco y soy visible para
        </h1>
      </div>

      <div className="relative mt-8 flex flex-col items-center gap-3">
        {OPTIONS.map((item) => {
          const on = selected.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggle(item.id)}
              className={`sway-select flex min-h-[3.15rem] w-full max-w-[18.5rem] items-center justify-center font-sway text-[1.05rem] ${
                on ? 'sway-select-on' : ''
              }`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onSelectAll}
          className="mt-0.5 text-center text-[0.9rem] tracking-[0.04em] text-[#d4af37]/90 transition-colors hover:text-[#e8d5a0]"
        >
          Seleccionar todos
        </button>
      </div>

      <div className="relative mx-auto mt-8 w-full max-w-[18.5rem]">
        <p className="text-left text-[0.95rem] text-[#f3ebe3]/78">Rango de edad</p>
        <DualAgeSlider
          lo={ageLo}
          hi={ageHi}
          onChange={(nextLo, nextHi) => {
            setAgeLo(nextLo);
            setAgeHi(nextHi);
          }}
        />
        {(profile.profileType === 'hombre' || profile.profileType === 'mujer') && (
          <p className="mt-2 text-left text-[0.76rem] leading-relaxed text-[#f3ebe3]/58">
            Solo verás y serás visible para personas dentro de este rango de edad.
          </p>
        )}
      </div>

      {confirmOpen && (
        <div className="relative mx-auto mt-6 w-full max-w-[18.5rem] rounded-[0.45rem] border border-[#d4af37]/45 bg-[#120608]/92 px-4 py-4 text-center shadow-[0_0_24px_rgba(212,175,55,0.18)]">
          <p className="font-sway text-[1.05rem] leading-snug text-[#f3ebe3]/92">{confirmCopy}</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              className="sway-select flex h-11 flex-1 items-center justify-center font-sway text-[0.95rem]"
              onClick={() => {
                softVibrate();
                setConfirmOpen(false);
              }}
            >
              No
            </button>
            <button
              type="button"
              className="sway-select sway-select-on flex h-11 flex-1 items-center justify-center font-sway text-[0.95rem]"
              onClick={() => void persist()}
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {error && <p className="relative mt-4 text-center text-sm text-[#e0b08a]">{error}</p>}

      <div className="relative mt-auto flex flex-col items-center pt-8">
        <button
          type="button"
          disabled={busy || selected.length === 0}
          onClick={submit}
          className="sway-select flex min-h-[3.35rem] w-full max-w-[18.5rem] items-center justify-center font-sway text-[1.12rem] tracking-[0.02em] disabled:opacity-40"
        >
          {busy ? 'Entrando…' : 'Entrar al explorador'}
        </button>
      </div>

      <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
