import React, { useEffect, useState } from 'react';
import { BadgeCheck, Heart, MapPin, Mars, MessageCircle, Pencil, ThumbsDown, ThumbsUp, Venus, X } from 'lucide-react';
import { BottomNav, type MainAppTab } from './BottomNav';
import { SwayCover, SwayMural } from './SwayCover';
import { loadToken, saveToken, swayApi, type SwayEvent, type SwayPerson, type SwayPost, type SwayProfileType } from '../sway/client';
import { BONDS, INTERESTS, LIMITS, PRACTICES, bondLabel, parseAge, parseEmail, readAffinity, type Taste } from '../sway/affinity';
import { questionsFor } from '../sway/questions';

type Gate = 'cover' | 'login' | 'join' | 'who' | 'taste' | 'choose' | 'app';
type Mode = 'user' | 'super';
type ProfilePick = Exclude<SwayProfileType, ''>;

function tasteOf(person: Pick<SwayPerson, 'role' | 'seeks' | 'styles' | 'bond' | 'limits' | 'interests'>): Taste {
  return { role: person.role, seeks: person.seeks, styles: person.styles, bond: person.bond, limits: person.limits, interests: person.interests };
}

function hasTaste(profile: SwayPerson) {
  return profile.styles.length > 0 && profile.seeks.length > 0;
}

function routeAfterAuth(profile: SwayPerson, canSuper: boolean): Gate {
  if (!profile.profileType) return 'who';
  if (!profile.quizDone && !hasTaste(profile)) return 'taste';
  if (canSuper) return 'choose';
  return 'app';
}

function softVibrate() {
  try {
    navigator.vibrate?.(120);
  } catch {
    /* ignore */
  }
}

export const SwayProduct: React.FC = () => {
  const [gate, setGate] = useState<Gate>('cover');
  const [mode, setMode] = useState<Mode>('user');
  const [me, setMe] = useState<SwayPerson | null>(null);
  const [canSuper, setCanSuper] = useState(false);
  const [tab, setTab] = useState<MainAppTab>('feed');
  const [openId, setOpenId] = useState<number | null>(null);
  const [chatId, setChatId] = useState<number | null>(null);
  const [notices, setNotices] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [error, setError] = useState('');
  const [draftType, setDraftType] = useState<ProfilePick | ''>('');
  const [draftAnswers, setDraftAnswers] = useState<number[]>([]);

  useEffect(() => {
    const token = loadToken();
    if (!token) return;
    swayApi.me().then((data) => {
      setMe(data.profile);
      setCanSuper(data.canSuper);
      setGate(routeAfterAuth(data.profile, data.canSuper));
    }).catch(() => saveToken(''));
  }, []);

  const enter = (session: { token: string; profile: SwayPerson; canSuper: boolean }) => {
    saveToken(session.token);
    setMe(session.profile);
    setCanSuper(session.canSuper);
    setError('');
    setDraftType('');
    setDraftAnswers([]);
    setGate(routeAfterAuth(session.profile, session.canSuper));
  };

  const continueOnboarding = (profile: SwayPerson) => {
    setMe(profile);
    setGate(routeAfterAuth(profile, canSuper));
  };

  if (gate === 'cover') {
    return (
      <SwayCover
        onCreate={() => {
          saveToken('');
          setMe(null);
          setDraftType('');
          setDraftAnswers([]);
          try { sessionStorage.removeItem(HONESTY_KEY); } catch { /* ignore */ }
          setGate('who');
        }}
        onEnter={() => setGate('login')}
      />
    );
  }
  if (gate === 'login') return <Login onBack={() => setGate('cover')} onDone={enter} />;
  if (gate === 'who' || (gate === 'join' && !draftType) || (gate === 'taste' && !me && !draftType)) {
    return (
      <WhoAreYou
        onBack={() => { setDraftType(''); setDraftAnswers([]); setGate('cover'); }}
        onPick={async (type) => {
          // New accounts always answer the 8 questions before Tu cuenta.
          if (loadToken() && me) {
            await swayApi.setProfileType(type);
            setGate('taste');
            return;
          }
          saveToken('');
          setMe(null);
          setDraftType(type);
          setDraftAnswers([]);
          setGate('taste');
        }}
      />
    );
  }
  if (gate === 'taste' && me) return <AffinityQuiz onDone={continueOnboarding} />;
  if ((gate === 'taste' || (gate === 'join' && draftAnswers.length < 8)) && draftType) {
    return (
      <AffinityQuiz
        guestType={draftType}
        onGuestDone={(answers) => {
          if (answers.length < 8) return;
          setDraftAnswers(answers);
          setGate('join');
        }}
      />
    );
  }
  if (gate === 'join' && draftType && draftAnswers.length >= 8) {
    return (
      <Join
        profileType={draftType}
        answers={draftAnswers}
        onBack={() => { setDraftAnswers([]); setGate('taste'); }}
        onDone={enter}
      />
    );
  }
  if (gate === 'choose') {
    return (
      <div className="relative flex h-dvh flex-col justify-end overflow-hidden bg-black px-6 pb-12 text-white">
        <div className="pointer-events-none absolute inset-0"><SwayMural className="h-full w-full" /><div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/55 to-black" /></div>
        <p className="relative font-sway text-5xl">{me?.alias || 'SWAY'}</p>
        <p className="relative mt-2 text-sm text-white/65">Esta cuenta puede entrar de las dos maneras.</p>
        <button type="button" className="sway-clay relative mt-8 h-14 rounded-2xl" onClick={() => { setMode('user'); setGate('app'); }}>Entrar como usuario</button>
        <button type="button" className="sway-outline relative mt-3 h-14 rounded-2xl" onClick={() => { setMode('super'); setGate('app'); }}>Entrar como super usuario</button>
      </div>
    );
  }

  return (
    <div className="relative mx-auto h-dvh max-w-md overflow-hidden bg-black text-white">
      <div className="pointer-events-none absolute inset-0">
        <SwayMural className="h-full w-full opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/72 to-black/88" />
      </div>
      <main className="relative h-full overflow-y-auto">
        {chatId !== null && <Chat personId={chatId} mine={me!.id} onBack={() => setChatId(null)} />}
        {chatId === null && openId !== null && (
          <ProfileView
            id={openId}
            mode={mode}
            onBack={() => setOpenId(null)}
            viewer={me} onChat={() => setChatId(openId)}
          />
        )}
        {chatId === null && openId === null && tab === 'feed' && <Feed mode={mode} onOpen={setOpenId} />}
        {chatId === null && openId === null && tab === 'explore' && <Explore mode={mode} onOpen={setOpenId} />}
        {chatId === null && openId === null && tab === 'dual_profile' && me && (
          <ProfileView id={me.id} mode={mode} mine viewer={me} onSelf={setMe} onChat={() => undefined} />
        )}
      </main>
      {chatId === null && (
        <BottomNav
          activeTab={tab}
          setActiveTab={(next) => { setOpenId(null); setTab(next); }}
          onInicio={() => { setOpenId(null); setTab('feed'); }}
          onHome={() => { setOpenId(null); setTab('explore'); }}
          onNotify={() => setNotices(true)}
          onPropose={() => { setOpenId(null); setChatId(null); setSheet(true); }}
        />
      )}
      {notices && <Notices onClose={() => setNotices(false)} />}
      {sheet && me && <Compose mode={mode} person={me} onClose={() => setSheet(false)} onPosted={() => { setSheet(false); setTab('feed'); }} />}
      {error && <p className="sr-only">{error}</p>}
    </div>
  );
};

