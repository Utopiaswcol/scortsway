import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronLeft,
  Coins,
  Crown,
  Gift,
  HeartHandshake,
  Info,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { swayApi, type SwaySession } from '../sway/client';
import { cityName } from '../sway/cityName';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import { passwordStrength, validatePassword } from '../sway/passwordRules';
import {
  MAX_SERVICE_TAGS,
  SERVICE_AUDIENCES,
  SERVICE_AUDIENCE_LABELS,
  mainServicesReady,
  type ServiceAudience,
} from '../sway/services';
import { QuitSignupControl, SignupExitConfirmModal } from './QuitSignupControl';
import { LanguageToggle } from './LanguageToggle';

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)';

const inputClass =
  'sway-field min-h-[3.25rem] w-full rounded-[0.55rem] px-4 py-3.5 text-center font-sway text-[1.15rem] outline-none placeholder:text-[#f3ebe3]/70';

const TEST_HINT = 'Estas respuestas te ayudan a aparecer mejor en las búsquedas y a recibir más contactos. Puedes editarlas después.';

const CREATOR_TYPES = [
  { id: 'mujer', label: 'Soy mujer' },
  { id: 'hombre', label: 'Soy hombre' },
  { id: 'pareja', label: 'Soy pareja' },
  { id: 'trans', label: 'Soy trans' },
] as const;

const COUPLE_COMPOSITIONS = [
  { id: 'hombre_mujer', label: 'Hombre y Mujer' },
  { id: 'dos_mujeres', label: 'Dos mujeres' },
  { id: 'dos_hombres', label: 'Dos hombres' },
] as const;

type CoupleCompositionId = (typeof COUPLE_COMPOSITIONS)[number]['id'];

const CREATOR_AGES = ['18-21', '22-25', '26-30', '31-35', '36+'] as const;

const CREATOR_SERVICES = [
  'Encuentro completo',
  'Encuentro suave',
  'Masajes',
  'Cenas y eventos',
  'Despedida de solteros',
  'Acompañamiento',
  'Videollamada',
  'Viajes',
  'Solo conversar',
] as const;

const PAREJA_EXTRA_SERVICES = ['Parejas', 'Tríos'] as const;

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

function StepErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mt-4 flex items-start gap-2.5 rounded-[0.65rem] border border-[#e08b78]/50 bg-[#2b1714]/90 px-4 py-3 text-left text-[0.95rem] leading-snug text-[#f5c4b8]"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e89a88]" strokeWidth={2} aria-hidden />
      <span>{message}</span>
    </div>
  );
}

function useSignupBackGuard(onExit: () => void) {
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  useEffect(() => {
    const win = window as Window & { __swaySignupBackGuard?: (() => void) | null };
    try {
      window.history.pushState({ swaySignupGuard: 1 }, '');
    } catch {
      /* ignore */
    }
    const openModal = () => setExitConfirmOpen(true);
    win.__swaySignupBackGuard = openModal;
    return () => {
      if (win.__swaySignupBackGuard === openModal) {
        win.__swaySignupBackGuard = null;
      }
    };
  }, []);

  const requestExit = () => setExitConfirmOpen(true);
  const cancelExit = () => setExitConfirmOpen(false);
  const confirmExit = () => {
    const win = window as Window & { __swaySignupBackGuard?: (() => void) | null };
    win.__swaySignupBackGuard = null;
    setExitConfirmOpen(false);
    onExit();
  };

  return { exitConfirmOpen, requestExit, cancelExit, confirmExit };
}

