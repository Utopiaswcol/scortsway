import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { swayApi, type SwaySession } from '../sway/client';
import { cityName } from '../sway/cityName';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import { passwordStrength, validatePassword } from '../sway/passwordRules';
import { MAX_SERVICE_TAGS } from '../sway/services';
import { RASCA_LABEL, RASCA_SERVICE_BLURB } from '../sway/rasca';
import { QuitSignupControl } from './QuitSignupControl';

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)';

const inputClass =
  'sway-field h-12 w-full rounded-[0.45rem] px-4 text-center font-sway text-[1.05rem] outline-none placeholder:text-[#f3ebe3]/35';

const TEST_HINT = 'Estas respuestas te ayudan a aparecer mejor en las búsquedas y a recibir más contactos. Puedes editarlas después.';

const CREATOR_TYPES = [
  { id: 'mujer', label: 'Mujer' },
  { id: 'hombre', label: 'Hombre' },
  { id: 'pareja', label: 'Pareja' },
  { id: 'trans', label: 'Trans' },
] as const;

const CREATOR_AGES = ['18-21', '22-25', '26-30', '31-35', '36+'] as const;

const CREATOR_SERVICES = [
  'Encuentro completo',
  'Encuentro suave',
  'Masajes',
  'Cenas y eventos',
  'Acompañamiento',
  'Videollamada',
  'Viajes',
  'Solo conversar',
] as const;

const PLACE_OPTIONS = [
  { id: 'domicilio', label: 'A domicilio' },
  { id: 'hotel_propio', label: 'Hotel o lugar propio' },
  { id: 'ambos', label: 'Ambos' },
] as const;

const SEEK_OPTIONS = [
  { id: 'chica', label: 'Mujeres' },
  { id: 'hombre', label: 'Hombres' },
  { id: 'pareja', label: 'Parejas' },
  { id: 'trans', label: 'Trans' },
  { id: 'todas', label: 'Todas' },
] as const;

const USER_AGES = [
  { id: '18-25', label: '18-25', min: 18, max: 25 },
  { id: '26-30', label: '26-30', min: 26, max: 30 },
  { id: '31-35', label: '31-35', min: 31, max: 35 },
  { id: '36+', label: '36+', min: 36, max: 70 },
  { id: 'todas', label: 'Cualquiera', min: 18, max: 70 },
] as const;

const COMPANY_OPTIONS = [
  { id: 'encuentro', label: 'Encuentro', hint: 'Prioriza perfiles con encuentros.' },
  { id: 'cenas', label: 'Cenas', hint: 'Prioriza cenas y eventos.' },
  { id: 'conversacion', label: 'Conversación', hint: 'Prioriza compañía para conversar.' },
  { id: 'contenido', label: 'Contenido', hint: 'Prioriza quien ofrece fotos o videos.' },
  { id: 'flexible', label: 'Flexible', hint: 'Muestra un poco de todo, según lo que buscas.' },
] as const;

const CONTENT_OPTIONS = [
  { id: 'si', label: 'Sí' },
  { id: 'no', label: 'No' },
  { id: 'luego', label: 'Más adelante' },
] as const;

function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim().toLowerCase());
}

function softVibrate() {
  try {
    navigator.vibrate?.(100);
  } catch {
    /* ignore */
  }
}

function placesFromChoice(choice: string): string[] {
  if (choice === 'domicilio') return ['domicilio'];
  if (choice === 'hotel_propio') return ['hotel', 'propio'];
  if (choice === 'ambos') return ['domicilio', 'hotel', 'propio'];
  return [];
}

function Shell({
  kicker,
  title,
  hint,
  onBack,
  onExit,
  children,
  footer,
}: {
  kicker: string;
  title: string;
  hint?: string;
  onBack?: () => void;
  onExit?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-6 pb-10 pt-8 text-[#f3ebe3]" style={{ background: quizBackdrop }}>
      {onExit && <QuitSignupControl onConfirm={onExit} />}
      <div className="flex items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-[0.55rem] border border-[#b0947a]/28 bg-[#161311]/70 px-3 py-1.5 text-xs text-[#f3ebe3]/78">
            <ChevronLeft className="h-3.5 w-3.5" />
            Volver
          </button>
        ) : <span />}
        <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[#C17A4A]/75">{kicker}</p>
      </div>
      <h1 className="mt-6 text-center font-sway text-[clamp(1.55rem,6.2vw,1.95rem)] font-medium leading-[1.2] text-[#f3ebe3]">{title}</h1>
      {hint && <p className="mt-2 text-center text-[0.82rem] leading-relaxed text-[#f3ebe3]/65">{hint}</p>}
      <div className="mt-6 flex-1">{children}</div>
      {footer}
    </div>
  );
}