function Login({ onBack, onDone }: { onBack: () => void; onDone: (session: { token: string; profile: SwayPerson; canSuper: boolean }) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    try {
      onDone(await swayApi.login(email, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo entrar.');
    }
  };
  return (
    <div className="relative flex h-dvh flex-col bg-black px-6 py-8 text-white">
      <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
      <button type="button" onClick={onBack} className="relative text-sm text-[#c4a574]">Volver</button>
      <h1 className="relative mt-8 font-sway text-5xl">Entrar</h1>
      <p className="relative mt-2 text-sm text-white/60">Privado. Claro. Deseado.</p>
      <p className="relative mt-1 text-xs tracking-[0.22em] text-white/45">vr 103</p>
      <label className="relative mt-8 text-sm text-white/60">Correo</label>
      <input className="sway-field mt-1" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
      <label className="relative mt-4 text-sm text-white/60">Contraseña</label>
      <input className="sway-field mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
      {error && <p className="relative mt-3 text-sm text-[#d06a45]">{error}</p>}
      <button type="button" className="sway-clay relative mt-8 h-14 rounded-2xl" onClick={submit}>Entrar</button>
    </div>
  );
}

function ageMessage(value: string, missing: string) {
  if (!value.trim()) return missing;
  return parseAge(value).error || '';
}

function Join({ profileType, answers, onBack, onDone }: { profileType: ProfilePick; answers: number[]; onBack: () => void; onDone: (session: { token: string; profile: SwayPerson; canSuper: boolean }) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [alias, setAlias] = useState('');
  const [age, setAge] = useState('');
  const [error, setError] = useState('');
  const [field, setField] = useState('');
  const fail = (next: string, name: string) => { setError(next); setField(name); };
  const submit = async () => {
    if (alias.trim().length < 2) return fail('Escribe cómo quieres que te vean.', 'alias');
    const first = ageMessage(age, 'Escribe la edad.');
    if (first) return fail(first, 'age');
    const mail = parseEmail(email);
    if (mail.error) return fail(mail.error, 'email');
    if (password.length < 8) return fail(password ? 'La contraseña necesita 8 caracteres.' : 'Escribe una contraseña.', 'password');
    if (answers.length < 8) return fail('Completa las preguntas de afinidad antes de crear la cuenta.', '');
    try {
      onDone(await swayApi.signup({
        email: parseEmail(email).email,
        password,
        alias: alias.trim(),
        age: String(parseAge(age).years),
        profileType,
        answers,
      }));
    } catch (err) {
      const problem = err as Error & { field?: string };
      setError(problem.message || 'No se pudo crear.');
      setField(problem.field || '');
    }
  };
  const kind = profileType === 'pareja' ? 'Pareja' : profileType === 'mujer' ? 'Mujer' : 'Hombre';
  return (
    <div className="relative h-dvh overflow-y-auto bg-black px-6 py-8 text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64"><SwayMural className="h-full w-full" /><div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black" /></div>
      <button type="button" onClick={onBack} className="relative text-sm text-[#e7b5a4]">Volver</button>
      <h1 className="relative mt-8 font-sway text-5xl">Tu cuenta</h1>
      <p className="relative mt-2 text-sm text-white/60">{kind}. Bogotá. +18.</p>
      <div className="relative mt-6 space-y-3">
        <Field label="Nombre" value={alias} onChange={setAlias} bad={field === 'alias'} error={field === 'alias' ? error : ''} autoComplete="nickname" />
        <Field label="Edad" value={age} onChange={setAge} bad={field === 'age'} error={field === 'age' ? error : ''} inputMode="numeric" />
        <Field label="Correo" value={email} onChange={setEmail} bad={field === 'email'} error={field === 'email' ? error : ''} type="email" autoComplete="email" />
        <Field label="Contraseña" value={password} onChange={setPassword} bad={field === 'password'} error={field === 'password' ? error : ''} type="password" autoComplete="new-password" />
      </div>
      {error && !['alias', 'age', 'email', 'password'].includes(field) && <p className="relative mt-4 text-sm text-[#d06a45]">{error}</p>}
      <button type="button" className="sway-clay relative mt-6 h-14 w-full rounded-2xl" onClick={submit}>Continuar</button>
    </div>
  );
}

function WhoAreYou({ onBack: _onBack, onPick }: { onBack: () => void; onPick: (type: ProfilePick) => Promise<void> | void }) {
  const [picked, setPicked] = useState<ProfilePick | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const choose = (type: ProfilePick) => {
    if (busy) return;
    softVibrate();
    setPicked(type);
    setError('');
  };
  const confirm = async () => {
    if (!picked || busy) return;
    softVibrate();
    setBusy(true);
    try {
      await onPick(picked);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo continuar.');
    }
  };
  const hits: { id: ProfilePick; top: string; label: string }[] = [
    { id: 'hombre', top: '47.4%', label: 'Hombre' },
    { id: 'mujer', top: '56.5%', label: 'Mujer' },
    { id: 'pareja', top: '65.6%', label: 'Pareja' },
  ];
  return (
    <div className="relative mx-auto h-dvh min-h-[100svh] w-full max-w-md overflow-hidden bg-[#200308]">
      <img
        src="/sway-who-ref.jpg"
        alt=""
        width={576}
        height={1024}
        decoding="async"
        fetchPriority="high"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_85%_70%_at_8%_-4%,rgba(199,129,77,0.22)_0%,transparent_52%),radial-gradient(ellipse_90%_80%_at_50%_100%,rgba(0,0,0,0.35)_0%,transparent_55%)]" />
      {hits.map((hit) => {
        const on = picked === hit.id;
        return (
          <button
            key={hit.id}
            type="button"
            aria-label={hit.label}
            disabled={busy}
            onClick={() => choose(hit.id)}
            className={`absolute left-[25.5%] h-[6.8%] w-[49%] rounded-[0.35rem] transition-[box-shadow,border-color,background-color] duration-200 ${
              on
                ? 'border border-[#f3e6d4] bg-black/25 shadow-[0_0_0_1px_rgba(243,230,212,0.55)]'
                : 'border border-[#e8d5c0]/45 bg-black/10 shadow-[inset_0_0_0_1px_rgba(232,213,192,0.12)]'
            }`}
            style={{ top: hit.top }}
          />
        );
      })}
      {picked && (
        <button
          type="button"
          disabled={busy}
          onClick={confirm}
          className="absolute bottom-[11%] left-1/2 z-10 flex h-12 w-[56%] max-w-[16.5rem] -translate-x-1/2 items-center justify-center rounded-[0.45rem] border border-[#e8d5c0]/70 bg-black/45 font-sway text-[1.05rem] text-[#f3e6d4] transition-all duration-300"
          style={{ animation: 'swayRise 340ms ease-out' }}
        >
          Continuar
        </button>
      )}
      {error && (
        <p className="absolute inset-x-8 bottom-[5%] z-10 text-center text-sm text-[#e7b5a4]">{error}</p>
      )}
      <style>{`@keyframes swayRise{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}`}</style>
    </div>
  );
}

const HONESTY_KEY = 'sway_honesty_seen';

function honestySeen() {
  try {
    return sessionStorage.getItem(HONESTY_KEY) === '1';
  } catch {
    return false;
  }
}

function markHonestySeen() {
  try {
    sessionStorage.setItem(HONESTY_KEY, '1');
  } catch {
    /* ignore */
  }
}

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 6% -8%, rgba(200,133,78,0.48) 0%, rgba(122,42,40,0.24) 28%, transparent 58%), linear-gradient(180deg, #5a1a1c 0%, #3a0d12 28%, #23090a 62%, #140406 100%)';

function AffinityQuiz({ guestType, onDone, onGuestDone }: {
  guestType?: ProfilePick;
  onDone?: (profile: SwayPerson) => void;
  onGuestDone?: (answers: number[]) => void;
}) {
  const guest = Boolean(guestType);
  const [loading, setLoading] = useState(!guest);
  const [questions, setQuestions] = useState<{ index: number; id: string; prompt: string; options: string[] }[]>(() => {
    if (!guestType) return [];
    return questionsFor(guestType).map((item, index) => ({ index, id: item.id, prompt: item.prompt, options: [...item.options] }));
  });
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<'honesty' | 'ask' | 'leaving' | 'done'>(() => (guest && !honestySeen() ? 'honesty' : 'ask'));
  const [error, setError] = useState('');

  useEffect(() => {
    if (guest) {
      setLoading(false);
      return;
    }
    let live = true;
    swayApi.quiz().then(async (data) => {
      if (!live) return;
      setQuestions(data.questions);
      const answered = Object.keys(data.answers).map(Number).sort((a, b) => a - b);
      const next = Math.min(answered.length, Math.max(data.questions.length - 1, 0));
      setStep(data.done ? data.questions.length - 1 : next);
      if (data.done) {
        setPhase('done');
        const me = await swayApi.me();
        if (live) onDone?.(me.profile);
        return;
      }
      if (answered.length === 0 && !honestySeen()) setPhase('honesty');
      else setPhase('ask');
      setLoading(false);
    }).catch((err) => {
      if (!live) return;
      setError(err instanceof Error ? err.message : 'No se pudo cargar el test.');
      setLoading(false);
    });
    return () => { live = false; };
  }, [guest, onDone]);

  const beginQuiz = () => {
    softVibrate();
    markHonestySeen();
    setPhase('ask');
  };

  const total = questions.length || 8;
  const current = questions[step];
  const progress = total > 1 ? step / (total - 1) : 0;

  const select = async (optionIndex: number) => {
    if (busy || !current || phase !== 'ask') return;
    softVibrate();
    setPicked(optionIndex);
    setBusy(true);
    setError('');
    try {
      await new Promise((resolve) => setTimeout(resolve, 220));
      if (guest) {
        const nextAnswers = [...answers.slice(0, step), optionIndex];
        setAnswers(nextAnswers);
        if (nextAnswers.length >= total) {
          setPhase('done');
          await new Promise((resolve) => setTimeout(resolve, 900));
          onGuestDone?.(nextAnswers);
          return;
        }
        setPhase('leaving');
        await new Promise((resolve) => setTimeout(resolve, 320));
        setStep((value) => value + 1);
        setPicked(null);
        setPhase('ask');
        setBusy(false);
        return;
      }
      const result = await swayApi.answerQuiz(current.index, optionIndex);
      if (result.done) {
        setPhase('done');
        await new Promise((resolve) => setTimeout(resolve, 900));
        onDone?.(result.profile);
        return;
      }
      setPhase('leaving');
      await new Promise((resolve) => setTimeout(resolve, 320));
      setStep((value) => value + 1);
      setPicked(null);
      setPhase('ask');
      setBusy(false);
    } catch (err) {
      setBusy(false);
      setPicked(null);
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#200308] font-sway text-[#f3e6d4]/70">
        Cargando…
      </div>
    );
  }

  if (phase === 'honesty') {
    return (
      <div
        className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-8"
        style={{ background: quizBackdrop }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative flex flex-1 flex-col items-center justify-center px-2" style={{ animation: 'swayRise 420ms ease-out' }}>
          <p
            className="max-w-[17.5rem] text-center font-sway text-[clamp(1.55rem,6.2vw,1.85rem)] font-medium leading-[1.35] tracking-[0.01em] text-[#f3e6d4]"
            style={{ textShadow: '0 0 18px rgba(243,230,212,0.18)' }}
          >
            Responde con honestidad.
          </p>
          <p
            className="mt-5 max-w-[18.5rem] text-center font-sway text-[clamp(1.05rem,4.2vw,1.2rem)] font-medium leading-[1.45] tracking-[0.01em] text-[#f3e6d4]/88"
            style={{ textShadow: '0 0 14px rgba(243,230,212,0.12)' }}
          >
            Esto nos ayuda a mostrarte personas y parejas más afines a tu estilo.
          </p>
        </div>
        <button
          type="button"
          onClick={beginQuiz}
          className="relative mb-10 flex h-12 w-full max-w-[16.5rem] items-center justify-center self-center rounded-[0.45rem] border border-[#e8d5c0]/70 bg-black/45 font-sway text-[1.05rem] text-[#f3e6d4] transition-all duration-200"
        >
          Comenzar
        </button>
        <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div
        className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col items-center justify-center overflow-hidden px-8"
        style={{ background: quizBackdrop }}
      >
        <p className="font-sway text-3xl text-[#f3e6d4]" style={{ animation: 'swayFade 700ms ease' }}>Bloque completado</p>
        <style>{`@keyframes swayFade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>
    );
  }

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-7"
      style={{ background: quizBackdrop }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative pt-10 text-center">
        <p className="text-[0.72rem] tracking-[0.22em] text-[#d8c4a8]/85">PREGUNTA {step + 1} DE {total}</p>
        <div className="mx-auto mt-3 h-px w-[88%] overflow-hidden bg-[#cbb7a4]/25">
          <div className="h-full bg-[#e8d5c0]/70 transition-[width] duration-500 ease-out" style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </div>
      </div>

      <div
        key={current?.id || step}
        className={`relative mt-[11%] flex flex-1 flex-col items-center ${phase === 'leaving' ? 'opacity-0 translate-y-[-6px]' : 'opacity-100 translate-y-0'} transition-all duration-[340ms] ease-out`}
      >
        <h1
          className="max-w-[20rem] text-center font-sway text-[clamp(1.55rem,6.4vw,1.9rem)] font-medium leading-[1.25] tracking-[0.01em] text-[#f3e6d4]"
          style={{ textShadow: '0 0 18px rgba(243,230,212,0.18)' }}
        >
          {current?.prompt}
        </h1>
        <div className="mt-10 flex w-full flex-col items-center gap-3.5">
          {(current?.options || []).map((label, index) => {
            const on = picked === index;
            return (
              <button
                key={`${current?.id}-${label}`}
                type="button"
                disabled={busy}
                onClick={() => select(index)}
                className={`flex min-h-[3.2rem] w-[88%] max-w-[22rem] items-center justify-center rounded-[0.45rem] border px-4 py-3 text-center font-sway text-[0.98rem] leading-snug text-[#f3e6d4] transition-all duration-200 ${
                  on
                    ? 'border-[#f3e6d4]/95 bg-black/45 opacity-100 shadow-[0_0_0_1px_rgba(243,230,212,0.35)]'
                    : 'border-[#cbb7a4]/45 bg-black/30 opacity-90'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {error && <p className="mt-5 text-sm text-[#e7b5a4]">{error}</p>}
      </div>

      <p className="relative mb-8 mt-auto text-center text-[0.78rem] tracking-[0.08em] text-[#d8c4a8]/75">
        Bloque 1 • Afinidad de estilo
      </p>
    </div>
  );
}

function Field({ label, value, onChange, bad, error, type = 'text', inputMode, autoComplete }: { label: string; value: string; onChange: (value: string) => void; bad?: boolean; error?: string; type?: string; inputMode?: 'numeric' | 'email' | 'text'; autoComplete?: string }) {
  return (
    <label className="block text-sm text-white/60">
      {label}
      <input className={`sway-field mt-1 ${bad ? 'sway-bad' : ''}`} type={type} inputMode={inputMode} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} />
      {error && <span className="mt-1 block text-sm text-[#d06a45]">{error}</span>}
    </label>
  );
}

function Choice({ title, options, selected, onToggle }: { title: string; options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <div>
      <p className="text-sm text-white/55">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((item) => (
          <button key={item} type="button" onClick={() => onToggle(item)} className={`rounded-full border px-3 py-1.5 text-sm ${selected.includes(item) ? 'border-[#d06a45] bg-[#d06a45]/18 text-white' : 'border-white/15 text-white/70'}`}>{item}</button>
        ))}
      </div>
    </div>
  );
}

function kindOf(role: SwayPerson['role']) {
  return role === 'couple' ? 'Pareja' : role === 'solo_female' ? 'Mujer' : 'Hombre';
}

function Face({ person, size = 'h-16 w-16' }: { person: { alias: string; photo: string }; size?: string }) {
  const [ok, setOk] = useState(Boolean(person.photo));
  if (ok && person.photo) return <img src={person.photo} alt="" onError={() => setOk(false)} className={`sway-ring ${size} shrink-0 rounded-full object-cover`} />;
  return <span className={`sway-ring flex ${size} shrink-0 items-center justify-center rounded-full bg-[#3a241c] font-sway text-xl text-[#c4a574]`}>{person.alias.slice(0, 1)}</span>;
}

function Explore({ mode, onOpen }: { mode: Mode; onOpen: (id: number) => void }) {
  const [cityOnly, setCityOnly] = useState(true);
  const [role, setRole] = useState('');
  const [verified, setVerified] = useState(false);
  const [band, setBand] = useState('');
  const [style, setStyle] = useState('');
  const [people, setPeople] = useState<SwayPerson[]>([]);
  useEffect(() => {
    swayApi.people({ city: cityOnly ? 'Bogotá' : '', role, verified, band, style }, mode).then((data) => setPeople(data.people)).catch(() => setPeople([]));
  }, [cityOnly, role, verified, band, style, mode]);
  return (
    <div className="relative min-h-full pb-28">
      <div className="relative px-4 pt-5">
        <p className="font-sway text-5xl">SWAY</p>
        <span className="mt-3 block h-px w-24 bg-[#b15a3c]" />
        <h1 className="mt-5 font-sway text-4xl text-[#d06a45]">Explorar</h1>
        <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto">
          <Pill on={cityOnly} onClick={() => setCityOnly((value) => !value)}>{cityOnly ? 'Bogotá' : 'Colombia'}</Pill>
          <Pill on={role === 'couple'} onClick={() => setRole((value) => value === 'couple' ? '' : 'couple')}>Pareja</Pill>
          <Pill on={role === 'solo_male'} onClick={() => setRole((value) => value === 'solo_male' ? '' : 'solo_male')}>Hombre</Pill>
          <Pill on={role === 'solo_female'} onClick={() => setRole((value) => value === 'solo_female' ? '' : 'solo_female')}>Mujer</Pill>
          <Pill on={verified} onClick={() => setVerified((value) => !value)}>Verificados</Pill>
          {([['', 'Todas'], ['18-30', '18–30'], ['31-40', '31–40'], ['41', '41+']] as const).map(([id, label]) => (
            <Pill key={label} on={band === id} onClick={() => setBand(id)}>{label}</Pill>
          ))}
        </div>
        <div className="scrollbar-none mt-2 flex gap-2 overflow-x-auto pb-1">
          {PRACTICES.map((item) => <Pill key={item} on={style === item} onClick={() => setStyle((value) => value === item ? '' : item)}>{item}</Pill>)}
        </div>
        <div className="mt-4 space-y-3">
          {people.map((person) => <Card key={person.id} person={person} onOpen={() => onOpen(person.id)} />)}
        </div>
      </div>
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${on ? 'border-[#d06a45] bg-[#d06a45]/18 text-white' : 'border-white/15 text-white/70'}`}>{children}</button>;
}

function Card({ person, onOpen }: { person: SwayPerson; onOpen: () => void }) {
  const Kind = person.role === 'couple' ? Heart : person.role === 'solo_female' ? Venus : Mars;
  return (
    <button type="button" onClick={onOpen} className="w-full rounded-[28px] border border-white/12 bg-black/55 p-3 text-left">
      <div className="flex gap-3">
        <Face person={person} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xl leading-tight">{person.alias}</p>
              <Checks person={person} />
            </div>
            <p className="font-sway text-5xl leading-none text-[#d06a45]">{person.affinity}%</p>
          </div>
          <p className={`mt-1 flex items-center gap-1 text-sm ${person.role === 'couple' ? 'text-[#c4a574]' : 'text-white/80'}`}><Kind className="h-3.5 w-3.5" />{kindOf(person.role)}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-white/55"><MapPin className="h-3 w-3" />{person.city}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="sway-bar h-full" style={{ width: `${person.affinity}%` }} /></div>
          {person.because && <p className="mt-1 text-[11px] text-white/45">{person.because}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {person.styles.slice(0, 2).map((style) => <span key={style} className="rounded-full border border-white/20 px-2.5 py-1 text-[11px] text-white/75">{style}</span>)}
      </div>
    </button>
  );
}

function Checks({ person }: { person: Pick<SwayPerson, 'verifiedApp' | 'verifiedUsers'> }) {
  if (!person.verifiedApp && !person.verifiedUsers) return null;
  return (
    <span className="mt-1 inline-flex gap-2">
      {person.verifiedApp && <span className="inline-flex items-center gap-1 text-[11px] text-[#7eb6ff]"><BadgeCheck className="h-4 w-4" />App</span>}
      {person.verifiedUsers && <span className="inline-flex items-center gap-1 text-[11px] text-[#e08a62]"><BadgeCheck className="h-4 w-4" />Sala</span>}
    </span>
  );
}

function ProfileView({ id, mode, mine, viewer, onBack, onChat, onSelf }: { id: number; mode: Mode; mine?: boolean; viewer: SwayPerson | null; onBack?: () => void; onChat: () => void; onSelf?: (person: SwayPerson) => void }) {
  const [data, setData] = useState<{ profile: SwayPerson; posts: SwayPost[]; liked: SwayPost[]; chatOpen: boolean } | null>(null);
  const [panel, setPanel] = useState<'posts' | 'galeria' | 'gusta'>('posts');
  const [editing, setEditing] = useState(false);
  const load = () => swayApi.profile(id).then(setData);
  useEffect(() => { load().catch(() => setData(null)); }, [id]);
  if (!data) return <p className="p-6 text-sm text-white/50">Cargando.</p>;
  const person = data.profile;
  const age = person.ageMin === person.ageMax ? `${person.ageMin} años` : `Rango de edad ${person.ageMin}–${person.ageMax} años`;
  const liked = data.liked || [];
  return (
    <div className="relative px-5 pb-28 pt-5">
      <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-48" />
      {onBack && <button type="button" onClick={onBack} className="relative mb-4 text-sm text-[#c4a574]">Volver</button>}
      <div className="relative flex gap-4">
        <Face person={person} size="h-[6.5rem] w-[6.5rem]" />
        <div>
          <div className="flex items-start gap-1"><h1 className="font-sway text-4xl leading-none">{person.alias}</h1><Checks person={person} /></div>
          <p className="mt-2 text-sm text-white/70">{person.city} · {age}</p>
          <p className="mt-1 text-sm">Buscan: {person.seeks.join(', ') || 'alguien afín'}</p>
        </div>
      </div>
      <section className="relative mt-6 rounded-3xl border border-white/10 bg-black/40 p-4">
        {person.self ? (
          <>
            <p className="sway-kicker">Tu estilo</p>
            <p className="mt-3 text-sm leading-relaxed text-white/70">{person.reason}</p>
            <Declared person={person} />
          </>
        ) : (
          <>
            <p className="sway-kicker">Afinidad de estilo</p>
            <p className="mt-2 font-sway text-7xl leading-none text-[#d06a45]">{person.affinity}%</p>
            <p className="mt-3 text-sm leading-relaxed text-white/70">{person.reason}</p>
            <div className="mt-4 space-y-3">
              {person.bars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex items-center gap-3 text-sm text-white/80">
                    <span className="w-28">{bar.label}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="sway-bar block h-full" style={{ width: `${bar.value}%` }} /></span>
                    <span className="w-9 text-right">{bar.value}%</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/50">{bar.detail}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      {!mine && (
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <button type="button" disabled={!data.chatOpen} onClick={onChat} className="sway-outline flex h-12 items-center justify-center gap-2 rounded-2xl disabled:opacity-40"><Pencil className="h-4 w-4" />Mensaje</button>
          <button type="button" onClick={() => (person.following ? swayApi.unfollow(person.id) : swayApi.follow(person.id)).then((next) => setData({ ...data, profile: next.profile }))} className={`h-12 rounded-2xl border ${person.following ? 'border-[#d06a45] text-[#e7b5a4]' : 'sway-outline'}`}>{person.following ? 'Siguiendo' : 'Seguir'}</button>
        </div>
      )}
      <section className="relative mt-4 rounded-3xl border border-white/10 bg-black/35 p-4 text-sm leading-relaxed text-white/70">
        <p className="sway-kicker">Verificación</p>
        <p className="mt-3"><span className="text-[#7eb6ff]">Azul, la app.</span> {person.verifiedApp ? 'SWAY revisó que la cuenta es real.' : 'Esta cuenta todavía espera la revisión de la app.'}</p>
        <p className="mt-2"><span className="text-[#e08a62]">Naranja, la sala.</span> {person.verificationNote.includes('Naranja: ') ? person.verificationNote.split('Naranja: ')[1] : 'Aparece cuando alguien con el chulo azul sigue este perfil y confirma el trato.'}</p>
        {!mine && person.following && viewer?.verifiedApp && !person.vouched && <button type="button" className="sway-outline mt-3 h-10 rounded-2xl px-4 text-sm" onClick={() => swayApi.vouch(person.id).then((next) => setData({ ...data, profile: next.profile }))}>Confirmar el trato</button>}
        {!mine && person.vouched && <p className="mt-3 text-[#e7b5a4]">Ya confirmaste el trato.</p>}
      </section>
      {!mine && !data.chatOpen && <p className="relative mt-2 text-xs text-white/45">El chat espera que los dos estén activos y que alguno tenga la verificación azul.</p>}
      {mode === 'super' && <button type="button" className="relative mt-3 text-sm text-[#d06a45]" onClick={() => setEditing((value) => !value)}>Editar este perfil</button>}
      {editing && viewer && <Editor person={person} viewer={viewer} onSaved={(next) => { setData({ ...data, profile: next }); if (mine) onSelf?.(next); setEditing(false); }} />}
      <p className="relative mt-5 text-sm leading-relaxed text-white/75">{person.bio}</p>
      <div className="relative mt-5 flex gap-4 border-b border-white/10 text-sm">
        {([['posts', 'Posts'], ['galeria', 'Galería'], ['gusta', 'Me gusta']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setPanel(id)} className={`pb-2 ${panel === id ? 'border-b border-[#d06a45] text-white' : 'text-white/45'}`}>{label}</button>
        ))}
      </div>
      {panel === 'posts' && <div className="relative mt-4 space-y-3">{data.posts.map((post) => <PostCard key={post.id} post={post} onChange={(next) => setData({ ...data, posts: data.posts.map((item) => item.id === next.id ? next : item) })} />)}{data.posts.length === 0 && <p className="text-sm text-white/45">Todavía no hay posts.</p>}</div>}
      {panel === 'galeria' && (
        <div className="relative mt-4">
          {person.galleryOpen ? (
            <div className="grid grid-cols-3 gap-2">{person.gallery.map((item) => <img key={item.id} src={item.url} alt="" className="h-28 w-full rounded-2xl object-cover" />)}{person.gallery.length === 0 && <p className="text-sm text-white/45">La galería está vacía.</p>}</div>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/15 bg-black/35 px-4 py-8 text-center">
              <p className="font-sway text-3xl">Galería privada</p>
              <p className="mt-2 text-sm text-white/60">Se abre cuando los dos se siguen.</p>
              {person.galleryCount > 0 && <p className="mt-2 text-sm text-[#d06a45]">{person.galleryCount} fotos esperando.</p>}
            </div>
          )}
        </div>
      )}
      {panel === 'gusta' && <div className="relative mt-4 space-y-3">{liked.map((post) => <p key={post.id} className="text-sm leading-relaxed text-white/75">{post.body}</p>)}{liked.length === 0 && <p className="text-sm text-white/45">Todavía no marcó me gusta.</p>}</div>}
    </div>
  );
}

function Declared({ person }: { person: SwayPerson }) {
  const groups = [
    ['Qué haces', person.styles],
    ['A quién buscas', person.seeks],
    ['Qué acuerdas', person.limits],
    ['Qué te gusta', person.interests]
  ] as const;
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-white/60">{bondLabel(person.bond)}. La sala lee esto. El porcentaje aparece en el perfil de otra persona.</p>
      {groups.map(([label, items]) => (
        <div key={label}>
          <p className="text-xs text-white/45">{label}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {items.length === 0 && <span className="text-sm text-white/40">Sin declarar</span>}
            {items.map((item) => <span key={item} className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-white/80">{item}</span>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Editor({ person, viewer, onSaved }: { person: SwayPerson; viewer: SwayPerson; onSaved: (person: SwayPerson) => void }) {
  const [alias, setAlias] = useState(person.alias);
  const [bio, setBio] = useState(person.bio);
  const [styles, setStyles] = useState(person.styles);
  const [seeks, setSeeks] = useState(person.seeks);
  const [limits, setLimits] = useState(person.limits);
  const [interests, setInterests] = useState(person.interests);
  const [bond, setBond] = useState(person.bond);
  const [verifiedApp, setVerifiedApp] = useState(person.verifiedApp);
  const [verifiedUsers, setVerifiedUsers] = useState(person.verifiedUsers);
  const [active, setActive] = useState(person.active);
  const toggle = (list: string[], value: string, setList: (next: string[]) => void) => setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const preview = viewer.id === person.id ? null : readAffinity(tasteOf(viewer), { role: person.role, seeks, styles, bond, limits, interests });
  const save = async () => {
    const result = await swayApi.saveProfile(person.id, { alias, bio, styles, seeks, limits, interests, bond, verifiedApp, verifiedUsers, active });
    onSaved(result.profile);
  };
  return (
    <div className="relative mt-4 space-y-3 rounded-3xl border border-[#d06a45]/40 bg-black/50 p-4">
      <p className="sway-kicker">Super usuario</p>
      <input className="sway-field" value={alias} onChange={(event) => setAlias(event.target.value)} />
      <textarea className="sway-field h-24 py-2" value={bio} onChange={(event) => setBio(event.target.value)} />
      <Choice title="Buscan" options={['Pareja', 'Hombre', 'Mujer']} selected={seeks} onToggle={(value) => toggle(seeks, value, setSeeks)} />
      <Choice title="Prácticas" options={[...PRACTICES]} selected={styles} onToggle={(value) => toggle(styles, value, setStyles)} />
      <Choice title="Relación" options={BONDS.map((item) => item.label)} selected={[bondLabel(bond)]} onToggle={(label) => setBond(BONDS.find((item) => item.label === label)?.id || bond)} />
      <Choice title="Acuerdos" options={[...LIMITS]} selected={limits} onToggle={(value) => toggle(limits, value, setLimits)} />
      <Choice title="Intereses" options={[...INTERESTS]} selected={interests} onToggle={(value) => toggle(interests, value, setInterests)} />
      {preview && <p className="text-sm text-[#d06a45]">Con este cambio, la afinidad contigo queda en {preview.score}%.</p>}
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedApp} onChange={(event) => setVerifiedApp(event.target.checked)} />Verificación azul, la de la app</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedUsers} onChange={(event) => setVerifiedUsers(event.target.checked)} />Verificación naranja, la de la sala</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />Perfil activo</label>
      <button type="button" className="sway-clay h-11 w-full rounded-2xl" onClick={save}>Guardar</button>
    </div>
  );
}

function Feed({ mode, onOpen }: { mode: Mode; onOpen: (id: number) => void }) {
  const [tab, setTab] = useState<'para-ti' | 'seguidos' | 'eventos'>('para-ti');
  const [posts, setPosts] = useState<SwayPost[]>([]);
  const [events, setEvents] = useState<SwayEvent[]>([]);
  const [strip, setStrip] = useState<SwayPerson[]>([]);
  const [draft, setDraft] = useState('');
  const load = () => swayApi.feed(tab, mode).then((data) => { setPosts(data.posts || []); setEvents(data.events || []); });
  useEffect(() => { load().catch(() => undefined); }, [tab, mode]);
  useEffect(() => { swayApi.strip().then((data) => setStrip(data.people)).catch(() => undefined); }, []);
  const publish = async () => {
    if (draft.trim().length < 2) return;
    await swayApi.post(draft.trim().slice(0, 240));
    setDraft('');
    if (tab !== 'para-ti') setTab('para-ti');
    else load();
  };
  return (
    <div className="px-5 pb-28 pt-6">
      <p className="sway-kicker">Cerca de tu estilo</p>
      <h1 className="mt-2 font-sway text-4xl text-[#d06a45]">Inicio</h1>
      <p className="mt-2 text-sm text-white/55">Para ti junta a quien sigues y a quien pasa de 70%. El resto está en Explorar.</p>
      <div className="scrollbar-none mt-4 flex gap-3 overflow-x-auto pb-1">
        {strip.map((person) => (
          <button key={person.id} type="button" onClick={() => onOpen(person.id)} className="w-[4.6rem] shrink-0 rounded-3xl border border-white/10 bg-black/40 px-2 py-3 text-center">
            <Face person={person} size="mx-auto h-14 w-14" />
            <p className="mt-2 truncate text-[11px]">{person.alias.split(' ')[0]}</p>
            <p className="font-sway text-2xl leading-none text-[#d06a45]">{person.affinity}%</p>
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        {([['para-ti', 'Para ti'], ['seguidos', 'Seguidos'], ['eventos', 'Eventos']] as const).map(([id, label]) => (
          <Pill key={id} on={tab === id} onClick={() => setTab(id)}>{label}</Pill>
        ))}
      </div>
      {tab !== 'eventos' && (
        <div className="mt-4 flex gap-2">
          <input className="sway-field" maxLength={240} placeholder="Un post, 240 caracteres" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="button" className="sway-clay rounded-xl px-4 text-sm" onClick={publish}>Publicar</button>
        </div>
      )}
      <div className="mt-4 space-y-3">
        {tab === 'eventos' && events.map((event) => (
          <article key={event.id} className="rounded-3xl border border-white/10 bg-black/40 p-4">
            <p className="font-sway text-3xl">{event.title}</p>
            <p className="mt-1 text-sm text-[#e7b5a4]">{event.host}</p>
            <p className="mt-2 text-sm text-white/70">{event.day} · {event.city}</p>
            <p className="mt-1 text-sm text-white/55">{event.audience} · {event.spots} lugares</p>
            <p className="mt-2 text-xs text-white/45">La dirección no se publica. La decide quien abre la casa.</p>
            {event.mine ? <p className="mt-2 text-sm text-white/70">{event.asks} {event.asks === 1 ? 'persona pidió' : 'personas pidieron'} lugar.</p> : (
              <button type="button" className="sway-outline mt-3 h-10 rounded-2xl px-4 text-sm" onClick={() => swayApi.askEvent(event.id).then(() => load())}>{event.asked ? 'Lugar pedido' : 'Pedir lugar'}</button>
            )}
          </article>
        ))}
        {tab === 'eventos' && events.length === 0 && <p className="text-sm text-white/50">Todavía no hay casa abierta. Una pareja o una mujer puede crear el evento desde el botón naranja.</p>}
        {tab !== 'eventos' && posts.map((post) => <PostCard key={post.id} post={post} onChange={(next) => setPosts((list) => list.map((item) => item.id === next.id ? next : item))} onOpen={() => onOpen(post.author.id)} />)}
        {tab !== 'eventos' && posts.length === 0 && <p className="text-sm text-white/50">{tab === 'seguidos' ? 'Cuando sigas a alguien, sus posts llegan aquí.' : 'Nadie cerca de tu estilo ha escrito todavía.'}</p>}
      </div>
    </div>
  );
}

function PostCard({ post, onChange, onOpen }: { post: SwayPost; onChange: (post: SwayPost) => void; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const react = (kind: 'like' | 'dislike') => swayApi.react(post.id, kind).then((data) => onChange(data.post));
  const send = async () => {
    if (!text.trim()) return;
    const data = await swayApi.comment(post.id, text.trim());
    onChange(data.post);
    setText('');
  };
  return (
    <article className="rounded-3xl border border-white/10 border-l-[#b15a3c] bg-black/45 p-4 border-l-2">
      <button type="button" onClick={onOpen} className="flex items-center gap-3 text-left">
        <Face person={post.author} size="h-10 w-10" />
        <span>
          <span className="block">{post.author.alias}</span>
          {post.author.affinity !== null && <span className="text-xs text-[#d06a45]">afinidad {post.author.affinity}%</span>}
        </span>
      </button>
      <p className="mt-3 text-sm leading-relaxed text-white/80">{post.body}</p>
      <div className="mt-3 flex gap-4 text-sm text-white/70">
        <button type="button" onClick={() => react('like')} className={post.mine === 'like' ? 'text-[#d06a45]' : ''}><ThumbsUp className="mr-1 inline h-4 w-4" />{post.likes}</button>
        <button type="button" onClick={() => react('dislike')} className={post.mine === 'dislike' ? 'text-[#d06a45]' : ''}><ThumbsDown className="mr-1 inline h-4 w-4" />{post.dislikes}</button>
        <button type="button" onClick={() => setOpen((value) => !value)}><MessageCircle className="mr-1 inline h-4 w-4" />{post.comments.length}</button>
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          {post.comments.map((comment) => <p key={comment.id} className="text-sm text-white/70"><span className="text-white">{comment.alias}. </span>{comment.body}</p>)}
          <div className="flex gap-2">
            <input className="sway-field" value={text} onChange={(event) => setText(event.target.value)} placeholder="Comentario" />
            <button type="button" className="text-sm text-[#d06a45]" onClick={send}>Enviar</button>
          </div>
        </div>
      )}
    </article>
  );
}

function Chat({ personId, mine, onBack }: { personId: number; mine: number; onBack: () => void }) {
  const [lines, setLines] = useState<{ id: number; senderId: number; body: string; at?: string }[]>([]);
  const [alias, setAlias] = useState('');
  const [photo, setPhoto] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const load = () => swayApi.messages(personId).then((data) => { setLines(data.messages); setAlias(data.alias); setPhoto(data.photo); }).catch((err) => setError(err instanceof Error ? err.message : 'Cerrado.'));
  useEffect(() => { load(); }, [personId]);
  const send = async () => {
    const body = text.trim().slice(0, 280);
    if (!body) return;
    await swayApi.send(personId, body);
    setText('');
    load();
  };
  return (
    <div className="flex h-full flex-col bg-black/45">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <button type="button" onClick={onBack} className="text-sm text-[#e7b5a4]">Volver</button>
        <Face person={{ alias, photo }} size="h-10 w-10" />
        <div>
          <p className="font-sway text-2xl leading-none">{alias}</p>
          <p className="mt-1 text-[11px] text-white/45">Conversación de a uno · 280 caracteres</p>
        </div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {error && <p className="text-sm text-[#d06a45]">{error}</p>}
        {!error && lines.length === 0 && <p className="text-sm text-white/50">Escribe poco y claro.</p>}
        {lines.map((line) => (
          <p key={line.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${line.senderId === mine ? 'sway-clay ml-auto' : 'border border-white/15 bg-black/40'}`}>{line.body}</p>
        ))}
      </div>
      {!error && (
        <form className="border-t border-white/10 p-3" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <div className="flex gap-2">
            <input className="sway-field" maxLength={280} value={text} onChange={(event) => setText(event.target.value)} placeholder="Mensaje" />
            <button className="sway-clay rounded-xl px-4">Enviar</button>
          </div>
          <p className="mt-1 text-right text-[11px] text-white/40">{text.length}/280</p>
        </form>
      )}
    </div>
  );
}

