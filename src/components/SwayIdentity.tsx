import React, { useEffect, useMemo, useState } from 'react';
import { swayApi, type SwaySession } from '../sway/client';
import { cityName } from '../sway/cityName';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import { passwordStrength, validatePassword } from '../sway/passwordRules';
import type { ProfilePick } from '../sway/questions';
import { MAX_SERVICE_TAGS, attributeGender, mainServicesReady, noviaOfferReady, type ModelAttributes, type ServicePlace } from '../sway/services';
import { ModelAttributesFields, ModelListingFields, ModelServicesPicker, NoviaPorUnDiaFields, ServicePlacesPicker, SoloConversarToggle, listingPayload, type ModelListingValue } from './ModelListingFields';
import { QuitSignupControl } from './QuitSignupControl';
import { LanguageToggle } from './LanguageToggle';

const AGE_BANDS = [
  { id: '18-24', label: '18–24' },
  { id: '25-29', label: '25–29' },
  { id: '30-34', label: '30–34' },
  { id: '35-39', label: '35–39' },
  { id: '40-44', label: '40–44' },
  { id: '45-49', label: '45–49' },
  { id: '50+', label: '50+' },
] as const;

type AgeBandId = (typeof AGE_BANDS)[number]['id'];

const COUPLE_COMPOSITIONS = [
  { id: 'hombre_mujer', label: 'Hombre y Mujer' },
  { id: 'dos_mujeres', label: 'Dos mujeres' },
  { id: 'dos_hombres', label: 'Dos hombres' },
] as const;

type CoupleCompositionId = (typeof COUPLE_COMPOSITIONS)[number]['id'];

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)';

const softHintClass = 'mt-2 text-center text-[0.95rem] leading-snug tracking-[0.01em] text-[#e2c4b0]/82';

