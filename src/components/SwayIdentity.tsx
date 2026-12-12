import React, { useEffect, useMemo, useState } from 'react';
import { swayApi, type SwaySession } from '../sway/client';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import { passwordStrength, validatePassword } from '../sway/passwordRules';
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

const softHintClass = 'mt-2 text-center text-[0.82rem] leading-snug tracking-[0.02em] text-[#e2c4b0]/78';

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

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim().toLowerCase());
}

function Guide({ show, children }: { show: boolean; children: string }) {
  if (!show || !children) return <p className="mt-2 min-h-[1.15rem]" />;
  return <p className={softHintClass}>{children}</p>;
}

function NickBlock({
  label,
  value,
  confirmed,
  onChange,
  onConfirm,
  exclude,
  invite,
}: {
  label: string;
  value: string;
  confirmed: string;
  onChange: (value: string) => void;
  onConfirm: (value: string) => void;
  exclude?: string;
  invite?: string;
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
      <Guide show={Boolean(invite)}>{invite || ''}</Guide>
    </div>
  );
}

function AgePicker({
  label,
  value,
  onChange,
  invite,
}: {
  label: string;
  value: AgeBandId | '';
  onChange: (value: AgeBandId) => void;
  invite?: string;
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
      <Guide show={Boolean(invite)}>{invite || ''}</Guide>
    </div>
  );
}