function Chip({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        softVibrate();
        onClick();
      }}
      className={`sway-select flex min-h-[2.7rem] items-center justify-center px-3 py-2 text-center font-sway text-[0.95rem] ${on ? 'sway-select-on' : ''} ${disabled ? 'opacity-35' : ''}`}
    >
      {label}
    </button>
  );
}

function AccountFields({
  nick,
  setNick,
  confirmedNick,
  setConfirmedNick,
  email,
  setEmail,
  password,
  setPassword,
  passwordConfirm,
  setPasswordConfirm,
}: {
  nick: string;
  setNick: (value: string) => void;
  confirmedNick: string;
  setConfirmedNick: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  passwordConfirm: string;
  setPasswordConfirm: (value: string) => void;
}) {
  const [nickHint, setNickHint] = useState('');
  const [nickOk, setNickOk] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const emailTrim = email.trim().toLowerCase();
  const emailValid = looksLikeEmail(emailTrim);
  const nickReady = confirmedNick !== '' && fold(confirmedNick) === fold(nick.trim());
  const passwordCheck = validatePassword(password);
  const passwordsMatch = password === passwordConfirm && passwordConfirm.length > 0;
  const strength = passwordStrength(password);

  useEffect(() => {
    const trimmed = nick.trim();
    const local = validateNick(trimmed);
    if (!trimmed) {
      setNickHint('');
      setNickOk(false);
      return;
    }
    if (!local.ok) {
      setNickHint(local.message);
      setNickOk(false);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      swayApi.checkNick(trimmed).then((data) => {
        if (!live) return;
        setNickOk(Boolean(data.available));
        setNickHint(data.available ? (data.message || 'Disponible') : (data.message || 'Ya está en uso'));
      }).catch(() => {
        if (!live) return;
        setNickOk(false);
        setNickHint('No se pudo verificar');
      });
    }, 280);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [nick]);

  useEffect(() => {
    if (!emailValid) {
      setEmailTaken(false);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      swayApi.checkEmail(emailTrim).then((data) => {
        if (!live) return;
        setEmailTaken(!data.available && data.reason === 'taken');
      }).catch(() => {
        if (live) setEmailTaken(false);
      });
    }, 320);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [emailTrim, emailValid]);

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">NICK</p>
        <input value={nick} onChange={(event) => { setNick(event.target.value.replace(/\s/g, '')); setConfirmedNick(''); }} maxLength={18} autoComplete="nickname" spellCheck={false} className={inputClass} placeholder="Tu nick" />
        <p className="mt-1 text-center text-[0.7rem] text-[#d8c4a8]/55">Así te verán en búsquedas y mensajes. 3–18 caracteres, sin espacios.</p>
        <p className={`mt-1 min-h-[1.1rem] text-center text-sm ${nickOk ? 'text-[#9fbf9a]' : 'text-[#d8c4a8]/55'}`}>{nickHint || '·'}</p>
        <button type="button" disabled={!nickOk || nickReady} onClick={() => setConfirmedNick(nick.trim())} className="sway-select mx-auto mt-1 flex h-10 w-full max-w-[14rem] items-center justify-center font-sway text-[0.95rem] disabled:opacity-35">
          {nickReady ? 'Nick confirmado' : 'Confirmar Nick'}
        </button>
      </div>
      <div>
        <p className="mb-1.5 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">CORREO DE RECUPERACIÓN</p>
        <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className={inputClass} placeholder="tu@correo.com" />
        <p className="mt-1 text-center text-[0.7rem] leading-snug text-[#d8c4a8]/55">Lo usamos para recuperar tu cuenta si olvidas la clave. No se muestra en tu perfil.</p>
        {emailTrim && !emailValid && <p className="mt-1 text-center text-sm text-[#d4a090]">Revisa que el correo se vea completo</p>}
        {emailTaken && <p className="mt-1 text-center text-sm text-[#d4a090]">Este correo ya está en uso</p>}
      </div>
      <div>
        <p className="mb-1.5 text-center text-[0.78rem] tracking-[0.14em] text-[#d8c4a8]/75">CONTRASEÑA</p>
        <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className={inputClass} placeholder="Mínimo 8 caracteres" />
        <input type={showPassword ? 'text' : 'password'} value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} autoComplete="new-password" className={`${inputClass} mt-2`} placeholder="Repite la contraseña" />
        <button type="button" onClick={() => setShowPassword((value) => !value)} className="mt-2 w-full text-center text-[0.72rem] text-[#C17A4A]">{showPassword ? 'Ocultar clave' : 'Mostrar clave'}</button>
        <p className="mt-1 text-center text-[0.7rem] text-[#d8c4a8]/55">Al menos 8 caracteres, una mayúscula y un número. Fortaleza: {strength || '—'}.</p>
        {!passwordCheck.ok && password && <p className="mt-1 text-center text-sm text-[#d4a090]">{passwordCheck.message}</p>}
        {passwordConfirm && !passwordsMatch && <p className="mt-1 text-center text-sm text-[#d4a090]">Las claves deben coincidir</p>}
      </div>
    </div>
  );
}