const inputClass =
  'sway-field min-h-[3.25rem] w-full rounded-[0.55rem] px-4 py-3.5 text-center font-sway text-[1.15rem] outline-none placeholder:text-[#f3ebe3]/72';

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
  if (!show || !children) return <p className="mt-1.5 min-h-[1.05rem]" />;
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
      <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">{label}</p>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\s/g, ''))}
        maxLength={18}
        autoComplete="nickname"
        spellCheck={false}
        className={inputClass}
        placeholder="Tu nick"
      />
      <p className="mt-1.5 text-center text-[0.9rem] tracking-[0.02em] text-[#d8c4a8]/65">
        3–18 · empieza con letra · sin espacios
      </p>
      <p className={`mt-1.5 min-h-[1.35rem] text-center text-[0.95rem] ${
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
        className="sway-select mx-auto mt-1 flex min-h-[3rem] w-full max-w-[15rem] items-center justify-center px-4 py-2.5 font-sway text-[1.08rem] font-medium transition-opacity disabled:opacity-35"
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
      <p className="mb-2.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">{label}</p>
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
              className={`sway-select min-h-[3rem] min-w-[5rem] px-3.5 py-2.5 font-sway text-[1.08rem] ${
                on ? 'sway-select-on' : ''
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

export function SwayIdentity({
  profileType,
  answers,
  profileKind = 'acompanante',
  onDone,
  onExit,
}: {
  profileType: ProfilePick;
  answers: number[];
  profileKind?: 'acompanante' | 'cliente';
  onDone: (session: SwaySession) => void;
  onExit?: () => void;
}) {
  const client = profileKind === 'cliente';
  const couple = !client && profileType === 'pareja';
  const [nick, setNick] = useState('');
  const [confirmedNick, setConfirmedNick] = useState('');
  const [email, setEmail] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [emailChecking, setEmailChecking] = useState(false);
  const [showPartnerEmail, setShowPartnerEmail] = useState(false);
  const [partnerEmail, setPartnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ageBand, setAgeBand] = useState<AgeBandId | ''>('');
  const [partnerAgeBand, setPartnerAgeBand] = useState<AgeBandId | ''>('');
  const [coupleComposition, setCoupleComposition] = useState<CoupleCompositionId | ''>('');
  const [services, setServices] = useState<string[]>([]);
  const [soloConversar, setSoloConversar] = useState(false);
  const [noviaOn, setNoviaOn] = useState(false);
  const [noviaPrice, setNoviaPrice] = useState('');
  const [noviaDescription, setNoviaDescription] = useState('');
  const [places, setPlaces] = useState<ServicePlace[]>([]);
  const [attributes, setAttributes] = useState<ModelAttributes>({});
  const [attributesOpen, setAttributesOpen] = useState(false);
  const [listing, setListing] = useState<ModelListingValue>(() => ({
    modelType: profileType === 'hombre' ? 'hombre' : profileType === 'pareja' ? 'pareja' : 'chica',
    rateMin: '',
    rateMax: '',
    rateOnRequest: true,
  }));
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitHint, setSubmitHint] = useState('');

  const suggestions = useMemo(() => (place ? [] : searchColombiaPlaces(placeQuery, 8)), [placeQuery, place]);

  const nickReady = confirmedNick !== '' && fold(confirmedNick) === fold(nick.trim());

  const emailTrim = email.trim().toLowerCase();
  const emailValid = looksLikeEmail(emailTrim);
  const partnerEmailTrim = partnerEmail.trim().toLowerCase();
  const partnerEmailOk = !couple || !showPartnerEmail || !partnerEmailTrim || (
    looksLikeEmail(partnerEmailTrim) && partnerEmailTrim !== emailTrim
  );
  const emailReady = emailValid && !emailTaken && !emailChecking && partnerEmailOk;

  useEffect(() => {
    if (!emailValid) {
      setEmailTaken(false);
      setEmailChecking(false);
      return;
    }
    let live = true;
    setEmailChecking(true);
    const timer = window.setTimeout(() => {
      swayApi.checkEmail(emailTrim).then((data) => {
        if (!live) return;
        setEmailTaken(!data.available && data.reason === 'taken');
        setEmailChecking(false);
      }).catch(() => {
        if (!live) return;
        setEmailTaken(false);
        setEmailChecking(false);
      });
    }, 360);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [emailTrim, emailValid]);

  const passwordCheck = validatePassword(password);
  const passwordsMatch = password === passwordConfirm && passwordConfirm.length > 0;
  const passwordReady = passwordCheck.ok && passwordsMatch;
  const strength = passwordStrength(password);

  const ageReady = client || (Boolean(ageBand) && (!couple || Boolean(partnerAgeBand)));
  const compositionReady = !couple || Boolean(coupleComposition);
  const placeReady = client || Boolean(place);
  const servicesReady = client || mainServicesReady(services, soloConversar);
  const noviaReady = client || noviaOfferReady(noviaOn, noviaPrice, noviaDescription);
  const ready = nickReady && emailReady && passwordReady && compositionReady && ageReady && placeReady && servicesReady && noviaReady && (client || answers.length >= 8);

  const ageLabel = (id: AgeBandId | '') => AGE_BANDS.find((item) => item.id === id)?.label || '';
  const compositionLabel = (id: CoupleCompositionId | '') =>
    COUPLE_COMPOSITIONS.find((item) => item.id === id)?.label || '';

  const coupleAgeLabels: [string, string] =
    coupleComposition === 'hombre_mujer'
      ? ['Hombre · Rango de edad', 'Mujer · Rango de edad']
      : coupleComposition === 'dos_mujeres'
        ? ['Mujer 1 · Rango de edad', 'Mujer 2 · Rango de edad']
        : coupleComposition === 'dos_hombres'
          ? ['Hombre 1 · Rango de edad', 'Hombre 2 · Rango de edad']
          : ['Integrante 1 · Rango de edad', 'Integrante 2 · Rango de edad'];

  const soft = {
    nick: !nickReady ? 'Confirma tu Nick para continuar' : '',
    composition: couple && !coupleComposition ? 'Elige la composición de la pareja' : '',
    email: !emailTrim
      ? 'Escribe tu correo para continuar'
      : !emailValid
        ? 'Revisa que el correo se vea completo'
        : emailTaken
          ? 'Este correo ya está en uso'
          : '',
    partnerEmail: couple && showPartnerEmail && partnerEmailTrim && !looksLikeEmail(partnerEmailTrim)
      ? 'Revisa el correo de tu pareja'
      : couple && showPartnerEmail && partnerEmailTrim && partnerEmailTrim === emailTrim
        ? 'Usa un correo distinto para tu pareja'
        : '',
    password: !password || !passwordCheck.ok
      ? 'Tu clave debe tener al menos 8 caracteres, una mayúscula y un número'
      : !passwordsMatch
        ? 'Las claves deben coincidir'
        : '',
    age: !ageBand ? (couple ? `Elige ${coupleAgeLabels[0]}` : 'Elige tu rango de edad') : '',
    partnerAge: couple && !partnerAgeBand ? `Elige ${coupleAgeLabels[1]}` : '',
    place: !place ? 'Selecciona tu ciudad o municipio' : '',
    services: !client && !mainServicesReady(services, soloConversar) ? `Elige ${MAX_SERVICE_TAGS} servicios principales` : '',
    novia: !client && !noviaOfferReady(noviaOn, noviaPrice, noviaDescription) ? 'Para activar Novia por un día indica el precio y escribe qué incluye' : '',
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
    if (!ready || (!client && (!place || !ageBand))) {
      setAttempted(true);
      return;
    }
    softVibrate();
    setBusy(true);
    setSubmitHint('');
    try {
      onDone(await swayApi.signup(client ? {
        email: emailTrim,
        password,
        nick: confirmedNick,
        profileKind: 'cliente',
      } : {
        email: emailTrim,
        password,
        nick: confirmedNick,
        partnerNick: '',
        partnerEmail: couple && showPartnerEmail ? partnerEmailTrim : '',
        coupleComposition: couple ? coupleComposition : '',
        ageBand,
        partnerAgeBand: couple ? partnerAgeBand : '',
        city: place!.m,
        department: place!.d,
        profileType,
        profileKind: 'acompanante',
        services: soloConversar ? [] : services,
        soloConversar,
        noviaPorUnDia: noviaOn,
        noviaPrice: Number(noviaPrice) || 0,
        noviaDescription: noviaDescription.trim(),
        places,
        attributes,
        ...listingPayload(listing),
        answers,
      }));
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : 'No se pudo entrar.';
      if (message.includes('correo ya está') || message.includes('Este correo')) {
        setEmailTaken(true);
        setSubmitHint('Este correo ya está en uso');
      } else {
        setSubmitHint(message.includes('correo') || message.includes('nick') || message.includes('clave') || message.includes('contraseña')
          ? message
          : 'Algo se interpuso. Inténtalo de nuevo con calma.');
      }
    }
  };

  const strengthTone =
    strength === 'fuerte' ? 'text-[#9fbf9a]' : strength === 'media' ? 'text-[#d8c4a8]/85' : strength === 'débil' ? 'text-[#d4a090]' : 'text-[#d8c4a8]/45';

  return (
    <div
      className="relative mx-auto h-dvh min-h-[100svh] w-full max-w-md overflow-y-auto px-7 pb-14 text-[#f3ebe3]"
      style={{ background: quizBackdrop }}
    >
      {onExit && <QuitSignupControl onConfirm={onExit} />}
      <div className="relative z-20 flex items-center justify-between pt-5 pr-12">
        <LanguageToggle variant="compact" />
      </div>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative pt-10 text-center" style={{ animation: 'swayRise 420ms ease-out' }}>
        <h1
          className="mx-auto max-w-[20rem] font-sway text-[clamp(1.95rem,7.5vw,2.25rem)] font-medium leading-[1.18] tracking-[0.01em]"
          style={{ textShadow: '0 0 18px rgba(232,238,246,0.18)' }}
        >
          {client ? 'Crea tu acceso' : '¿Cómo quieres que te conozcan?'}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#f3ebe3]/76">
          {client
            ? 'Crea tu cuenta para chatear, comentar y guardar. El registro es rápido.'
            : 'Esto es lo que verán los demás.'}
        </p>
      </div>

      <div className="relative mt-6 space-y-6">
        <NickBlock
          label="NICK"
          value={nick}
          confirmed={confirmedNick}
          onChange={(value) => {
            setNick(value);
            if (confirmedNick && fold(value.trim()) !== fold(confirmedNick)) setConfirmedNick('');
          }}
          onConfirm={setConfirmedNick}
          invite={invite(soft.nick)}
        />

        {couple && (
          <div className="w-full">
            <p className="mb-2.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">COMPOSICIÓN DE LA PAREJA</p>
            <div className="grid grid-cols-3 gap-2">
              {COUPLE_COMPOSITIONS.map((item) => {
                const on = coupleComposition === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      softVibrate();
                      setCoupleComposition(item.id);
                    }}
                    className={`sway-select flex min-h-[3.25rem] items-center justify-center px-2.5 py-2.5 text-center font-sway text-[1rem] leading-tight ${
                      on ? 'sway-select-on' : ''
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <Guide show={Boolean(invite(soft.composition))}>{invite(soft.composition)}</Guide>
          </div>
        )}

        <div className="w-full space-y-2.5">
          <p className="mb-1.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">CORREO</p>
          <input
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailTaken(false);
            }}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Correo para recuperar tu cuenta"
            aria-label="Correo para recuperar tu cuenta"
            className={inputClass}
          />
          <Guide show={Boolean(invite(soft.email)) || (emailTaken && emailValid)}>
            {emailTaken && emailValid ? 'Este correo ya está en uso' : invite(soft.email)}
          </Guide>

          {couple && (
            <div className="pt-1">
              {!showPartnerEmail ? (
                <button
                  type="button"
                  onClick={() => {
                    softVibrate();
                    setShowPartnerEmail(true);
                  }}
                  className="mx-auto block py-1 text-center text-[0.95rem] tracking-[0.04em] text-[#d8c4a8]/78 underline-offset-4 transition-colors hover:text-[#f3ebe3] hover:underline"
                >
                  Añadir correo de pareja (opcional)
                </button>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-center text-[0.88rem] font-medium tracking-[0.12em] text-[#d8c4a8]/75">CORREO DE PAREJA</p>
                  <input
                    value={partnerEmail}
                    onChange={(event) => setPartnerEmail(event.target.value)}
                    type="email"
                    autoComplete="email"
                    placeholder="Correo para recuperar tu cuenta"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowPartnerEmail(false);
                      setPartnerEmail('');
                    }}
                    className="mx-auto block py-1 text-center text-[0.9rem] tracking-[0.03em] text-[#d8c4a8]/68"
                  >
                    Quitar correo de pareja
                  </button>
                  <Guide show={Boolean(invite(soft.partnerEmail))}>{invite(soft.partnerEmail)}</Guide>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="w-full space-y-2.5">
          <p className="mb-1.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">CLAVE</p>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Tu clave"
            className={inputClass}
          />
          <input
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Confirma tu clave"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setShowPassword((on) => !on)}
            className="mx-auto block py-1 text-center text-[0.95rem] tracking-[0.04em] text-[#d8c4a8]/75 transition-colors hover:text-[#e2c4b0]"
          >
            {showPassword ? 'Ocultar clave' : 'Ver clave'}
          </button>
          <p className={`min-h-[1.3rem] text-center text-[0.92rem] tracking-[0.04em] ${strengthTone}`}>
            {strength ? `Fuerza: ${strength}` : '8 caracteres · una mayúscula · un número'}
          </p>
          <Guide show={Boolean(invite(soft.password))}>{invite(soft.password)}</Guide>
        </div>

        {!client && (
          <div className="w-full">
            <p className="mb-2.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">OPCIONES PRINCIPALES</p>
            <div className="mb-3">
              <SoloConversarToggle on={soloConversar} onChange={setSoloConversar} centered />
            </div>
            <div className="mb-4">
              <NoviaPorUnDiaFields
                on={noviaOn}
                price={noviaPrice}
                description={noviaDescription}
                onToggle={setNoviaOn}
                onPrice={setNoviaPrice}
                onDescription={setNoviaDescription}
                centered
              />
              <Guide show={Boolean(invite(soft.novia))}>{invite(soft.novia)}</Guide>
            </div>
            <p className="mb-2.5 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">4 SERVICIOS PRINCIPALES</p>
            <ModelServicesPicker value={services} onChange={setServices} onTap={softVibrate} centered locked={soloConversar} />
            <p className="mt-1.5 text-center text-sm text-[#f3ebe3]/55">Los secundarios los agregas luego desde tu perfil.</p>
            <Guide show={Boolean(invite(soft.services))}>{invite(soft.services)}</Guide>
            <div className="mt-5">
              <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">LUGAR DE SERVICIO</p>
              <ServicePlacesPicker value={places} onChange={setPlaces} centered />
            </div>
            <div className="mt-5">
              <ModelListingFields value={listing} onChange={setListing} centered />
            </div>
            <div className="mt-5">
              <button
                type="button"
                aria-expanded={attributesOpen}
                onClick={() => setAttributesOpen((open) => !open)}
                className={`sway-chip mx-auto flex min-h-[2.75rem] items-center gap-1.5 px-4 text-[0.95rem] ${attributesOpen || Object.keys(attributes).length > 0 ? 'sway-chip-on' : ''}`}
              >
                Mis atributos · opcional{Object.keys(attributes).length > 0 ? ` · ${Object.keys(attributes).length}` : ''} {attributesOpen ? '▴' : '▾'}
              </button>
              {attributesOpen && (
                <div className="mt-3">
                  <ModelAttributesFields value={attributes} onChange={setAttributes} gender={attributeGender(listing.modelType)} centered />
                </div>
              )}
            </div>
          </div>
        )}

        {!client && (
        <>
        <AgePicker
          label={couple ? coupleAgeLabels[0] : 'RANGO DE EDAD'}
          value={ageBand}
          onChange={setAgeBand}
          invite={invite(soft.age)}
        />

        {couple && (
          <AgePicker
            label={coupleAgeLabels[1]}
            value={partnerAgeBand}
            onChange={setPartnerAgeBand}
            invite={invite(soft.partnerAge)}
          />
        )}

        <div className="w-full">
          <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">¿DÓNDE ESTÁS?</p>
          {place ? (
            <button
              type="button"
              onClick={() => {
                setPlace(null);
                setPlaceQuery('');
              }}
              className="sway-select sway-select-on flex min-h-[3.25rem] w-full items-center justify-center px-4 py-3.5 text-center font-sway text-[1.12rem]"
            >
              {cityName(place.m)}
            </button>
          ) : (
            <>
              <input
                value={placeQuery}
                onChange={(event) => setPlaceQuery(event.target.value)}
                className={inputClass}
                placeholder="Ciudad o municipio"
                autoComplete="off"
              />
              {suggestions.length > 0 && (
                <div className="mt-2 overflow-hidden rounded-[0.55rem] border border-[#b0947a]/35 bg-[#120608]/95">
                  {suggestions.map((item) => (
                    <button
                      key={`${item.m}-${item.d}-${item.hint || ''}`}
                      type="button"
                      onClick={() => {
                        softVibrate();
                        setPlace({ m: item.m, d: item.d });
                        setPlaceQuery('');
                      }}
                      className="block w-full border-b border-[#b0947a]/15 px-4 py-3.5 text-left last:border-b-0"
                    >
                      <span className="block font-sway text-[1.08rem] text-[#f3ebe3]">{formatPlace(item)}</span>
                      {item.hint && (
                        <span className="mt-0.5 block text-sm text-[#d8c4a8]/70">Incluye {item.hint}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          <Guide show={Boolean(invite(soft.place))}>{invite(soft.place)}</Guide>
        </div>
        </>
        )}

        <div className="space-y-3.5 border-t border-[#b0947a]/20 pt-5">
          <p className="text-center text-[0.92rem] font-medium tracking-[0.14em] text-[#d8c4a8]/82">CONFIRMACIÓN</p>
          <div className="space-y-1.5 text-center font-sway text-[1.12rem] leading-relaxed text-[#f3ebe3]/92">
            <p>{nickReady ? confirmedNick : '—'}</p>
            {client ? (
              <p className="text-base text-[#f3ebe3]/78">Usuario registrado</p>
            ) : couple ? (
              <>
                <p className="text-base text-[#f3ebe3]/80">
                  {coupleComposition ? `Pareja · ${compositionLabel(coupleComposition)}` : 'Composición: —'}
                </p>
                <p className="text-[0.98rem] text-[#f3ebe3]/76">
                  {coupleAgeLabels[0]}: {ageBand ? ageLabel(ageBand) : '—'}
                </p>
                <p className="text-[0.98rem] text-[#f3ebe3]/76">
                  {coupleAgeLabels[1]}: {partnerAgeBand ? ageLabel(partnerAgeBand) : '—'}
                </p>
              </>
            ) : (
              <p className="text-base text-[#f3ebe3]/78">
                {ageBand ? ageLabel(ageBand) : '—'}
              </p>
            )}
            {!client && <p className="text-base text-[#f3ebe3]/78">{place ? cityName(place.m) : '—'}</p>}
          </div>

          {submitHint && <p className={softHintClass}>{submitHint}</p>}

          <button
            type="button"
            disabled={busy}
            aria-disabled={!ready || busy}
            onClick={tryContinue}
            className={`sway-select mx-auto flex min-h-[3.5rem] w-full max-w-[19rem] items-center justify-center font-sway text-[1.25rem] font-medium tracking-[0.03em] transition-all duration-300 ${
              ready && !busy ? 'sway-select-on' : 'opacity-55'
            }`}
          >
            {busy ? 'Entrando…' : 'Entrar a Scortsway'}
          </button>
          {attempted && !ready && (
            <p className={softHintClass}>
              {soft.nick
                || soft.composition
                || soft.email
                || soft.partnerEmail
                || soft.password
                || soft.age
                || soft.partnerAge
                || soft.place
                || soft.services
                || 'Completa lo que falta arriba — con calma.'}
            </p>
          )}
        </div>
      </div>
      <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