function fieldClass() {
  return 'h-12 w-full rounded-[0.45rem] border border-[#cbb7a4]/45 bg-black/30 px-4 text-center font-sway text-[1.05rem] text-[#f3e6d4] outline-none placeholder:text-[#f3e6d4]/35 focus:border-[#e8d5c0]/75';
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
  const [email, setEmail] = useState('');
  const [emailConfirm, setEmailConfirm] = useState('');
  const [showPartnerEmail, setShowPartnerEmail] = useState(false);
  const [partnerEmail, setPartnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [ageBand, setAgeBand] = useState<AgeBandId | ''>('');
  const [partnerAgeBand, setPartnerAgeBand] = useState<AgeBandId | ''>('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitHint, setSubmitHint] = useState('');

  const suggestions = useMemo(() => (place ? [] : searchColombiaPlaces(placeQuery, 8)), [placeQuery, place]);

  const nickReady = confirmedNick !== '' && fold(confirmedNick) === fold(nick.trim());
  const partnerReady = !couple || (confirmedPartner !== '' && fold(confirmedPartner) === fold(partnerNick.trim()));

  const emailTrim = email.trim().toLowerCase();
  const emailConfirmTrim = emailConfirm.trim().toLowerCase();
  const emailValid = looksLikeEmail(emailTrim);
  const emailsMatch = emailValid && emailTrim === emailConfirmTrim;
  const partnerEmailTrim = partnerEmail.trim().toLowerCase();
  const partnerEmailOk = !couple || !showPartnerEmail || !partnerEmailTrim || (
    looksLikeEmail(partnerEmailTrim) && partnerEmailTrim !== emailTrim
  );
  const emailReady = emailsMatch && partnerEmailOk;

  const passwordCheck = validatePassword(password);
  const passwordsMatch = password === passwordConfirm && passwordConfirm.length > 0;
  const passwordReady = passwordCheck.ok && passwordsMatch;
  const strength = passwordStrength(password);

  const ageReady = Boolean(ageBand) && (!couple || Boolean(partnerAgeBand));
  const placeReady = Boolean(place);
  const ready = nickReady && partnerReady && emailReady && passwordReady && ageReady && placeReady && answers.length >= 8;

  const ageLabel = (id: AgeBandId | '') => AGE_BANDS.find((item) => item.id === id)?.label || '';

  const soft = {
    nick: !nickReady ? 'Confirma tu Nick para que los demás te encuentren' : '',
    partnerNick: couple && !partnerReady ? 'Confirma el Nick de tu pareja para continuar' : '',
    email: !emailTrim
      ? 'Escribe tu correo para continuar'
      : !emailValid
        ? 'Revisa que el correo se vea completo'
        : !emailsMatch
          ? 'Los correos no coinciden'
          : '',
    partnerEmail: couple && showPartnerEmail && partnerEmailTrim && !looksLikeEmail(partnerEmailTrim)
      ? 'Revisa el correo de tu pareja'
      : couple && showPartnerEmail && partnerEmailTrim && partnerEmailTrim === emailTrim
        ? 'Usa un correo distinto para tu pareja'
        : '',
    password: !password
      ? 'Elige una clave para continuar'
      : !passwordCheck.ok
        ? passwordCheck.message
        : !passwordsMatch
          ? 'Las claves deben coincidir'
          : '',
    age: !ageBand ? 'Elige tu rango de edad para continuar' : '',
    partnerAge: couple && !partnerAgeBand ? 'Elige el rango de edad de tu pareja' : '',
    place: !place ? 'Cuéntanos dónde estás para continuar' : '',
  };

  const invite = (message: string) => (attempted && message ? message : '');

  const tryContinue = () => {
    if (ready && !busy) {
      void submit();
      return;
    }
    softVibrate();
    setAttempted(true);
  };

  const submit = async () => {
    if (!ready || !place || !ageBand) {
      setAttempted(true);
      return;
    }
    softVibrate();
    setBusy(true);
    setSubmitHint('');
    try {
      onDone(await swayApi.signup({
        email: emailTrim,
        password,
        nick: confirmedNick,
        partnerNick: couple ? confirmedPartner : '',
        partnerEmail: couple && showPartnerEmail ? partnerEmailTrim : '',
        ageBand,
        partnerAgeBand: couple ? partnerAgeBand : '',
        city: place.m,
        department: place.d,
        profileType,
        answers,
      }));
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : 'No se pudo entrar.';
      setSubmitHint(message.includes('correo') || message.includes('nick') || message.includes('clave') || message.includes('contraseña')
        ? message
        : 'Algo se interpuso. Inténtalo de nuevo con calma.');
    }
  };

  const strengthTone =
    strength === 'fuerte' ? 'text-[#9fbf9a]' : strength === 'media' ? 'text-[#d8c4a8]/85' : strength === 'débil' ? 'text-[#d4a090]' : 'text-[#d8c4a8]/45';

  return (
    <div
      className="relative mx-auto h-dvh min-h-[100svh] w-full max-w-md overflow-y-auto px-7 pb-14 text-[#f3e6d4]"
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
          invite={invite(soft.nick)}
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
            invite={invite(soft.partnerNick)}
          />
        )}

        <div className="w-full space-y-3">
          <p className="mb-2 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">CORREO</p>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="email"
            placeholder="Tu correo"
            className={fieldClass()}
          />
          <input
            value={emailConfirm}
            onChange={(event) => setEmailConfirm(event.target.value)}
            type="email"
            autoComplete="email"
            placeholder="Confirma tu correo"
            className={fieldClass()}
          />
          <Guide show={Boolean(invite(soft.email))}>{invite(soft.email)}</Guide>

          {couple && (
            <div className="pt-2">
              {!showPartnerEmail ? (
                <button
                  type="button"
                  onClick={() => {
                    softVibrate();
                    setShowPartnerEmail(true);
                  }}
                  className="mx-auto block text-center text-[0.82rem] tracking-[0.06em] text-[#d8c4a8]/70 underline-offset-4 transition-colors hover:text-[#f3e6d4] hover:underline"
                >
                  Añadir correo de pareja (opcional)
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-center text-[0.72rem] tracking-[0.12em] text-[#d8c4a8]/65">CORREO DE PAREJA</p>
                  <input
                    value={partnerEmail}
                    onChange={(event) => setPartnerEmail(event.target.value)}
                    type="email"
                    autoComplete="email"
                    placeholder="Correo de tu pareja"
                    className={fieldClass()}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowPartnerEmail(false);
                      setPartnerEmail('');
                    }}
                    className="mx-auto block text-center text-[0.75rem] tracking-[0.04em] text-[#d8c4a8]/55"
                  >
                    Quitar correo de pareja
                  </button>
                  <Guide show={Boolean(invite(soft.partnerEmail))}>{invite(soft.partnerEmail)}</Guide>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="w-full space-y-3">
          <p className="mb-2 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">CLAVE</p>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            autoComplete="new-password"
            placeholder="Tu clave"
            className={fieldClass()}
          />
          <input
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
            type="password"
            autoComplete="new-password"
            placeholder="Confirma tu clave"
            className={fieldClass()}
          />
          <p className={`min-h-[1.2rem] text-center text-[0.78rem] tracking-[0.08em] ${strengthTone}`}>
            {strength ? `Fuerza: ${strength}` : '8 caracteres · una mayúscula · un número'}
          </p>
          <Guide show={Boolean(invite(soft.password))}>{invite(soft.password)}</Guide>
        </div>

        <AgePicker
          label={couple ? 'TU RANGO DE EDAD' : 'RANGO DE EDAD'}
          value={ageBand}
          onChange={setAgeBand}
          invite={invite(soft.age)}
        />

        {couple && (
          <AgePicker
            label="RANGO DE EDAD DE PAREJA"
            value={partnerAgeBand}
            onChange={setPartnerAgeBand}
            invite={invite(soft.partnerAge)}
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
                className={fieldClass()}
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
          <Guide show={Boolean(invite(soft.place))}>{invite(soft.place)}</Guide>
        </div>

        <div className="space-y-5 border-t border-[#cbb7a4]/20 pt-10">
          <p className="text-center text-[0.78rem] tracking-[0.16em] text-[#d8c4a8]/75">CONFIRMACIÓN</p>
          <div className="space-y-2 text-center font-sway text-[1.05rem] leading-relaxed text-[#f3e6d4]/92">
            <p>
              {nickReady
                ? (couple && partnerReady ? `${confirmedNick} & ${confirmedPartner}` : confirmedNick)
                : '—'}
            </p>
            <p className="text-[0.95rem] text-[#f3e6d4]/75">
              {ageReady
                ? (couple
                  ? `${ageLabel(ageBand)} · ${ageLabel(partnerAgeBand)}`
                  : ageLabel(ageBand))
                : '—'}
            </p>
            <p className="text-[0.95rem] text-[#f3e6d4]/75">{place ? formatPlace(place) : '—'}</p>
          </div>

          {submitHint && <p className={softHintClass}>{submitHint}</p>}

          <button
            type="button"
            disabled={busy}
            onClick={tryContinue}
            className={`mx-auto flex min-h-[3.4rem] w-full max-w-[18rem] items-center justify-center rounded-[0.45rem] font-sway text-[1.15rem] tracking-[0.02em] transition-all ${
              ready && !busy
                ? 'border border-[#f0b0a0]/95 bg-[#8a2f36] text-[#fff4ea] shadow-[0_0_32px_rgba(160,45,55,0.55),0_0_0_1px_rgba(240,160,140,0.35)]'
                : 'border border-[#c4786a]/35 bg-[#4a1c22]/55 text-[#f3e6d4]/55'
            }`}
          >
            {busy ? 'Entrando…' : 'Entrar a Sway'}
          </button>
          {attempted && !ready && (
            <p className={softHintClass}>Completa lo que falta arriba — con calma.</p>
          )}
        </div>
      </div>
      <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