function Shell({
  kicker,
  title,
  hint,
  onBack,
  onExit,
  onRequestExit,
  children,
  footer,
}: {
  kicker: string;
  title: string;
  hint?: string;
  onBack?: () => void;
  onExit?: () => void;
  onRequestExit?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-6 pb-10 pt-8 text-[#f3ebe3]" style={{ background: quizBackdrop }}>
      {onExit && <QuitSignupControl onConfirm={onExit} onRequestExit={onRequestExit} />}
      <div className="flex items-center justify-between gap-2 pr-12">
        {onBack ? (
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-[0.55rem] border border-[#b0947a]/28 bg-[#161311]/70 px-3.5 py-2 text-sm text-[#f3ebe3]/82">
            <ChevronLeft className="h-4 w-4" />
            Volver
          </button>
        ) : <span />}
        <div className="flex items-center gap-2">
          <p className="text-[0.82rem] font-medium uppercase tracking-[0.14em] text-[#C17A4A]/85">{kicker}</p>
          <LanguageToggle variant="compact" />
        </div>
      </div>
      <h1 className="mt-6 text-center font-sway text-[clamp(1.9rem,7.2vw,2.2rem)] font-medium leading-[1.18] text-[#f3ebe3]">{title}</h1>
      {hint && <p className="mt-2.5 text-center text-[0.95rem] leading-relaxed text-[#f3ebe3]/72">{hint}</p>}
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
      className={`sway-select flex min-h-[3.25rem] items-center justify-center px-3.5 py-3 text-center font-sway text-[1.08rem] ${on ? 'sway-select-on' : ''} ${disabled ? 'opacity-35' : ''}`}
    >
      {label}
    </button>
  );
}

export type NickAvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken' | 'error';
export type EmailAvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken' | 'error';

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
  onNickStatusChange,
  onEmailStatusChange,
  onEmailTakenChange,
  showValidation,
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
  onNickStatusChange?: (status: NickAvailabilityStatus) => void;
  onEmailStatusChange?: (status: EmailAvailabilityStatus) => void;
  onEmailTakenChange?: (taken: boolean) => void;
  showValidation?: boolean;
}) {
  const [nickHint, setNickHint] = useState('');
  const [nickStatus, setNickStatus] = useState<NickAvailabilityStatus>('idle');
  const [emailStatus, setEmailStatus] = useState<EmailAvailabilityStatus>('idle');
  const [showPassword, setShowPassword] = useState(false);
  const emailTrim = email.trim().toLowerCase();
  const emailValid = looksLikeEmail(emailTrim);
  const nickTrim = nick.trim();
  const nickLocal = validateNick(nickTrim);
  const nickOk = nickStatus === 'available';
  const nickReady = nickOk && confirmedNick !== '' && fold(confirmedNick) === fold(nickTrim);
  const emailTaken = emailStatus === 'taken';
  const passwordCheck = validatePassword(password);
  const passwordsMatch = password === passwordConfirm && passwordConfirm.length > 0;
  const strength = passwordStrength(password);

  useEffect(() => {
    const trimmed = nick.trim();
    const local = validateNick(trimmed);
    if (!trimmed) {
      setNickHint('');
      setNickStatus('idle');
      onNickStatusChange?.('idle');
      return;
    }
    if (!local.ok) {
      setNickHint(local.message);
      setNickStatus('idle');
      onNickStatusChange?.('idle');
      return;
    }
    let live = true;
    setNickStatus('checking');
    setNickHint('Verificando disponibilidad…');
    onNickStatusChange?.('checking');
    const timer = window.setTimeout(() => {
      swayApi.checkNick(trimmed).then((data) => {
        if (!live) return;
        if (data.available) {
          setNickStatus('available');
          setNickHint(data.message || 'Disponible');
          onNickStatusChange?.('available');
        } else {
          setNickStatus('taken');
          setNickHint(
            data.reason === 'taken' || !data.reason || data.reason === 'ok'
              ? 'El nick ya está en uso'
              : (data.message || 'El nick ya está en uso')
          );
          onNickStatusChange?.('taken');
        }
      }).catch(() => {
        if (!live) return;
        setNickStatus('error');
        setNickHint('No se pudo verificar si el nick está disponible');
        onNickStatusChange?.('error');
      });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [nick, onNickStatusChange]);

  useEffect(() => {
    if (!emailValid) {
      setEmailStatus('idle');
      onEmailStatusChange?.('idle');
      onEmailTakenChange?.(false);
      return;
    }
    let live = true;
    setEmailStatus('checking');
    onEmailStatusChange?.('checking');
    const timer = window.setTimeout(() => {
      swayApi.checkEmail(emailTrim).then((data) => {
        if (!live) return;
        const taken = !data.available && data.reason === 'taken';
        const nextStatus: EmailAvailabilityStatus = taken ? 'taken' : 'available';
        setEmailStatus(nextStatus);
        onEmailStatusChange?.(nextStatus);
        onEmailTakenChange?.(taken);
      }).catch(() => {
        if (live) {
          setEmailStatus('idle');
          onEmailStatusChange?.('idle');
          onEmailTakenChange?.(false);
        }
      });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [emailTrim, emailValid, onEmailStatusChange, onEmailTakenChange]);

  const nickFieldError = nickStatus === 'taken'
    ? 'El nick ya está en uso'
    : nickStatus === 'error'
      ? 'No se pudo verificar si el nick está disponible.'
      : nickTrim && !nickLocal.ok
        ? nickLocal.message
        : showValidation
          ? !nickTrim
            ? 'Escribe tu nick (3 a 18 caracteres, sin espacios).'
            : nickStatus === 'checking'
              ? 'Verificando disponibilidad del nick…'
              : !nickReady
                ? 'Toca «Confirmar Nick» para validarlo.'
                : ''
          : '';

  const emailFieldError = emailTaken
    ? 'Este correo ya está en uso.'
    : emailTrim && !emailValid
      ? 'Ingresa un correo electrónico válido'
      : showValidation && !emailTrim
        ? 'Ingresa un correo electrónico válido'
        : '';

  const passwordFieldError =
    password && !passwordCheck.ok
      ? passwordCheck.message
      : showValidation && !password
        ? 'Elige una clave para continuar'
        : '';

  const confirmFieldError =
    passwordConfirm && !passwordsMatch
      ? 'Las contraseñas no coinciden.'
      : showValidation && password && !passwordConfirm
        ? 'Repite la contraseña para confirmarla.'
        : '';

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">NICK</p>
        <input
          value={nick}
          onChange={(event) => {
            setNick(event.target.value.replace(/\s/g, ''));
            setConfirmedNick('');
          }}
          maxLength={18}
          autoComplete="nickname"
          spellCheck={false}
          aria-invalid={Boolean(nickFieldError)}
          className={`${inputClass} ${nickFieldError ? 'border-[#e08b78]/70' : ''}`}
          placeholder="Tu nick"
        />
        <p className="mt-1.5 text-center text-[0.9rem] leading-snug text-[#d8c4a8]/65">Así te verán en búsquedas y mensajes. 3–18 caracteres, sin espacios.</p>
        <p className={`mt-1.5 min-h-[1.35rem] text-center text-[0.95rem] ${nickFieldError ? 'text-[#f2a898]' : nickOk ? 'text-[#9fbf9a]' : 'text-[#d8c4a8]/55'}`}>
          {nickFieldError || nickHint || '·'}
        </p>
        <button type="button" disabled={!nickOk || nickReady || nickStatus === 'checking'} onClick={() => setConfirmedNick(nick.trim())} className="sway-select mx-auto mt-1 flex min-h-[3rem] w-full max-w-[15rem] items-center justify-center px-4 py-2.5 font-sway text-[1.08rem] font-medium disabled:opacity-35">
          {nickStatus === 'checking' ? 'Verificando…' : nickReady ? 'Nick confirmado' : 'Confirmar Nick'}
        </button>
      </div>
      <div>
        <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">CORREO DE RECUPERACIÓN</p>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          aria-invalid={Boolean(emailFieldError)}
          className={`${inputClass} ${emailFieldError ? 'border-[#e08b78]/70' : ''}`}
          placeholder="tu@correo.com"
        />
        <p className="mt-1.5 text-center text-[0.9rem] leading-snug text-[#d8c4a8]/65">Lo usamos para recuperar tu cuenta si olvidas la clave. No se muestra en tu perfil.</p>
        {emailStatus === 'checking' && !emailFieldError && (
          <p className="mt-1.5 text-center text-[0.92rem] text-[#d8c4a8]/65">Verificando disponibilidad del correo…</p>
        )}
        {emailFieldError && <p className="mt-1.5 text-center text-[0.95rem] text-[#f2a898]">{emailFieldError}</p>}
      </div>
      <div>
        <p className="mb-2 text-center text-[0.92rem] font-medium tracking-[0.12em] text-[#d8c4a8]/82">CONTRASEÑA</p>
        <input
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          aria-invalid={Boolean(passwordFieldError)}
          className={`${inputClass} ${passwordFieldError ? 'border-[#e08b78]/70' : ''}`}
          placeholder="Mínimo 8 caracteres"
        />
        <input
          type={showPassword ? 'text' : 'password'}
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          autoComplete="new-password"
          aria-invalid={Boolean(confirmFieldError)}
          className={`${inputClass} mt-2.5 ${confirmFieldError ? 'border-[#e08b78]/70' : ''}`}
          placeholder="Repite la contraseña"
        />
        <button type="button" onClick={() => setShowPassword((value) => !value)} className="mt-2.5 w-full py-1 text-center text-[0.92rem] font-medium text-[#C17A4A]">{showPassword ? 'Ocultar clave' : 'Mostrar clave'}</button>
        <p className="mt-1 text-center text-[0.9rem] leading-snug text-[#d8c4a8]/65">Al menos 8 caracteres, una mayúscula y un número. Fortaleza: {strength || '—'}.</p>
        {passwordFieldError && <p className="mt-1.5 text-center text-[0.95rem] text-[#f2a898]">{passwordFieldError}</p>}
        {confirmFieldError && <p className="mt-1.5 text-center text-[0.95rem] text-[#f2a898]">{confirmFieldError}</p>}
      </div>
    </div>
  );
}

function validateAccountStep(
  nick: string,
  confirmedNick: string,
  email: string,
  emailTaken: boolean,
  password: string,
  passwordConfirm: string,
): string {
  const nickTrim = nick.trim();
  if (!nickTrim) return 'Falta tu nick. Escribe un nick de 3 a 18 caracteres sin espacios.';
  const nickLocal = validateNick(nickTrim);
  if (!nickLocal.ok) return `Nick inválido: ${nickLocal.message}`;
  if (!confirmedNick || fold(confirmedNick) !== fold(nickTrim)) {
    return 'Confirma tu nick tocando el botón «Confirmar Nick» antes de continuar.';
  }
  const emailTrim = email.trim().toLowerCase();
  if (!emailTrim) return 'Falta tu correo de recuperación.';
  if (!looksLikeEmail(emailTrim)) return 'El formato del correo no es válido. Usa un correo completo como tu@correo.com.';
  if (emailTaken) return 'Este correo ya está en uso. Usa otro correo de recuperación.';
  if (!password) return 'Falta tu contraseña. Escribe al menos 8 caracteres con una mayúscula y un número.';
  const passCheck = validatePassword(password);
  if (!passCheck.ok) return `Contraseña inválida: ${passCheck.message}`;
  if (!passwordConfirm) return 'Repite tu contraseña en el segundo campo para confirmarla.';
  if (password !== passwordConfirm) return 'Las contraseñas no coinciden. Revisa ambos campos.';
  return '';
}

export function GhostWelcomeScreen({
  onBack,
  onCreate,
  onContinue,
}: {
  onBack: () => void;
  onCreate: () => void;
  onContinue: () => void;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-6 pb-10 pt-8 text-[#f3ebe3]"
      style={{ background: quizBackdrop }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-[0.55rem] border border-[#b0947a]/28 bg-[#161311]/70 px-3.5 py-2 text-sm text-[#f3ebe3]/82"
        >
          <ChevronLeft className="h-4 w-4" />
          Volver
        </button>
        <div className="flex items-center gap-2">
          <p className="text-[0.76rem] font-medium uppercase tracking-[0.14em] text-[#C17A4A]/85">EXPLORAR SIN CUENTA</p>
          <LanguageToggle variant="compact" />
        </div>
      </div>

      <div className="mt-8 flex flex-1 flex-col justify-center">
        <div className="mx-auto mb-5 h-px w-12 bg-[#C17A4A]/70" aria-hidden />
        <h1 className="text-center font-sway text-[clamp(1.95rem,7.5vw,2.25rem)] font-medium leading-[1.15] text-[#f3ebe3]">
          Bienvenido a Scortsway
        </h1>

        <div className="mt-6 space-y-4 rounded-[0.9rem] border border-[#b0947a]/22 bg-[#16120f]/75 px-5 py-5 text-base leading-relaxed text-[#f3ebe3]/88">
          <p>
            Aquí encontrarás acompañantes de tu ciudad. Busca tus favoritas, síguelas y contáctalas.
          </p>
          <p className="text-[#f3ebe3]/80">
            Si quieres una experiencia distinta: envía propinas, sé fan, desbloquea contenido exclusivo o conoce opciones como novia por un día y rascar la espalda.
          </p>
          <p className="font-medium text-[#f0c9a6]">
            Registro rápido, anónimo y seguro.
          </p>
        </div>

        <div className="mt-7 min-h-[7.75rem]">
          {!ready ? (
            <div className="flex flex-col items-center justify-center py-6 text-center transition-opacity duration-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#C17A4A]/80" aria-hidden />
              <p className="mt-2.5 text-[0.92rem] tracking-[0.04em] text-[#d8c4a8]/68">
                Tómate un momento para leer…
              </p>
            </div>
          ) : (
            <div className="space-y-3 animate-[swayDialogIn_600ms_ease-out]">
              <button
                type="button"
                onClick={() => {
                  softVibrate();
                  onCreate();
                }}
                className="sway-btn sway-btn-primary h-[3.25rem] w-full text-base font-medium"
              >
                Crear cuenta
              </button>
              <button
                type="button"
                onClick={() => {
                  softVibrate();
                  onContinue();
                }}
                className="sway-btn flex h-[3.25rem] w-full border border-[#C17A4A] bg-[#C17A4A]/16 font-sway text-[1.1rem] font-medium text-[#f0c9a6]"
              >
                Continuar sin cuenta
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const INDIVIDUAL_SEEK_IDS = ['chica', 'hombre', 'pareja', 'trans'] as const;
type IndividualSeekId = (typeof INDIVIDUAL_SEEK_IDS)[number];

export function GhostSeekScreen({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (session: SwaySession) => void;
}) {
  const [selected, setSelected] = useState<IndividualSeekId[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const allSelected = INDIVIDUAL_SEEK_IDS.every((id) => selected.includes(id));

  const toggleOption = (id: (typeof SEEK_OPTIONS)[number]['id']) => {
    setError('');
    if (id === 'todas') {
      setSelected(allSelected ? [] : [...INDIVIDUAL_SEEK_IDS]);
      return;
    }
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : INDIVIDUAL_SEEK_IDS.filter((item) => item === id || current.includes(item))
    );
  };

  const submit = async () => {
    if (busy || selected.length === 0) return;
    setBusy(true);
    setError('');
    try {
      onDone(await swayApi.guest({ wantTypes: selected }));
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      setError(aborted ? 'La visita tardó demasiado. Intenta de nuevo.' : err instanceof Error ? err.message : 'No pudimos abrir la visita.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell kicker="SIN CUENTA" title="¿Qué estás buscando?" hint="Así Explorar abre ya con tu filtro. Puedes cambiarlo después." onBack={onBack}
      footer={(
        <button type="button" disabled={busy || selected.length === 0} onClick={() => void submit()} className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium disabled:opacity-40">
          {busy ? 'Abriendo…' : 'Ver Explorar'}
        </button>
      )}
    >
      <div className="grid grid-cols-2 gap-2">
        {SEEK_OPTIONS.map((item) => (
          <Chip
            key={item.id}
            on={item.id === 'todas' ? allSelected : selected.includes(item.id)}
            label={item.label}
            onClick={() => toggleOption(item.id)}
          />
        ))}
      </div>
      <StepErrorBanner message={error} />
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
  const [emailTaken, setEmailTaken] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [seek, setSeek] = useState<(typeof SEEK_OPTIONS)[number]['id'] | ''>('');
  const [age, setAge] = useState<(typeof USER_AGES)[number]['id'] | ''>('');
  const [company, setCompany] = useState<(typeof COMPANY_OPTIONS)[number]['id'] | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [step0Tried, setStep0Tried] = useState(false);
  const { exitConfirmOpen, requestExit, cancelExit, confirmExit } = useSignupBackGuard(onExit);

  const submit = async () => {
    if (busy) return;
    if (!company) {
      setError('Selecciona qué tipo de compañía te interesa para crear tu cuenta.');
      return;
    }
    if (!seek || !age) {
      setError('Falta completar tus preferencias antes de entrar.');
      return;
    }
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

  const exitModal = (
    <SignupExitConfirmModal
      open={exitConfirmOpen}
      onCancel={cancelExit}
      onConfirm={confirmExit}
    />
  );

  if (step === 0) {
    const next0 = () => {
      setStep0Tried(true);
      const err = validateAccountStep(nick, confirmedNick, email, emailTaken, password, passwordConfirm);
      if (err) {
        setError(err);
        return;
      }
      setError('');
      setStep(1);
    };
    return (
      <>
        <Shell kicker="CUENTA" title="Crea tu acceso" hint="El nick y el correo de recuperación te permiten volver a entrar y cuidar tu cuenta." onBack={requestExit} onExit={confirmExit} onRequestExit={requestExit}
          footer={<button type="button" onClick={next0} className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium">Continuar</button>}
        >
          <AccountFields
            nick={nick}
            setNick={(v) => { setNick(v); setError(''); }}
            confirmedNick={confirmedNick}
            setConfirmedNick={(v) => { setConfirmedNick(v); setError(''); }}
            email={email}
            setEmail={(v) => { setEmail(v); setError(''); }}
            password={password}
            setPassword={(v) => { setPassword(v); setError(''); }}
            passwordConfirm={passwordConfirm}
            setPasswordConfirm={(v) => { setPasswordConfirm(v); setError(''); }}
            onEmailTakenChange={setEmailTaken}
            showValidation={step0Tried}
          />
          <StepErrorBanner message={error} />
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 1) {
    const next1 = () => {
      if (!seek) {
        setError('Selecciona qué perfiles quieres ver para continuar.');
        return;
      }
      setError('');
      setStep(2);
    };
    return (
      <>
        <Shell kicker="PREFERENCIAS" title="¿Qué quiero ver?" hint="Elige qué perfiles quieres en tu Inicio. Puedes marcar varios y cambiarlo cuando quieras en Ajustes." onBack={() => { setError(''); setStep(0); }} onExit={confirmExit} onRequestExit={requestExit}
          footer={<button type="button" onClick={next1} className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium">Continuar</button>}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {SEEK_OPTIONS.map((item) => <Chip key={item.id} on={seek === item.id} label={item.label} onClick={() => { setSeek(item.id); setError(''); }} />)}
          </div>
          <StepErrorBanner message={error} />
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 2) {
    const next2 = () => {
      if (!age) {
        setError('Selecciona un rango de edad preferido para continuar.');
        return;
      }
      setError('');
      setStep(3);
    };
    return (
      <>
        <Shell kicker="PREFERENCIAS" title="¿Qué rango de edad prefieres?" hint="Así priorizamos resultados cercanos a lo que buscas. Puedes cambiarlo después." onBack={() => { setError(''); setStep(1); }} onExit={confirmExit} onRequestExit={requestExit}
          footer={<button type="button" onClick={next2} className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium">Continuar</button>}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {USER_AGES.map((item) => <Chip key={item.id} on={age === item.id} label={item.label} onClick={() => { setAge(item.id); setError(''); }} />)}
          </div>
          <StepErrorBanner message={error} />
        </Shell>
        {exitModal}
      </>
    );
  }
  return (
    <>
      <Shell kicker="PREFERENCIAS" title="¿Qué tipo de compañía te interesa?" hint="Con esto ordenamos Explorar y tu Inicio para que veas primero lo más afín." onBack={() => { setError(''); setStep(2); }} onExit={confirmExit} onRequestExit={requestExit}
        footer={<button type="button" disabled={busy} onClick={() => void submit()} className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium disabled:opacity-40">{busy ? 'Creando…' : 'Entrar'}</button>}
      >
        <div className="space-y-2.5">
          {COMPANY_OPTIONS.map((item) => (
            <button key={item.id} type="button" onClick={() => { softVibrate(); setCompany(item.id); setError(''); }} className={`flex w-full flex-col items-start rounded-[0.75rem] border px-4 py-3.5 text-left ${company === item.id ? 'border-[#C17A4A] bg-[#C17A4A]/12' : 'border-[#b0947a]/22 bg-[#16120f]/70'}`}>
              <span className="font-sway text-[1.15rem] text-[#f3ebe3]">{item.label}</span>
              <span className="mt-1 text-[0.9rem] leading-snug text-[#f3ebe3]/65">{item.hint}</span>
            </button>
          ))}
        </div>
        <StepErrorBanner message={error} />
      </Shell>
      {exitModal}
    </>
  );
}

function SpecialOptionCheckbox({
  checked,
  disabled,
  title,
  description,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  title: string;
  description: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        softVibrate();
        onToggle();
      }}
      className={`flex w-full items-start gap-3 rounded-[0.75rem] border px-3.5 py-3.5 text-left transition-colors ${
        checked
          ? 'border-[#C17A4A] bg-[#C17A4A]/15'
          : 'border-[#b0947a]/28 bg-[#16120f]/80 hover:border-[#C17A4A]/55 hover:bg-[#1d1713]'
      } ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
    >
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[0.35rem] border-2 transition-colors ${
          checked
            ? 'border-[#C17A4A] bg-[#C17A4A] text-[#16110d]'
            : 'border-[#d8c4a8]/55 bg-[#0e0c0a] text-transparent'
        }`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-sway text-[1.15rem] leading-tight text-[#f3ebe3]">{title}</span>
          <span
            className={`shrink-0 rounded-[0.35rem] border px-2 py-0.5 text-xs uppercase tracking-[0.06em] ${
              checked
                ? 'border-[#C17A4A]/60 bg-[#C17A4A]/20 text-[#f6dcc4]'
                : 'border-[#b0947a]/25 text-[#f3ebe3]/55'
            }`}
          >
            {checked ? 'Activa' : 'Marcar'}
          </span>
        </span>
        <span className="mt-1.5 block text-[0.9rem] leading-snug text-[#f3ebe3]/68">{description}</span>
      </span>
    </button>
  );
}

export interface CreatorStepValidation {
  valid: boolean;
  errors: string[];
  firstError: string;
}

export interface CreatorOnboardingState {
  nick: string;
  confirmedNick: string;
  email: string;
  emailStatus: EmailAvailabilityStatus;
  password: string;
  passwordConfirm: string;
  who: (typeof CREATOR_TYPES)[number]['id'] | '';
  coupleComposition: CoupleCompositionId | '';
  ageBand: (typeof CREATOR_AGES)[number] | '';
  partnerAgeBand: (typeof CREATOR_AGES)[number] | '';
  placeQuery: string;
  place: { m: string; d: string } | null;
  servesAudiences: ServiceAudience[];
  services: string[];
  soloTalk: boolean;
  placeChoice: (typeof PLACE_OPTIONS)[number]['id'] | '';
  specialOptionsRead: boolean;
  contentOffer: (typeof CONTENT_OPTIONS)[number]['id'] | '';
  termsAccepted: boolean;
}

export const CREATOR_TOTAL_STEPS = 10;
const CREATOR_DRAFT_KEY = 'sway_creator_onboarding_draft_v1';

interface CreatorDraft {
  step?: number;
  nick?: string;
  confirmedNick?: string;
  email?: string;
  who?: (typeof CREATOR_TYPES)[number]['id'] | '';
  coupleComposition?: CoupleCompositionId;
  ageBand?: (typeof CREATOR_AGES)[number] | '';
  partnerAgeBand?: (typeof CREATOR_AGES)[number] | '';
  placeQuery?: string;
  place?: { m: string; d: string } | null;
  servesAudiences?: ServiceAudience[];
  services?: string[];
  soloTalk?: boolean;
  placeChoice?: (typeof PLACE_OPTIONS)[number]['id'] | '';
  specialOptionsRead?: boolean;
  contentOffer?: (typeof CONTENT_OPTIONS)[number]['id'] | '';
  fanClubEnabled?: boolean;
  contentSaleEnabled?: boolean;
  tipsEnabled?: boolean;
  termsAccepted?: boolean;
}

function loadCreatorDraft(): CreatorDraft {
  try {
    const raw = sessionStorage.getItem(CREATOR_DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as CreatorDraft) : {};
  } catch {
    return {};
  }
}

function clearCreatorDraft() {
  try {
    sessionStorage.removeItem(CREATOR_DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

export function validateCreatorStep(
  stepIndex: number,
  state: CreatorOnboardingState,
  nickStatus: NickAvailabilityStatus,
): CreatorStepValidation {
  const errors: string[] = [];

  if (stepIndex === 0) {
    const nickTrim = state.nick.trim();
    const nickLocal = validateNick(nickTrim);
    if (!nickTrim) {
      errors.push('Escribe tu nick (3 a 18 caracteres, sin espacios).');
    } else if (!nickLocal.ok) {
      errors.push(nickLocal.message);
    } else if (nickStatus === 'checking') {
      errors.push('Verificando disponibilidad del nick…');
    } else if (nickStatus === 'taken') {
      errors.push('El nick ya está en uso');
    } else if (nickStatus === 'error') {
      errors.push('No se pudo verificar si el nick está disponible. Intenta de nuevo.');
    } else if (nickStatus !== 'available') {
      errors.push('Verifica la disponibilidad de tu nick para continuar.');
    } else if (!state.confirmedNick || fold(state.confirmedNick) !== fold(nickTrim)) {
      errors.push('Toca «Confirmar Nick» para confirmar tu nick antes de continuar.');
    }

    const emailTrim = state.email.trim().toLowerCase();
    if (!emailTrim || !looksLikeEmail(emailTrim)) {
      errors.push('Ingresa un correo electrónico válido');
    } else if (state.emailStatus === 'checking') {
      errors.push('Verificando disponibilidad del correo…');
    } else if (state.emailStatus === 'taken') {
      errors.push('Este correo ya está en uso.');
    }

    const passCheck = validatePassword(state.password);
    if (!passCheck.ok) {
      errors.push(passCheck.message);
    } else if (!state.passwordConfirm) {
      errors.push('Repite tu contraseña para confirmarla.');
    } else if (state.password !== state.passwordConfirm) {
      errors.push('Las contraseñas no coinciden.');
    }
  } else if (stepIndex === 1) {
    if (!state.who || !CREATOR_TYPES.some((item) => item.id === state.who)) {
      errors.push('Selecciona el tipo de perfil para continuar');
    } else if (
      state.who === 'pareja' &&
      (!state.coupleComposition || !COUPLE_COMPOSITIONS.some((item) => item.id === state.coupleComposition))
    ) {
      errors.push('Selecciona la composición de la pareja para continuar');
    }
  } else if (stepIndex === 2) {
    if (!state.ageBand || !CREATOR_AGES.includes(state.ageBand)) {
      errors.push('Ingresa una edad válida (mayor de 18 años)');
    }
    if (state.who === 'pareja' && (!state.partnerAgeBand || !CREATOR_AGES.includes(state.partnerAgeBand))) {
      errors.push('Ingresa una edad válida para tu pareja (mayor de 18 años)');
    }
  } else if (stepIndex === 3) {
    if (!state.place || !state.place.m.trim() || !state.place.d.trim()) {
      errors.push(
        state.placeQuery.trim()
          ? 'Selecciona tu ciudad de la lista para continuar'
          : 'Selecciona tu ciudad para continuar'
      );
    }
  } else if (stepIndex === 4) {
    const validAudiences = state.servesAudiences.filter((item) => SERVICE_AUDIENCES.includes(item));
    if (validAudiences.length === 0) {
      errors.push('Selecciona a quién prestas servicio');
    }
  } else if (stepIndex === 5) {
    const soloOn = state.soloTalk || state.services.includes('Solo conversar');
    if (!soloOn) {
      const cleanServices = state.services.filter((item) => item !== 'Solo conversar');
      if (!mainServicesReady(cleanServices, false)) {
        errors.push(
          cleanServices.length === 0
            ? 'Selecciona tus servicios principales para continuar'
            : `Selecciona tus servicios principales para continuar (faltan ${MAX_SERVICE_TAGS - cleanServices.length} de ${MAX_SERVICE_TAGS})`
        );
      }
    }
  } else if (stepIndex === 6) {
    if (!state.placeChoice || placesFromChoice(state.placeChoice).length === 0) {
      errors.push('Selecciona al menos un lugar de atención');
    }
  } else if (stepIndex === 7) {
    if (!state.specialOptionsRead) {
      errors.push('Lee la sección de Opciones Especiales y presiona «Ya leíste? Continuar» para avanzar');
    }
  } else if (stepIndex === 8) {
    if (!state.contentOffer || !CONTENT_OPTIONS.some((item) => item.id === state.contentOffer)) {
      errors.push('Indica si ofreces contenido (Sí, No o Más adelante) para continuar');
    }
  } else if (stepIndex === 9) {
    if (!state.termsAccepted) {
      errors.push('Debes aceptar los términos y condiciones para continuar');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    firstError: errors[0] || '',
  };
}

function findFirstInvalidCreatorStep(
  upToStep: number,
  state: CreatorOnboardingState,
  nickStatus: NickAvailabilityStatus,
): { step: number; validation: CreatorStepValidation } | null {
  const maxStep = Math.min(upToStep, CREATOR_TOTAL_STEPS - 1);
  for (let i = 0; i <= maxStep; i += 1) {
    const validation = validateCreatorStep(i, state, nickStatus);
    if (!validation.valid) {
      return { step: i, validation };
    }
  }
  return null;
}

function mapSignupErrorToCreatorStep(err: unknown): {
  step: number | null;
  message: string;
  markNickTaken?: boolean;
  markEmailTaken?: boolean;
} {
  const typed = err as (Error & { field?: string }) | null;
  const field = String(typed?.field || '').trim().toLowerCase();
  const rawMessage = typed instanceof Error && typed.message ? typed.message : 'No se pudo crear la cuenta.';
  const msg = fold(rawMessage);

  if (field === 'nick' || field === 'alias' || msg.includes('nick')) {
    const taken = msg.includes('en uso');
    return {
      step: 0,
      message: taken ? 'El nick ya está en uso' : rawMessage,
      markNickTaken: taken,
    };
  }
  if (field === 'email' || msg.includes('correo') || msg.includes('email')) {
    const taken = msg.includes('en uso');
    return {
      step: 0,
      message: taken ? 'Este correo ya está en uso.' : rawMessage,
      markEmailTaken: taken,
    };
  }
  if (field === 'password' || msg.includes('clave') || msg.includes('contrasena')) {
    return { step: 0, message: rawMessage };
  }
  if (
    field === 'profiletype' ||
    field === 'modeltype' ||
    field === 'couplecomposition' ||
    msg.includes('que eres') ||
    msg.includes('tipo de perfil') ||
    msg.includes('composicion de la pareja')
  ) {
    return { step: 1, message: rawMessage };
  }
  if (field === 'ageband' || field === 'partnerageband' || msg.includes('edad')) {
    return { step: 2, message: rawMessage };
  }
  if (field === 'place' || field === 'city' || field === 'department' || msg.includes('ciudad') || msg.includes('donde estas')) {
    return { step: 3, message: rawMessage };
  }
  if (field === 'servesaudiences' || msg.includes('a quien prestas servicio') || msg.includes('audiencia')) {
    return { step: 4, message: rawMessage };
  }
  if (field === 'services' || msg.includes('servicio principal') || msg.includes('servicios')) {
    return { step: 5, message: rawMessage };
  }
  if (field === 'places' || field === 'serviceplaces' || msg.includes('lugar de atencion') || msg.includes('lugar de servicio')) {
    return { step: 6, message: rawMessage };
  }
  if (field === 'contentoffer' || msg.includes('contenido')) {
    return { step: 8, message: rawMessage };
  }
  if (field === 'termsaccepted' || field === 'terms' || msg.includes('terminos') || msg.includes('condiciones')) {
    return { step: 9, message: rawMessage };
  }
  return { step: null, message: rawMessage };
}

function StepValidationHint({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className="mt-4 rounded-[0.6rem] border border-[#C17A4A]/30 bg-[#1a1410]/85 px-3.5 py-2.5 text-center text-[0.9rem] leading-snug text-[#e8c6a6]"
    >
      {message}
    </p>
  );
}

export function CreatorOnboarding({
  onExit,
  onDone,
}: {
  onExit: () => void;
  onDone: (session: SwaySession, extras: { rascaInterest: boolean }) => void;
}) {
  const initialDraft = useMemo(() => loadCreatorDraft(), []);
  const [step, setStep] = useState<number>(() => {
    const raw = Number(initialDraft.step);
    return Number.isInteger(raw) && raw >= 0 && raw < CREATOR_TOTAL_STEPS ? raw : 0;
  });
  const [nick, setNick] = useState(() => initialDraft.nick || '');
  const [confirmedNick, setConfirmedNick] = useState(() => initialDraft.confirmedNick || '');
  const [nickStatus, setNickStatus] = useState<NickAvailabilityStatus>('idle');
  const [email, setEmail] = useState(() => initialDraft.email || '');
  const [emailStatus, setEmailStatus] = useState<EmailAvailabilityStatus>('idle');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [who, setWho] = useState<(typeof CREATOR_TYPES)[number]['id'] | ''>(() =>
    initialDraft.who && CREATOR_TYPES.some((t) => t.id === initialDraft.who) ? initialDraft.who : ''
  );
  const [coupleComposition, setCoupleComposition] = useState<CoupleCompositionId>(() =>
    initialDraft.coupleComposition && COUPLE_COMPOSITIONS.some((c) => c.id === initialDraft.coupleComposition)
      ? initialDraft.coupleComposition
      : 'hombre_mujer'
  );
  const [ageBand, setAgeBand] = useState<(typeof CREATOR_AGES)[number] | ''>(() =>
    initialDraft.ageBand && CREATOR_AGES.includes(initialDraft.ageBand) ? initialDraft.ageBand : ''
  );
  const [partnerAgeBand, setPartnerAgeBand] = useState<(typeof CREATOR_AGES)[number] | ''>(() =>
    initialDraft.partnerAgeBand && CREATOR_AGES.includes(initialDraft.partnerAgeBand) ? initialDraft.partnerAgeBand : ''
  );
  const [placeQuery, setPlaceQuery] = useState(() => initialDraft.placeQuery || '');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(() =>
    initialDraft.place && initialDraft.place.m && initialDraft.place.d ? initialDraft.place : null
  );
  const [servesAudiences, setServesAudiences] = useState<ServiceAudience[]>(() =>
    Array.isArray(initialDraft.servesAudiences)
      ? initialDraft.servesAudiences.filter((a): a is ServiceAudience => SERVICE_AUDIENCES.includes(a))
      : []
  );
  const [services, setServices] = useState<string[]>(() =>
    Array.isArray(initialDraft.services) ? initialDraft.services.filter((s) => typeof s === 'string') : []
  );
  const [placeChoice, setPlaceChoice] = useState<(typeof PLACE_OPTIONS)[number]['id'] | ''>(() =>
    initialDraft.placeChoice && PLACE_OPTIONS.some((p) => p.id === initialDraft.placeChoice)
      ? initialDraft.placeChoice
      : ''
  );
  const [soloTalk, setSoloTalk] = useState(() => Boolean(initialDraft.soloTalk));
  const [contentOffer, setContentOffer] = useState<(typeof CONTENT_OPTIONS)[number]['id'] | ''>(() =>
    initialDraft.contentOffer && CONTENT_OPTIONS.some((c) => c.id === initialDraft.contentOffer)
      ? initialDraft.contentOffer
      : ''
  );
  const [fanClubEnabled, setFanClubEnabled] = useState(() => Boolean(initialDraft.fanClubEnabled));
  const [contentSaleEnabled, setContentSaleEnabled] = useState(() => Boolean(initialDraft.contentSaleEnabled));
  const [tipsEnabled, setTipsEnabled] = useState(() =>
    initialDraft.tipsEnabled === undefined ? true : Boolean(initialDraft.tipsEnabled)
  );
  const [termsAccepted, setTermsAccepted] = useState(() => Boolean(initialDraft.termsAccepted));
  const [specialOptionsRead, setSpecialOptionsRead] = useState(() => Boolean(initialDraft.specialOptionsRead));
  const [specialOptionsSeen, setSpecialOptionsSeen] = useState(() => Boolean(initialDraft.specialOptionsRead));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [step0Tried, setStep0Tried] = useState(false);

  const handleExit = () => {
    clearCreatorDraft();
    onExit();
  };
  const { exitConfirmOpen, requestExit, cancelExit, confirmExit } = useSignupBackGuard(handleExit);
  const suggestions = useMemo(() => (place ? [] : searchColombiaPlaces(placeQuery, 8)), [placeQuery, place]);
  const soloOn = soloTalk || services.includes('Solo conversar');
  const cleanMainServices = useMemo(
    () => services.filter((item) => item !== 'Solo conversar'),
    [services],
  );
  const availableServices = useMemo(
    () => (who === 'pareja' ? [...PAREJA_EXTRA_SERVICES, ...CREATOR_SERVICES] : [...CREATOR_SERVICES]),
    [who],
  );

  const creatorState: CreatorOnboardingState = useMemo(
    () => ({
      nick,
      confirmedNick,
      email,
      emailStatus,
      password,
      passwordConfirm,
      who,
      coupleComposition,
      ageBand,
      partnerAgeBand,
      placeQuery,
      place,
      servesAudiences,
      services,
      soloTalk,
      placeChoice,
      specialOptionsRead,
      contentOffer,
      termsAccepted,
    }),
    [
      nick,
      confirmedNick,
      email,
      emailStatus,
      password,
      passwordConfirm,
      who,
      coupleComposition,
      ageBand,
      partnerAgeBand,
      placeQuery,
      place,
      servesAudiences,
      services,
      soloTalk,
      placeChoice,
      specialOptionsRead,
      contentOffer,
      termsAccepted,
    ],
  );

  useEffect(() => {
    if (step !== 7 || specialOptionsSeen) return;
    const timer = window.setTimeout(() => setSpecialOptionsSeen(true), 1200);
    return () => window.clearTimeout(timer);
  }, [step, specialOptionsSeen]);

  const currentStepValidation = useMemo(
    () => validateCreatorStep(step, creatorState, nickStatus),
    [step, creatorState, nickStatus],
  );
  const priorInvalid = useMemo(
    () => (step > 0 ? findFirstInvalidCreatorStep(step - 1, creatorState, nickStatus) : null),
    [step, creatorState, nickStatus],
  );
  const canAdvance =
    currentStepValidation.valid &&
    !priorInvalid &&
    !busy &&
    nickStatus !== 'checking' &&
    emailStatus !== 'checking';

  // Persist draft without password in sessionStorage
  useEffect(() => {
    try {
      const draft: CreatorDraft = {
        step,
        nick,
        confirmedNick,
        email,
        who,
        coupleComposition,
        ageBand,
        partnerAgeBand,
        placeQuery,
        place,
        servesAudiences,
        services,
        soloTalk,
        placeChoice,
        specialOptionsRead,
        contentOffer,
        fanClubEnabled,
        contentSaleEnabled,
        tipsEnabled,
        termsAccepted,
      };
      sessionStorage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [
    step,
    nick,
    confirmedNick,
    email,
    who,
    coupleComposition,
    ageBand,
    partnerAgeBand,
    placeQuery,
    place,
    servesAudiences,
    services,
    soloTalk,
    placeChoice,
    specialOptionsRead,
    contentOffer,
    fanClubEnabled,
    contentSaleEnabled,
    tipsEnabled,
    termsAccepted,
  ]);

  // Anti-skip guard: never allow being on a step if any earlier step 0 .. step - 1 is incomplete or invalid
  useEffect(() => {
    if (step < 0) {
      setStep(0);
      return;
    }
    if (step >= CREATOR_TOTAL_STEPS) {
      setStep(CREATOR_TOTAL_STEPS - 1);
      return;
    }
    if (step === 0) return;
    if (priorInvalid) {
      setStep(priorInvalid.step);
      setError(priorInvalid.validation.firstError);
      if (priorInvalid.step === 0) setStep0Tried(true);
    }
  }, [step, priorInvalid]);

  const selectCreatorType = (nextType: (typeof CREATOR_TYPES)[number]['id']) => {
    setWho(nextType);
    setError('');
    if (nextType === 'pareja') {
      setCoupleComposition((current) => current || 'hombre_mujer');
      if (!soloOn) {
        setServices((list) => {
          if (list.includes('Parejas')) return list;
          if (list.length >= MAX_SERVICE_TAGS) return ['Parejas', ...list.slice(0, MAX_SERVICE_TAGS - 1)];
          return ['Parejas', ...list];
        });
      }
    } else {
      setServices((list) => list.filter((item) => item !== 'Parejas' && item !== 'Tríos'));
    }
  };

  const toggleAudience = (audience: ServiceAudience) => {
    setError('');
    setServesAudiences((current) => {
      const next = current.includes(audience) ? current.filter((item) => item !== audience) : [...current, audience];
      return SERVICE_AUDIENCES.filter((item) => next.includes(item));
    });
  };

  const toggleService = (service: string) => {
    setError('');
    if (soloOn && service !== 'Solo conversar') return;
    if (service === 'Solo conversar') {
      const next = !soloOn;
      setSoloTalk(next);
      setServices(next ? [] : services.filter((item) => item !== 'Solo conversar'));
      return;
    }
    setServices((list) => {
      if (list.includes(service)) return list.filter((item) => item !== service);
      if (list.length >= MAX_SERVICE_TAGS) {
        setError(`Máximo ${MAX_SERVICE_TAGS} servicios principales. Desmarca uno para elegir otro.`);
        return list;
      }
      return [...list, service];
    });
  };

  const advanceTo = (nextStep: number) => {
    const firstBad = findFirstInvalidCreatorStep(step, creatorState, nickStatus);
    if (firstBad) {
      if (firstBad.step !== step) setStep(firstBad.step);
      if (firstBad.step === 0) setStep0Tried(true);
      setError(firstBad.validation.firstError);
      return;
    }
    setError('');
    setStep(nextStep);
  };

  const submit = async () => {
    if (busy) return;
    const firstBad = findFirstInvalidCreatorStep(CREATOR_TOTAL_STEPS - 1, creatorState, nickStatus);
    if (firstBad) {
      if (firstBad.step !== step) setStep(firstBad.step);
      if (firstBad.step === 0) setStep0Tried(true);
      setError(firstBad.validation.firstError);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const profileType = who === 'hombre' ? 'hombre' : who === 'pareja' ? 'pareja' : 'mujer';
      const cleanServices = soloOn ? [] : services.filter((item) => item !== 'Solo conversar');
      const coupleExtras = who === 'pareja' && !soloOn
        ? PAREJA_EXTRA_SERVICES.filter((tag) => !cleanServices.includes(tag))
        : [];
      const resolvedPlaces = placesFromChoice(placeChoice);
      const session = await swayApi.signup({
        email: email.trim().toLowerCase(),
        password,
        nick: confirmedNick,
        profileKind: 'acompanante',
        profileType,
        modelType: who === 'trans' ? 'trans' : who === 'hombre' ? 'hombre' : who === 'pareja' ? 'pareja' : 'chica',
        coupleComposition: who === 'pareja' ? coupleComposition : '',
        ageBand,
        partnerAgeBand: who === 'pareja' ? partnerAgeBand : '',
        city: place!.m,
        department: place!.d,
        onboarding: true,
        servesAudiences,
        services: cleanServices,
        servicesExtra: coupleExtras,
        soloConversar: soloOn,
        places: resolvedPlaces,
        servicePlaces: resolvedPlaces,
        noviaPorUnDia: false,
        noviaPrice: 0,
        noviaDescription: '',
        rascaInterest: false,
        contentOffer: contentSaleEnabled ? 'si' : contentOffer,
        fanClubEnabled,
        contentSaleEnabled,
        tipsEnabled,
        termsAccepted: Boolean(termsAccepted),
      });
      if (!session?.token || !session?.profile?.id) {
        throw new Error('No se pudo completar el registro. Intenta nuevamente.');
      }
      clearCreatorDraft();
      onDone(session, { rascaInterest: false });
    } catch (err) {
      const mapped = mapSignupErrorToCreatorStep(err);
      if (mapped.markNickTaken) {
        setNickStatus('taken');
        setConfirmedNick('');
      }
      if (mapped.markEmailTaken) {
        setEmailStatus('taken');
      }
      if (mapped.step !== null && mapped.step !== step) {
        setStep(mapped.step);
      }
      if (mapped.step === 0) {
        setStep0Tried(true);
      }
      setError(mapped.message);
      setBusy(false);
    }
  };

  const exitModal = (
    <SignupExitConfirmModal
      open={exitConfirmOpen}
      onCancel={cancelExit}
      onConfirm={confirmExit}
    />
  );

  const stepFeedback = error ? (
    <StepErrorBanner message={error} />
  ) : !currentStepValidation.valid ? (
    <StepValidationHint message={currentStepValidation.firstError} />
  ) : null;

  if (step === 0) {
    const next0 = () => {
      setStep0Tried(true);
      advanceTo(1);
    };
    return (
      <>
        <Shell
          kicker="ACOMPAÑANTE"
          title="Crea tu perfil"
          hint="El nick es cómo te encuentran. El correo de recuperación sirve para volver a tu cuenta."
          onBack={requestExit}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={(
            <button
              type="button"
              disabled={!canAdvance}
              onClick={next0}
              className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium disabled:opacity-40"
            >
              {nickStatus === 'checking' || emailStatus === 'checking' ? 'Verificando…' : 'Continuar'}
            </button>
          )}
        >
          <AccountFields
            nick={nick}
            setNick={(v) => { setNick(v); setError(''); }}
            confirmedNick={confirmedNick}
            setConfirmedNick={(v) => { setConfirmedNick(v); setError(''); }}
            email={email}
            setEmail={(v) => { setEmail(v); setError(''); }}
            password={password}
            setPassword={(v) => { setPassword(v); setError(''); }}
            passwordConfirm={passwordConfirm}
            setPasswordConfirm={(v) => { setPasswordConfirm(v); setError(''); }}
            onNickStatusChange={setNickStatus}
            onEmailStatusChange={setEmailStatus}
            showValidation={step0Tried}
          />
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }

  const testFooter = (next: () => void, last = false) => (
    <button
      type="button"
      disabled={!canAdvance}
      onClick={next}
      className="sway-btn sway-btn-primary mt-6 h-[3.25rem] w-full text-base font-medium disabled:opacity-40"
    >
      {last ? (busy ? 'Creando…' : 'Ir a mi perfil') : 'Continuar'}
    </button>
  );

  if (step === 1) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Tipo de acompañante"
          hint="Elige cómo aparecerá tu perfil en Explorar."
          onBack={() => { setError(''); setStep(0); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(2))}
        >
          <div
            role="note"
            className="mb-4 flex items-start gap-2.5 rounded-[0.7rem] border border-[#C17A4A]/50 bg-[#C17A4A]/12 px-4 py-3 text-left text-[0.95rem] leading-snug text-[#f6dcc4]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={2} aria-hidden />
            <span>Selecciona con cuidado. Este dato no se podrá cambiar fácilmente después.</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {CREATOR_TYPES.map((item) => (
              <Chip key={item.id} on={who === item.id} label={item.label} onClick={() => selectCreatorType(item.id)} />
            ))}
          </div>
          {who === 'pareja' && (
            <div className="mt-4 rounded-[0.75rem] border border-[#C17A4A]/40 bg-[#16120f]/85 p-4">
              <p className="text-[0.82rem] font-medium uppercase tracking-[0.12em] text-[#C17A4A]">Opciones de pareja activadas</p>
              <p className="mt-1.5 text-[0.9rem] leading-snug text-[#f3ebe3]/75">
                Habilitamos composición de pareja y los tags de Parejas y Tríos automáticamente en tus servicios.
              </p>
              <p className="mt-3.5 mb-2 text-[0.82rem] font-medium uppercase tracking-[0.12em] text-[#d8c4a8]/82">Composición</p>
              <div className="grid grid-cols-1 gap-2">
                {COUPLE_COMPOSITIONS.map((item) => (
                  <Chip
                    key={item.id}
                    on={coupleComposition === item.id}
                    label={item.label}
                    onClick={() => { setCoupleComposition(item.id); setError(''); }}
                  />
                ))}
              </div>
            </div>
          )}
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 2) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Rango de edad"
          hint={TEST_HINT}
          onBack={() => { setError(''); setStep(1); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(3))}
        >
          <div className="grid grid-cols-2 gap-2">
            {CREATOR_AGES.map((item) => (
              <Chip key={item} on={ageBand === item} label={item} onClick={() => { setAgeBand(item); setError(''); }} />
            ))}
          </div>
          {who === 'pareja' && (
            <div className="mt-5">
              <p className="mb-2.5 text-center text-[0.88rem] font-medium uppercase tracking-[0.12em] text-[#C17A4A]/90">
                Rango de edad de tu pareja
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {CREATOR_AGES.map((item) => (
                  <Chip
                    key={`partner-${item}`}
                    on={partnerAgeBand === item}
                    label={item}
                    onClick={() => { setPartnerAgeBand(item); setError(''); }}
                  />
                ))}
              </div>
            </div>
          )}
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 3) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Ciudad principal"
          hint={`${TEST_HINT} La ciudad ayuda a que te encuentren cerca.`}
          onBack={() => { setError(''); setStep(2); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(4))}
        >
          <input
            value={place ? formatPlace(place) : placeQuery}
            onChange={(event) => {
              setPlace(null);
              setPlaceQuery(event.target.value);
              setError('');
            }}
            className={inputClass}
            placeholder="Busca tu ciudad"
          />
          <div className="mt-2.5 space-y-1.5">
            {suggestions.map((item) => (
              <button key={`${item.m}-${item.d}`} type="button" onClick={() => { setPlace(item); setPlaceQuery(cityName(item.m)); setError(''); }} className="flex w-full rounded-[0.6rem] border border-[#b0947a]/22 px-4 py-3 text-left text-base text-[#f3ebe3]/90 hover:border-[#C17A4A]/50">
                {formatPlace(item)}
              </button>
            ))}
          </div>
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 4) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="¿A quién prestas servicio?"
          hint="Puedes elegir una o varias opciones."
          onBack={() => { setError(''); setStep(3); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(5))}
        >
          <div className="grid grid-cols-2 gap-2">
            {SERVICE_AUDIENCES.map((audience) => (
              <Chip
                key={audience}
                on={servesAudiences.includes(audience)}
                label={SERVICE_AUDIENCE_LABELS[audience]}
                onClick={() => toggleAudience(audience)}
              />
            ))}
          </div>
          <p className="mt-4 text-center text-[0.92rem] text-[#d8c4a8]/75">
            Puedes editarlo más adelante.
          </p>
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 5) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Servicios principales"
          hint={`${TEST_HINT} Elige ${MAX_SERVICE_TAGS} servicios principales (o activa «Solo conversar»).`}
          onBack={() => { setError(''); setStep(4); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(6))}
        >
          {who === 'pareja' && !soloOn && (
            <p className="mb-3 rounded-[0.55rem] border border-[#C17A4A]/35 bg-[#C17A4A]/10 px-3.5 py-2.5 text-center text-[0.9rem] text-[#f0c9a6]">
              Tags de pareja (Parejas y Tríos) habilitados para tu perfil.
            </p>
          )}
          {soloOn ? (
            <p className="mb-3 text-center text-[0.92rem] text-[#e0b08a]">Solo conversar está activo: los demás servicios quedan en pausa.</p>
          ) : (
            <p className="mb-3 text-center text-[0.9rem] font-medium text-[#d8c4a8]/82">
              Seleccionados: {cleanMainServices.length} / {MAX_SERVICE_TAGS}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {availableServices.map((item) => (
              <Chip key={item} on={item === 'Solo conversar' ? soloOn : services.includes(item)} disabled={soloOn && item !== 'Solo conversar'} label={item} onClick={() => toggleService(item)} />
            ))}
          </div>
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 6) {
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Lugar de servicio"
          hint={TEST_HINT}
          onBack={() => { setError(''); setStep(5); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(() => advanceTo(7))}
        >
          <div className="space-y-2">
            {PLACE_OPTIONS.map((item) => (
              <Chip key={item.id} on={placeChoice === item.id} label={item.label} onClick={() => { setPlaceChoice(item.id); setError(''); }} />
            ))}
          </div>
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 7) {
    const canContinueSpecial = specialOptionsSeen && !priorInvalid && !busy;
    const confirmSpecialOptions = () => {
      if (!canContinueSpecial) return;
      setSpecialOptionsRead(true);
      setError('');
      setStep(8);
    };
    const specialCards = [
      {
        title: 'Novia por un día',
        description:
          'Una experiencia completa y exclusiva donde acompañas al usuario durante un día especial (citas, cenas, planes o eventos) con tu propia tarifa y condiciones.',
      },
      {
        title: 'Ráscame la espalda',
        description:
          'Un servicio relajante, cercano y diferente pensado para quienes buscan un momento de descanso y bienestar sin complicaciones.',
      },
      {
        title: 'Solo conversar',
        description:
          'Ideal si prefieres ofrecer compañía únicamente para charlar, escuchar o compartir un buen rato, sin servicios adicionales.',
      },
    ];
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="Opciones Especiales"
          hint="Conoce estas tres opciones informativas antes de continuar. Ninguna se activa ahora."
          onBack={() => { setError(''); setStep(6); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={(
            <button
              type="button"
              onClick={confirmSpecialOptions}
              disabled={!canContinueSpecial}
              className="sway-btn sway-btn-primary h-[3.25rem] w-full text-base font-medium disabled:opacity-40"
            >
              Ya leíste? Continuar
            </button>
          )}
        >
          <div className="space-y-3" role="region" aria-label="Opciones Especiales">
            {specialCards.map((item) => (
              <div
                key={item.title}
                className="rounded-[0.8rem] border border-[#b0947a]/22 bg-[#16120f]/90 px-4 py-3.5 text-left"
              >
                <p className="font-sway text-[1.15rem] leading-snug text-[#f6dcc4]">{item.title}</p>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-[#f3ebe3]/78">{item.description}</p>
              </div>
            ))}
            <div
              role="note"
              className="flex items-start gap-3 rounded-[0.8rem] border border-[#C17A4A]/40 bg-[#C17A4A]/10 px-4 py-3.5 text-left"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.55rem] border border-[#C17A4A]/40 bg-[#C17A4A]/16 text-[#C17A4A]">
                <Info className="h-4 w-4" strokeWidth={1.9} aria-hidden />
              </span>
              <p className="text-[0.94rem] font-medium leading-relaxed text-[#f6dcc4]">
                Más adelante, desde tu perfil, podrás editar y activar estos servicios cuando quieras.
              </p>
            </div>
          </div>
          {error && <StepErrorBanner message={error} />}
        </Shell>
        {exitModal}
      </>
    );
  }
  if (step === 8) {
    const next8 = () => {
      if (!currentStepValidation.valid) {
        setError(currentStepValidation.firstError);
        return;
      }
      setContentSaleEnabled(contentOffer === 'si');
      advanceTo(9);
    };
    return (
      <>
        <Shell
          kicker="TU PERFIL"
          title="¿Ofreces contenido (fotos/videos)?"
          hint={TEST_HINT}
          onBack={() => { setError(''); setStep(7); }}
          onExit={confirmExit}
          onRequestExit={requestExit}
          footer={testFooter(next8)}
        >
          <div className="grid grid-cols-3 gap-2">
            {CONTENT_OPTIONS.map((item) => (
              <Chip key={item.id} on={contentOffer === item.id} label={item.label} onClick={() => { setContentOffer(item.id); setError(''); }} />
            ))}
          </div>
          {stepFeedback}
        </Shell>
        {exitModal}
      </>
    );
  }

  return (
    <>
      <Shell
        kicker="PASO FINAL"
        title="Gana más con Scortsway"
        hint="Scortsway es una plataforma de acompañantes. Además puedes ganar dinero extra con contenido, fans y propinas."
        onBack={() => { setError(''); setStep(8); }}
        onExit={confirmExit}
        onRequestExit={requestExit}
        footer={testFooter(() => void submit(), true)}
      >
        <div className="mb-3.5 flex items-center justify-between gap-2 rounded-[0.75rem] border border-[#C17A4A]/40 bg-gradient-to-r from-[#C17A4A]/18 via-[#C17A4A]/10 to-transparent px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.55rem] border border-[#C17A4A]/50 bg-[#C17A4A]/20 text-[#f0c9a6]">
              <TrendingUp className="h-4 w-4" strokeWidth={2} aria-hidden />
            </span>
            <p className="text-[0.92rem] leading-snug text-[#f6dcc4]">
              3 formas de sumar <span className="font-medium text-[#f0c9a6]">ingresos extra</span> desde tu perfil
            </p>
          </div>
          <Coins className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.9} aria-hidden />
        </div>

        <div className="space-y-3">
          <div className={`rounded-[0.8rem] border p-4 transition-colors ${fanClubEnabled ? 'border-[#C17A4A] bg-[#C17A4A]/14' : 'border-[#b0947a]/26 bg-[#16120f]/82'}`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.65rem] border border-[#C17A4A]/45 bg-[#C17A4A]/16 text-[#C17A4A]">
                <Crown className="h-5 w-5" strokeWidth={1.85} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="font-sway text-[1.2rem] font-medium text-[#f3ebe3]">
                    Club de Fans
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-[0.35rem] border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-2 py-0.5 text-xs font-medium text-[#f0c9a6]">
                    <Coins className="h-3 w-3" strokeWidth={2} aria-hidden />
                    Ingreso mensual
                  </span>
                </div>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-[#f3ebe3]/78">
                  Tus fans pagan una suscripción mensual para ver contenido exclusivo. Tú pones el precio. Cuantos más fans, más ganas.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#b0947a]/18 pt-3">
              <span className="text-[0.95rem] font-medium text-[#f0c9a6]">Activar Club de Fans</span>
              <button
                type="button"
                role="switch"
                aria-checked={fanClubEnabled}
                aria-label="Activar Club de Fans"
                onClick={() => {
                  softVibrate();
                  setFanClubEnabled((value) => !value);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  fanClubEnabled ? 'border-[#C17A4A]/75 bg-[#C17A4A]' : 'border-[#b0947a]/35 bg-[#0e0c0a]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    fanClubEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className={`rounded-[0.8rem] border p-4 transition-colors ${contentSaleEnabled ? 'border-[#C17A4A] bg-[#C17A4A]/14' : 'border-[#b0947a]/26 bg-[#16120f]/82'}`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.65rem] border border-[#C17A4A]/45 bg-[#C17A4A]/16 text-[#C17A4A]">
                <Camera className="h-5 w-5" strokeWidth={1.85} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="font-sway text-[1.2rem] font-medium text-[#f3ebe3]">
                    Venta de contenido
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-[0.35rem] border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-2 py-0.5 text-xs font-medium text-[#f0c9a6]">
                    <Sparkles className="h-3 w-3" strokeWidth={2} aria-hidden />
                    Pago con tokens
                  </span>
                </div>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-[#f3ebe3]/78">
                  Sube fotos y videos exclusivos y véndelos. Los usuarios los compran con tokens. Tú defines el precio.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#b0947a]/18 pt-3">
              <span className="text-[0.95rem] font-medium text-[#f0c9a6]">Activar venta de contenido</span>
              <button
                type="button"
                role="switch"
                aria-checked={contentSaleEnabled}
                aria-label="Activar venta de contenido"
                onClick={() => {
                  softVibrate();
                  setContentSaleEnabled((value) => !value);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  contentSaleEnabled ? 'border-[#C17A4A]/75 bg-[#C17A4A]' : 'border-[#b0947a]/35 bg-[#0e0c0a]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    contentSaleEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className={`rounded-[0.8rem] border p-4 transition-colors ${tipsEnabled ? 'border-[#C17A4A] bg-[#C17A4A]/14' : 'border-[#b0947a]/26 bg-[#16120f]/82'}`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.65rem] border border-[#C17A4A]/45 bg-[#C17A4A]/16 text-[#C17A4A]">
                <Gift className="h-5 w-5" strokeWidth={1.85} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="font-sway text-[1.2rem] font-medium text-[#f3ebe3]">
                    Propinas
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-[0.35rem] border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-2 py-0.5 text-xs font-medium text-[#f0c9a6]">
                    <HeartHandshake className="h-3 w-3" strokeWidth={2} aria-hidden />
                    Apoyo directo
                  </span>
                </div>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-[#f3ebe3]/78">
                  Los usuarios pueden enviarte propinas en cualquier momento. Un perfil atractivo y activo aumenta las posibilidades.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#b0947a]/18 pt-3">
              <span className="text-[0.95rem] font-medium text-[#f0c9a6]">Activar propinas</span>
              <button
                type="button"
                role="switch"
                aria-checked={tipsEnabled}
                aria-label="Activar propinas"
                onClick={() => {
                  softVibrate();
                  setTipsEnabled((value) => !value);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  tipsEnabled ? 'border-[#C17A4A]/75 bg-[#C17A4A]' : 'border-[#b0947a]/35 bg-[#0e0c0a]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    tipsEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[0.92rem] leading-relaxed text-[#d8c4a8]/82">
          Puedes activar o desactivar estas opciones cuando quieras desde tu perfil. Un perfil bonito y con contenido aumenta tus ingresos.
        </p>

        <div className="mt-4">
          <SpecialOptionCheckbox
            checked={termsAccepted}
            title="Términos y condiciones"
            description="Confirmo que soy mayor de 18 años, actúo de forma independiente y acepto los términos y condiciones legales de Scortsway."
            onToggle={() => {
              setTermsAccepted((value) => !value);
              setError('');
            }}
          />
        </div>

        {stepFeedback}
      </Shell>
      {exitModal}
    </>
  );
}