function Compose({ person, mode, onClose, onPosted }: { person: SwayPerson; mode: Mode; onClose: () => void; onPosted: () => void }) {
  const canHost = person.role !== 'solo_male' || mode === 'super';
  const [event, setEvent] = useState(false);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');
  const [audience, setAudience] = useState('Todos');
  const [spots, setSpots] = useState('8');
  const [note, setNote] = useState('');
  const create = async () => {
    try {
      await swayApi.createEvent({ title, day, audience, spots: Number(spots) || 8 }, mode);
      onPosted();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo crear.');
    }
  };
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end bg-black/70">
      <div className="rounded-t-3xl border border-white/10 bg-[#100d0c] px-5 pb-8 pt-5">
        <div className="flex items-center justify-between">
          <h2 className="font-sway text-4xl text-[#d06a45]">{event ? 'La casa' : 'Publicar'}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-white/15 p-2"><X className="h-4 w-4" /></button>
        </div>
        {!event && (
          <div className="mt-4 space-y-3">
            <button type="button" className="sway-clay h-12 w-full rounded-2xl" onClick={onPosted}>Escribir en Inicio</button>
            {canHost ? <button type="button" className="sway-outline h-12 w-full rounded-2xl" onClick={() => setEvent(true)}>Crear un evento</button> : <p className="text-sm text-white/55">Un hombre solo no abre la casa. Puede pedir lugar en un evento.</p>}
          </div>
        )}
        {event && (
          <div className="mt-4 space-y-3">
            <Field label="Nombre" value={title} onChange={setTitle} />
            <Field label="Día y hora" value={day} onChange={setDay} />
            <Choice title="Quién puede llegar" options={['Parejas', 'Mujeres', 'Todos']} selected={[audience]} onToggle={setAudience} />
            <Field label="Lugares" value={spots} onChange={setSpots} inputMode="numeric" />
            <p className="text-xs text-white/45">La dirección no se publica. Quien pide lugar espera tu respuesta.</p>
            {note && <p className="text-sm text-[#d06a45]">{note}</p>}
            <button type="button" className="sway-clay h-12 w-full rounded-2xl" onClick={create}>Abrir la casa</button>
          </div>
        )}
      </div>
    </div>
  );
}

function Notices({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<{ id: string; alias: string; photo: string; text: string }[]>([]);
  useEffect(() => { swayApi.notices().then((data) => setItems(data.notices)).catch(() => setItems([])); }, []);
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-black">
      <div className="flex items-center justify-between px-4 pt-4">
        <h2 className="font-sway text-4xl text-[#d06a45]">Notificaciones</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-white/15 p-2"><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-4 space-y-3 overflow-y-auto px-4 pb-8">
        {items.length === 0 && <p className="text-sm text-white/55">Todavía no llega nada.</p>}
        {items.map((item) => (
          <article key={item.id} className="flex gap-3 rounded-3xl border border-white/10 p-3">
            <Face person={item} size="h-12 w-12" />
            <p className="text-sm"><span className="block">{item.alias}</span><span className="text-white/70">{item.text}</span></p>
          </article>
        ))}
      </div>
    </div>
  );
}