function accountReady(nick: string, confirmedNick: string, email: string, password: string, passwordConfirm: string) {
  return confirmedNick !== '' && fold(confirmedNick) === fold(nick.trim()) && looksLikeEmail(email) && validatePassword(password).ok && password === passwordConfirm;
}

export function GhostSeekScreen({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (session: SwaySession) => void;
}) {
  const [picked, setPicked] = useState<(typeof SEEK_OPTIONS)[number]['id'] | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    if (!picked || busy) return;
    setBusy(true);
    setError('');
    try {
      const wantTypes = picked === 'todas' ? ['chica', 'hombre', 'pareja', 'trans'] : [picked];
      onDone(await swayApi.guest({ wantTypes }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos abrir la visita.');
      setBusy(false);
    }
  };
  return (
    <Shell kicker="SIN CUENTA" title="¿Qué estás buscando?" hint="Así Explorar abre ya con tu filtro. Puedes cambiarlo después." onBack={onBack}
      footer={(
        <button type="button" disabled={!picked || busy} onClick={() => void submit()} className="sway-btn sway-btn-primary mt-6 h-12 w-full text-[0.95rem] disabled:opacity-40">
          {busy ? 'Abriendo…' : 'Ver Explorar'}
        </button>
      )}
    >
      <div className="grid grid-cols-2 gap-2">
        {SEEK_OPTIONS.map((item) => (
          <Chip key={item.id} on={picked === item.id} label={item.label} onClick={() => setPicked(item.id)} />
        ))}
      </div>
      {error && <p className="mt-3 text-center text-sm text-[#d4a090]">{error}</p>}
    </Shell>
  );
}

export function RegisteredOnboarding({
  onExit,
  onDone,
}: {
  onExit: () => void;
  onDone: (session: SwaySession) => void;
}) {
  const [step, setStep] = useState(0);
  const [nick, setNick] = useState('');
  const [confirmedNick, setConfirmedNick] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [seek, setSeek] = useState<(typeof SEEK_OPTIONS)[number]['id'] | ''>('');
  const [age, setAge] = useState<(typeof USER_AGES)[number]['id'] | ''>('');
  const [company, setCompany] = useState<(typeof COMPANY_OPTIONS)[number]['id'] | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const readyAccount = accountReady(nick, confirmedNick, email, password, passwordConfirm);

  const submit = async () => {
    if (!seek || !age || !company || busy) return;
    setBusy(true);
    setError('');
    try {
      const band = USER_AGES.find((item) => item.id === age)!;
      const wantTypes = seek === 'todas' ? ['chica', 'hombre', 'pareja', 'trans'] : [seek];
      onDone(await swayApi.signup({
        email: email.trim().toLowerCase(),
        password,
        nick: confirmedNick,
        profileKind: 'cliente',
        onboarding: true,
        wantTypes,
        seekAgeMin: band.min,
        seekAgeMax: band.max,
        companyPref: company,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
      setBusy(false);
    }
  };

  if (step === 0) {
    return (
      <Shell kicker="CUENTA" title="Crea tu acceso" hint="El nick y el correo de recuperación te permiten volver a entrar y cuidar tu cuenta." onExit={onExit}
        footer={<button type="button" disabled={!readyAccount} onClick={() => setStep(1)} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">Continuar</button>}
      >
        <AccountFields nick={nick} setNick={setNick} confirmedNick={confirmedNick} setConfirmedNick={setConfirmedNick} email={email} setEmail={setEmail} password={password} setPassword={setPassword} passwordConfirm={passwordConfirm} setPasswordConfirm={setPasswordConfirm} />
      </Shell>
    );
  }
  if (step === 1) {
    return (
      <Shell kicker="PREFERENCIAS" title="¿Qué quiero ver?" hint="Elige qué perfiles quieres en tu Inicio. Puedes marcar varios y cambiarlo cuando quieras en Ajustes." onBack={() => setStep(0)} onExit={onExit}
        footer={<button type="button" disabled={!seek} onClick={() => setStep(2)} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">Continuar</button>}
      >
        <div className="grid grid-cols-2 gap-2">
          {SEEK_OPTIONS.map((item) => <Chip key={item.id} on={seek === item.id} label={item.label} onClick={() => setSeek(item.id)} />)}
        </div>
      </Shell>
    );
  }
  if (step === 2) {
    return (
      <Shell kicker="PREFERENCIAS" title="¿Qué rango de edad prefieres?" hint="Así priorizamos resultados cercanos a lo que buscas. Puedes cambiarlo después." onBack={() => setStep(1)} onExit={onExit}
        footer={<button type="button" disabled={!age} onClick={() => setStep(3)} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">Continuar</button>}
      >
        <div className="grid grid-cols-2 gap-2">
          {USER_AGES.map((item) => <Chip key={item.id} on={age === item.id} label={item.label} onClick={() => setAge(item.id)} />)}
        </div>
      </Shell>
    );
  }
  return (
    <Shell kicker="PREFERENCIAS" title="¿Qué tipo de compañía te interesa?" hint="Con esto ordenamos Explorar y tu Inicio para que veas primero lo más afín." onBack={() => setStep(2)} onExit={onExit}
      footer={<button type="button" disabled={!company || busy} onClick={() => void submit()} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">{busy ? 'Creando…' : 'Entrar'}</button>}
    >
      <div className="space-y-2">
        {COMPANY_OPTIONS.map((item) => (
          <button key={item.id} type="button" onClick={() => { softVibrate(); setCompany(item.id); }} className={`flex w-full flex-col items-start rounded-[0.7rem] border px-4 py-3 text-left ${company === item.id ? 'border-[#C17A4A] bg-[#C17A4A]/12' : 'border-[#b0947a]/22 bg-[#16120f]/70'}`}>
            <span className="font-sway text-[1.02rem] text-[#f3ebe3]">{item.label}</span>
            <span className="mt-0.5 text-[0.74rem] text-[#f3ebe3]/55">{item.hint}</span>
          </button>
        ))}
      </div>
      {error && <p className="mt-3 text-center text-sm text-[#d4a090]">{error}</p>}
    </Shell>
  );
}

export function CreatorOnboarding({
  onExit,
  onDone,
}: {
  onExit: () => void;
  onDone: (session: SwaySession, extras: { rascaInterest: boolean }) => void;
}) {
  const [step, setStep] = useState(0);
  const [nick, setNick] = useState('');
  const [confirmedNick, setConfirmedNick] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [who, setWho] = useState<(typeof CREATOR_TYPES)[number]['id'] | ''>('');
  const [ageBand, setAgeBand] = useState<(typeof CREATOR_AGES)[number] | ''>('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(null);
  const [services, setServices] = useState<string[]>([]);
  const [placeChoice, setPlaceChoice] = useState<(typeof PLACE_OPTIONS)[number]['id'] | ''>('');
  const [novia, setNovia] = useState(false);
  const [rasca, setRasca] = useState(false);
  const [soloTalk, setSoloTalk] = useState(false);
  const [contentOffer, setContentOffer] = useState<(typeof CONTENT_OPTIONS)[number]['id'] | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const suggestions = useMemo(() => (place ? [] : searchColombiaPlaces(placeQuery, 8)), [placeQuery, place]);
  const readyAccount = accountReady(nick, confirmedNick, email, password, passwordConfirm);
  const soloOn = soloTalk || services.includes('Solo conversar');

  const toggleService = (service: string) => {
    if (soloOn && service !== 'Solo conversar') return;
    if (service === 'Solo conversar') {
      const next = !soloOn;
      setSoloTalk(next);
      setServices(next ? [] : services.filter((item) => item !== 'Solo conversar'));
      if (next) setNovia(false);
      return;
    }
    setServices((list) => {
      if (list.includes(service)) return list.filter((item) => item !== service);
      if (list.length >= MAX_SERVICE_TAGS) return list;
      return [...list, service];
    });
  };

  const submit = async () => {
    if (!who || !ageBand || !place || !placeChoice || !contentOffer || busy) return;
    if (!soloOn && services.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const profileType = who === 'hombre' ? 'hombre' : who === 'pareja' ? 'pareja' : 'mujer';
      const session = await swayApi.signup({
        email: email.trim().toLowerCase(),
        password,
        nick: confirmedNick,
        profileKind: 'acompanante',
        profileType,
        modelType: who === 'trans' ? 'trans' : who === 'hombre' ? 'hombre' : who === 'pareja' ? 'pareja' : 'chica',
        coupleComposition: who === 'pareja' ? 'hombre_mujer' : '',
        ageBand,
        city: place.m,
        department: place.d,
        onboarding: true,
        services: soloOn ? [] : services.filter((item) => item !== 'Solo conversar'),
        soloConversar: soloOn,
        places: placesFromChoice(placeChoice),
        noviaPorUnDia: novia && !soloOn,
        noviaPrice: novia && !soloOn ? 50000 : 0,
        noviaDescription: novia && !soloOn ? 'Novia por un día: compañía cercana, conversación y un plan acordado.' : '',
        rascaInterest: rasca && !soloOn,
        contentOffer,
      });
      if (rasca && !soloOn) {
        try { sessionStorage.setItem('sway_rasca_onboard', '1'); } catch { /* ignore */ }
      }
      onDone(session, { rascaInterest: rasca && !soloOn });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
      setBusy(false);
    }
  };

  if (step === 0) {
    return (
      <Shell kicker="CREADORA" title="Crea tu perfil" hint="El nick es cómo te encuentran. El correo de recuperación sirve para volver a tu cuenta." onExit={onExit}
        footer={<button type="button" disabled={!readyAccount} onClick={() => setStep(1)} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">Continuar</button>}
      >
        <AccountFields nick={nick} setNick={setNick} confirmedNick={confirmedNick} setConfirmedNick={setConfirmedNick} email={email} setEmail={setEmail} password={password} setPassword={setPassword} passwordConfirm={passwordConfirm} setPasswordConfirm={setPasswordConfirm} />
      </Shell>
    );
  }

  const testFooter = (enabled: boolean, next: () => void, last = false) => (
    <button type="button" disabled={!enabled || busy} onClick={next} className="sway-btn sway-btn-primary mt-6 h-12 w-full disabled:opacity-40">
      {last ? (busy ? 'Creando…' : 'Ir a mi perfil') : 'Continuar'}
    </button>
  );

  if (step === 1) {
    return (
      <Shell kicker="TU PERFIL" title="¿Qué eres?" hint={TEST_HINT} onBack={() => setStep(0)} onExit={onExit} footer={testFooter(Boolean(who), () => setStep(2))}>
        <div className="grid grid-cols-2 gap-2">{CREATOR_TYPES.map((item) => <Chip key={item.id} on={who === item.id} label={item.label} onClick={() => setWho(item.id)} />)}</div>
      </Shell>
    );
  }
  if (step === 2) {
    return (
      <Shell kicker="TU PERFIL" title="Rango de edad" hint={TEST_HINT} onBack={() => setStep(1)} onExit={onExit} footer={testFooter(Boolean(ageBand), () => setStep(3))}>
        <div className="grid grid-cols-2 gap-2">{CREATOR_AGES.map((item) => <Chip key={item} on={ageBand === item} label={item} onClick={() => setAgeBand(item)} />)}</div>
      </Shell>
    );
  }
  if (step === 3) {
    return (
      <Shell kicker="TU PERFIL" title="Ciudad principal" hint={`${TEST_HINT} La ciudad ayuda a que te encuentren cerca.`} onBack={() => setStep(2)} onExit={onExit} footer={testFooter(Boolean(place), () => setStep(4))}>
        <input value={place ? formatPlace(place) : placeQuery} onChange={(event) => { setPlace(null); setPlaceQuery(event.target.value); }} className={inputClass} placeholder="Busca tu ciudad" />
        <div className="mt-2 space-y-1">
          {suggestions.map((item) => (
            <button key={`${item.m}-${item.d}`} type="button" onClick={() => { setPlace(item); setPlaceQuery(cityName(item.m)); }} className="flex w-full rounded-[0.55rem] border border-[#b0947a]/18 px-3 py-2 text-left text-sm text-[#f3ebe3]/85">
              {formatPlace(item)}
            </button>
          ))}
        </div>
      </Shell>
    );
  }
  if (step === 4) {
    return (
      <Shell kicker="TU PERFIL" title="Servicios principales" hint={`${TEST_HINT} Máximo ${MAX_SERVICE_TAGS}.`} onBack={() => setStep(3)} onExit={onExit} footer={testFooter(soloOn || services.length > 0, () => setStep(5))}>
        {soloOn && <p className="mb-3 text-center text-[0.78rem] text-[#e0b08a]">Solo conversar está activo: los demás servicios quedan en pausa.</p>}
        <div className="grid grid-cols-2 gap-2">
          {CREATOR_SERVICES.map((item) => (
            <Chip key={item} on={item === 'Solo conversar' ? soloOn : services.includes(item)} disabled={soloOn && item !== 'Solo conversar'} label={item} onClick={() => toggleService(item)} />
          ))}
        </div>
      </Shell>
    );
  }
  if (step === 5) {
    return (
      <Shell kicker="TU PERFIL" title="Lugar de servicio" hint={TEST_HINT} onBack={() => setStep(4)} onExit={onExit} footer={testFooter(Boolean(placeChoice), () => setStep(6))}>
        <div className="space-y-2">{PLACE_OPTIONS.map((item) => <Chip key={item.id} on={placeChoice === item.id} label={item.label} onClick={() => setPlaceChoice(item.id)} />)}</div>
      </Shell>
    );
  }
  if (step === 6) {
    return (
      <Shell kicker="TU PERFIL" title="Opciones especiales" hint={TEST_HINT} onBack={() => setStep(5)} onExit={onExit} footer={testFooter(true, () => setStep(7))}>
        <div className="space-y-2">
          <button type="button" disabled={soloOn} onClick={() => setNovia((value) => !value)} className={`w-full rounded-[0.7rem] border px-4 py-3 text-left ${novia ? 'border-[#C17A4A] bg-[#C17A4A]/12' : 'border-[#b0947a]/22'} ${soloOn ? 'opacity-35' : ''}`}>
            <span className="flex items-center gap-2 font-sway text-[1.02rem]">{novia && <Check className="h-4 w-4 text-[#C17A4A]" />} Novia por un día</span>
            <span className="mt-1 block text-[0.74rem] text-[#f3ebe3]/55">Compañía cercana para un plan, una cita o un día juntos. Puedes completar precio y detalle después.</span>
          </button>
          <button type="button" disabled={soloOn} onClick={() => setRasca((value) => !value)} className={`w-full rounded-[0.7rem] border px-4 py-3 text-left ${rasca ? 'border-[#C17A4A] bg-[#C17A4A]/12' : 'border-[#b0947a]/22'} ${soloOn ? 'opacity-35' : ''}`}>
            <span className="flex items-center gap-2 font-sway text-[1.02rem]">{rasca && <Check className="h-4 w-4 text-[#C17A4A]" />} {RASCA_LABEL}</span>
            <span className="mt-1 block text-[0.74rem] text-[#f3ebe3]/55">{RASCA_SERVICE_BLURB} Si la activas, te llevamos a la solicitud con guía de seguridad. No se aprueba sola.</span>
          </button>
          <button type="button" onClick={() => { const next = !soloTalk; setSoloTalk(next); if (next) { setServices([]); setNovia(false); setRasca(false); } }} className={`w-full rounded-[0.7rem] border px-4 py-3 text-left ${soloOn ? 'border-[#C17A4A] bg-[#C17A4A]/12' : 'border-[#b0947a]/22'}`}>
            <span className="flex items-center gap-2 font-sway text-[1.02rem]">{soloOn && <Check className="h-4 w-4 text-[#C17A4A]" />} Solo conversar</span>
            <span className="mt-1 block text-[0.74rem] text-[#f3ebe3]/55">Si la activas, se bloquean y desactivan los demás servicios. Tu perfil queda en modo conversación.</span>
          </button>
        </div>
      </Shell>
    );
  }
  return (
    <Shell kicker="TU PERFIL" title="¿Ofreces contenido (fotos/videos)?" hint={TEST_HINT} onBack={() => setStep(6)} onExit={onExit} footer={testFooter(Boolean(contentOffer), () => void submit(), true)}>
      <div className="grid grid-cols-3 gap-2">{CONTENT_OPTIONS.map((item) => <Chip key={item.id} on={contentOffer === item.id} label={item.label} onClick={() => setContentOffer(item.id)} />)}</div>
      {rasca && !soloOn && <p className="mt-4 text-center text-[0.78rem] leading-relaxed text-[#e0b08a]">Al terminar abriremos la solicitud de Ráscame la espalda: fotos, guía de seguridad y prueba de conocimiento.</p>}
      {error && <p className="mt-3 text-center text-sm text-[#d4a090]">{error}</p>}
    </Shell>
  );
}
