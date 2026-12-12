import React, { useMemo, useRef, useState } from 'react';
import { swayApi, type SwayPerson, type SwayProfileType } from '../sway/client';

/** Seek gender keys stored in DB / used by the explorer filter. */
export type SeekGender = 'hombres' | 'mujeres' | 'parejas';

/**
 * Default seek targets by the user's own profile role (conscious baseline):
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
  'radial-gradient(ellipse 120% 90% at 6% -8%, rgba(200,133,78,0.48) 0%, rgba(122,42,40,0.24) 28%, transparent 58%), linear-gradient(180deg, #5a1a1c 0%, #3a0d12 28%, #23090a 62%, #140406 100%)';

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
        <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#c4a574]/35" />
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
      <div className="relative mt-1 h-5 text-[0.85rem] text-[#f3e6d4]/85">
        <span className="absolute -translate-x-1/2 font-sway" style={{ left: `${pct(lo)}%` }}>{lo}</span>
        <span className="absolute -translate-x-1/2 font-sway" style={{ left: `${pct(hi)}%` }}>{hi >= AGE_MAX ? '70+' : hi}</span>
      </div>
    </div>
  );
}

export function SwayPrefs({
  profile,
  onDone,
}: {
  profile: SwayPerson;
  onDone: (next: SwayPerson) => void;
}) {
  const defaults = useMemo(() => defaultSeekGenders(profile.profileType), [profile.profileType]);
  const [selected, setSelected] = useState<SeekGender[]>(() => (
    profile.seekGenders.length > 0 ? profile.seekGenders : [...defaults]
  ));
  const [ageLo, setAgeLo] = useState(() => profile.seekAgeMin || DEFAULT_AGE_LO);
  const [ageHi, setAgeHi] = useState(() => profile.seekAgeMax || DEFAULT_AGE_HI);
  const [pending, setPending] = useState<SeekGender | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const allOn = selected.length === OPTIONS.length;

  const toggle = (id: SeekGender) => {
    softVibrate();
    setError('');
    setConfirmAll(false);
    const on = selected.includes(id);
    if (on) {
      if (selected.length <= 1) return;
      setPending(null);
      setSelected(selected.filter((item) => item !== id));
      return;
    }
    if (!defaults.includes(id)) {
      setPending(id);
      return;
    }
    setPending(null);
    setSelected([...selected, id]);
  };

  const acceptOutside = () => {
    if (!pending) return;
    softVibrate();
    setSelected((prev) => (prev.includes(pending) ? prev : [...prev, pending]));
    setPending(null);
  };

  const onSelectAll = () => {
    softVibrate();
    setError('');
    setPending(null);
    if (allOn) {
      setSelected([...defaults]);
      setConfirmAll(false);
      return;
    }
    const wouldAddOutside = OPTIONS.some((item) => !defaults.includes(item.id) && !selected.includes(item.id));
    if (wouldAddOutside) {
      setConfirmAll(true);
      return;
    }
    setSelected(OPTIONS.map((item) => item.id));
  };

  const acceptAll = () => {
    softVibrate();
    setSelected(OPTIONS.map((item) => item.id));
    setConfirmAll(false);
  };

  const submit = async () => {
    if (selected.length === 0 || busy) return;
    softVibrate();
    setBusy(true);
    setError('');
    try {
      const result = await swayApi.savePrefs({
        seekGenders: selected,
        seekAgeMin: ageLo,
        seekAgeMax: ageHi,
      });
      onDone(result.profile);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const outsideLabel = pending ? seekGenderLabel(pending) : '';
  const confirmCopy = confirmAll
    ? 'Vas a ver perfiles de hombres, mujeres y parejas. ¿Aceptas?'
    : pending
      ? `Vas a ver perfiles de ${outsideLabel}. ¿Aceptas?`
      : '';

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-8 pb-10 text-[#f3e6d4]"
      style={{ background: quizBackdrop }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative pt-12 text-center" style={{ animation: 'swayRise 420ms ease-out' }}>
        <h1
          className="font-sway text-[clamp(1.85rem,7vw,2.25rem)] font-medium tracking-[0.01em]"
          style={{ textShadow: '0 0 18px rgba(243,230,212,0.18)' }}
        >
          ¿Qué quieres ver?
        </h1>
        <p className="mt-2.5 text-[0.95rem] text-[#f3e6d4]/70">Esto define los perfiles que aparecerán.</p>
      </div>

      <div className="relative mt-10 flex flex-col items-center gap-3.5">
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
          className="mt-1 text-center text-[0.9rem] tracking-[0.04em] text-[#d4af37]/90 transition-colors hover:text-[#e8d5a0]"
        >
          Seleccionar todos
        </button>
      </div>

      <div className="relative mx-auto mt-10 w-full max-w-[18.5rem]">
        <p className="text-left text-[0.95rem] text-[#f3e6d4]/78">Rango de edad</p>
        <DualAgeSlider
          lo={ageLo}
          hi={ageHi}
          onChange={(nextLo, nextHi) => {
            setAgeLo(nextLo);
            setAgeHi(nextHi);
          }}
        />
      </div>

      {(pending || confirmAll) && (
        <div className="relative mx-auto mt-8 w-full max-w-[18.5rem] rounded-[0.45rem] border border-[#d4af37]/45 bg-[#120608]/92 px-4 py-4 text-center shadow-[0_0_24px_rgba(212,175,55,0.18)]">
          <p className="font-sway text-[1.05rem] leading-snug text-[#f3e6d4]/92">{confirmCopy}</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              className="sway-select flex h-11 flex-1 items-center justify-center font-sway text-[0.95rem]"
              onClick={() => {
                softVibrate();
                setPending(null);
                setConfirmAll(false);
              }}
            >
              No
            </button>
            <button
              type="button"
              className="sway-select sway-select-on flex h-11 flex-1 items-center justify-center font-sway text-[0.95rem]"
              onClick={() => (confirmAll ? acceptAll() : acceptOutside())}
            >
              Acepto
            </button>
          </div>
        </div>
      )}

      {error && <p className="relative mt-4 text-center text-sm text-[#e7b5a4]">{error}</p>}

      <div className="relative mt-auto flex flex-col items-center pt-10">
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
