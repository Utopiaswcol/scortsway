import React, { useEffect, useMemo, useState } from 'react';
import { swayApi, type SwaySession } from '../sway/client';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import type { ProfilePick } from '../sway/questions';

const AGE_BANDS = [
  { id: '18-24', label: '18–24' },
  { id: '25-34', label: '25–34' },
  { id: '35-44', label: '35–44' },
  { id: '45-54', label: '45–54' },
  { id: '55+', label: '55+' },
] as const;

type AgeBandId = (typeof AGE_BANDS)[number]['id'];

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 6% -8%, rgba(200,133,78,0.48) 0%, rgba(122,42,40,0.24) 28%, transparent 58%), linear-gradient(180deg, #5a1a1c 0%, #3a0d12 28%, #23090a 62%, #140406 100%)';

function softVibrate() {
  try {
    navigator.vibrate?.(100);
  } catch {
    /* ignore */
  }
}

function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function NickBlock({
  label,
  value,
  confirmed,
  onChange,
  onConfirm,
  exclude,
}: {
  label: string;
  value: string;
  confirmed: string;
  onChange: (value: string) => void;
  onConfirm: (value: string) => void;
  exclude?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'free' | 'blocked'>('idle');
  const [hint, setHint] = useState('');
  const trimmed = value.trim();
  const isConfirmed = confirmed !== '' && fold(confirmed) === fold(trimmed);
  const local = validateNick(trimmed);

  useEffect(() => {
    if (isConfirmed) {
      setStatus('free');
      setHint('Disponible');
      return;
    }
    if (!trimmed) {
      setStatus('idle');
      setHint('');
      return;
    }
    if (!local.ok) {
      setStatus('blocked');
      setHint(local.message);
      return;
    }
    if (exclude && fold(trimmed) === fold(exclude)) {
      setStatus('blocked');
      setHint('Ya está en uso');
      return;
    }
    let live = true;
    setStatus('checking');
    setHint('…');
    const timer = window.setTimeout(() => {
      swayApi.checkNick(trimmed).then((data) => {
        if (!live) return;
        if (data.available) {
          setStatus('free');
          setHint(data.message || 'Disponible');
        } else {
          setStatus('blocked');
          setHint(data.message || 'Ya está en uso');
        }
      }).catch(() => {
        if (!live) return;
        setStatus('blocked');
        setHint('No se pudo verificar');
      });
    }, 320);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [trimmed, isConfirmed, exclude, local.ok, local.message]);

  return (
    <div className="w-full">
      <p className="mb-2 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">{label}</p>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\s/g, ''))}
        maxLength={18}
        autoComplete="nickname"
        spellCheck={false}
        className="h-12 w-full rounded-[0.45rem] border border-[#cbb7a4]/45 bg-black/30 px-4 text-center font-sway text-[1.05rem] text-[#f3e6d4] outline-none placeholder:text-[#f3e6d4]/35 focus:border-[#e8d5c0]/75"
        placeholder="Tu nick"
      />
      <p className="mt-1.5 text-center text-[0.7rem] tracking-[0.04em] text-[#d8c4a8]/55">
        3–18 · empieza con letra · sin espacios
      </p>
      <p className={`mt-1.5 min-h-[1.25rem] text-center text-sm ${
        status === 'free' ? 'text-[#9fbf9a]' : status === 'blocked' ? 'text-[#d4a090]' : 'text-[#d8c4a8]/50'
      }`}>
        {hint || '·'}
      </p>
      <button
        type="button"
        disabled={!local.ok || status !== 'free' || isConfirmed}
        onClick={() => {
          softVibrate();
          onConfirm(trimmed);
        }}
        className="mx-auto mt-1 flex h-11 w-full max-w-[14rem] items-center justify-center rounded-[0.45rem] border border-[#e8d5c0]/70 bg-black/45 font-sway text-[0.98rem] text-[#f3e6d4] transition-opacity disabled:opacity-35"
      >
        {isConfirmed ? 'Nick confirmado' : 'Confirmar Nick'}
      </button>
    </div>
  );
}

function AgePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: AgeBandId | '';
  onChange: (value: AgeBandId) => void;
}) {
  return (
    <div className="w-full">
      <p className="mb-3 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">{label}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        {AGE_BANDS.map((band) => {
          const on = value === band.id;
          return (
            <button
              key={band.id}
              type="button"
              onClick={() => {
                softVibrate();
                onChange(band.id);
              }}
              className={`min-h-[2.75rem] min-w-[4.8rem] rounded-[0.45rem] border px-3 py-2 font-sway text-[0.95rem] text-[#f3e6d4] transition-all ${
                on
                  ? 'border-[#f3e6d4]/95 bg-black/45 shadow-[0_0_0_1px_rgba(243,230,212,0.35)]'
                  : 'border-[#cbb7a4]/45 bg-black/30'
              }`}
            >
              {band.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SwayIdentity({
  profileType,
  answers,
  onDone,
}: {
  profileType: ProfilePick;
  answers: number[];
  onDone: (session: SwaySession) => void;
}) {
  const couple = profileType === 'pareja';
  const [nick, setNick] = useState('');
  const [confirmedNick, setConfirmedNick] = useState('');
  const [partnerNick, setPartnerNick] = useState('');
  const [confirmedPartner, setConfirmedPartner] = useState('');
  const [ageBand, setAgeBand] = useState<AgeBandId | ''>('');
  const [partnerAgeBand, setPartnerAgeBand] = useState<AgeBandId | ''>('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const suggestions = useMemo(() => (place ? [] : searchColombiaPlaces(placeQuery, 8)), [placeQuery, place]);

  const nickReady = confirmedNick !== '' && fold(confirmedNick) === fold(nick.trim());
  const partnerReady = !couple || (confirmedPartner !== '' && fold(confirmedPartner) === fold(partnerNick.trim()));
  const ageReady = Boolean(ageBand) && (!couple || Boolean(partnerAgeBand));
  const placeReady = Boolean(place);
  const accessReady = email.trim().includes('@') && password.length >= 8;
  const ready = nickReady && partnerReady && ageReady && placeReady && accessReady && answers.length >= 8;

  const ageLabel = (id: AgeBandId | '') => AGE_BANDS.find((item) => item.id === id)?.label || '';

  const submit = async () => {
    if (!ready || !place || !ageBand) return;
    softVibrate();
    setBusy(true);
    setError('');
    try {
      onDone(await swayApi.signup({
        email: email.trim().toLowerCase(),
        password,
        nick: confirmedNick,
        partnerNick: couple ? confirmedPartner : '',
        ageBand,
        partnerAgeBand: couple ? partnerAgeBand : '',
        city: place.m,
        department: place.d,
        profileType,
        answers,
      }));
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo entrar.');
    }
  };

  return (
    <div
      className="relative mx-auto h-dvh min-h-[100svh] w-full max-w-md overflow-y-auto px-7 pb-12 text-[#f3e6d4]"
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
          className="mx-auto max-w-[18rem] font-sway text-[clamp(1.7rem,6.8vw,2.05rem)] font-medium leading-[1.2] tracking-[0.01em]"
          style={{ textShadow: '0 0 18px rgba(243,230,212,0.18)' }}
        >
          ¿Cómo quieres que te conozcan?
        </h1>
        <p className="mt-3 text-[0.95rem] text-[#f3e6d4]/72">Esto es lo que verán los demás.</p>
        <p className="mt-2 text-[0.65rem] tracking-[0.2em] text-[#d8c4a8]/45">vr 106</p>
      </div>

      <div className="relative mt-12 space-y-12">
        <NickBlock
          label={couple ? 'TU NICK' : 'NICK'}
          value={nick}
          confirmed={confirmedNick}
          onChange={(value) => {
            setNick(value);
            if (confirmedNick && fold(value.trim()) !== fold(confirmedNick)) setConfirmedNick('');
          }}
          onConfirm={setConfirmedNick}
          exclude={confirmedPartner}
        />

        {couple && (
          <NickBlock
            label="NICK DE PAREJA"
            value={partnerNick}
            confirmed={confirmedPartner}
            onChange={(value) => {
              setPartnerNick(value);
              if (confirmedPartner && fold(value.trim()) !== fold(confirmedPartner)) setConfirmedPartner('');
            }}
            onConfirm={setConfirmedPartner}
            exclude={confirmedNick}
          />
        )}

        <AgePicker
          label={couple ? 'TU RANGO DE EDAD' : 'RANGO DE EDAD'}
          value={ageBand}
          onChange={setAgeBand}
        />

        {couple && (
          <AgePicker
            label="RANGO DE EDAD DE PAREJA"
            value={partnerAgeBand}
            onChange={setPartnerAgeBand}
          />
        )}

        <div className="w-full">
          <p className="mb-2 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">¿DÓNDE ESTÁS?</p>
          {place ? (
            <button
              type="button"
              onClick={() => {
                setPlace(null);
                setPlaceQuery('');
              }}
              className="flex h-12 w-full items-center justify-center rounded-[0.45rem] border border-[#f3e6d4]/95 bg-black/45 px-4 text-center font-sway text-[1rem] text-[#f3e6d4]"
            >
              {formatPlace(place)}
            </button>
          ) : (
            <>
              <input
                value={placeQuery}
                onChange={(event) => setPlaceQuery(event.target.value)}
                className="h-12 w-full rounded-[0.45rem] border border-[#cbb7a4]/45 bg-black/30 px-4 text-center font-sway text-[1.05rem] text-[#f3e6d4] outline-none placeholder:text-[#f3e6d4]/35 focus:border-[#e8d5c0]/75"
                placeholder="Ciudad o municipio"
                autoComplete="off"
              />
              {suggestions.length > 0 && (
                <div className="mt-2 overflow-hidden rounded-[0.45rem] border border-[#cbb7a4]/35 bg-black/55">
                  {suggestions.map((item) => (
                    <button
                      key={`${item.m}-${item.d}-${item.hint || ''}`}
                      type="button"
                      onClick={() => {
                        softVibrate();
                        setPlace({ m: item.m, d: item.d });
                        setPlaceQuery('');
                      }}
                      className="block w-full border-b border-[#cbb7a4]/15 px-4 py-3 text-left last:border-b-0"
                    >
                      <span className="block font-sway text-[0.98rem] text-[#f3e6d4]">{formatPlace(item)}</span>
                      {item.hint && (
                        <span className="mt-0.5 block text-xs text-[#d8c4a8]/65">Incluye {item.hint}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {(nickReady && partnerReady && ageReady && placeReady) && (
          <div className="space-y-5 border-t border-[#cbb7a4]/20 pt-10">
            <p className="text-center text-[0.78rem] tracking-[0.16em] text-[#d8c4a8]/75">CONFIRMACIÓN</p>
            <div className="space-y-2 text-center font-sway text-[1.05rem] leading-relaxed text-[#f3e6d4]/92">
              <p>{couple ? `${confirmedNick} & ${confirmedPartner}` : confirmedNick}</p>
              <p className="text-[0.95rem] text-[#f3e6d4]/75">
                {couple
                  ? `${ageLabel(ageBand)} · ${ageLabel(partnerAgeBand)}`
                  : ageLabel(ageBand)}
              </p>
              <p className="text-[0.95rem] text-[#f3e6d4]/75">{place ? formatPlace(place) : ''}</p>
            </div>
            <div className="space-y-3 pt-2">
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                autoComplete="email"
                placeholder="Correo para volver a entrar"
                className="h-12 w-full rounded-[0.45rem] border border-[#cbb7a4]/45 bg-black/30 px-4 text-center text-[0.95rem] text-[#f3e6d4] outline-none placeholder:text-[#f3e6d4]/35 focus:border-[#e8d5c0]/75"
              />
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                autoComplete="new-password"
                placeholder="Clave (8 caracteres)"
                className="h-12 w-full rounded-[0.45rem] border border-[#cbb7a4]/45 bg-black/30 px-4 text-center text-[0.95rem] text-[#f3e6d4] outline-none placeholder:text-[#f3e6d4]/35 focus:border-[#e8d5c0]/75"
              />
            </div>
            {error && <p className="text-center text-sm text-[#d4a090]">{error}</p>}
            <button
              type="button"
              disabled={!ready || busy}
              onClick={submit}
              className="mx-auto flex min-h-[3.25rem] w-full max-w-[18rem] items-center justify-center rounded-[0.45rem] border border-[#c4786a]/80 bg-[#6b2a2e]/90 font-sway text-[1.12rem] text-[#f3e6d4] shadow-[0_0_24px_rgba(140,60,55,0.35)] transition-opacity disabled:opacity-35"
            >
              Entrar a Sway
            </button>
          </div>
        )}
      </div>
      <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
