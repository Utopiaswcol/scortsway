import React, { useEffect, useState } from 'react';
import { BadgeCheck, Heart, MapPin, Mars, MessageCircle, Pencil, ThumbsDown, ThumbsUp, Venus, X } from 'lucide-react';
import { BottomNav, type MainAppTab } from './BottomNav';
import { SwayCover, SwayMural } from './SwayCover';
import { loadToken, saveToken, swayApi, type SwayPerson, type SwayPost } from '../sway/client';
import { BONDS, INTERESTS, LIMITS, PRACTICES, bondLabel, readAffinity, type Taste } from '../sway/affinity';

type Gate = 'cover' | 'login' | 'join' | 'choose' | 'app';
type Mode = 'user' | 'super';

function tasteOf(person: Pick<SwayPerson, 'role' | 'seeks' | 'styles' | 'bond' | 'limits' | 'interests'>): Taste {
  return { role: person.role, seeks: person.seeks, styles: person.styles, bond: person.bond, limits: person.limits, interests: person.interests };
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
  const [error, setError] = useState('');

  useEffect(() => {
    const token = loadToken();
    if (!token) return;
    swayApi.me().then((data) => {
      setMe(data.profile);
      setCanSuper(data.canSuper);
      setGate(data.canSuper ? 'choose' : 'app');
    }).catch(() => saveToken(''));
  }, []);

  const enter = (session: { token: string; profile: SwayPerson; canSuper: boolean }) => {
    saveToken(session.token);
    setMe(session.profile);
    setCanSuper(session.canSuper);
    setError('');
    setGate(session.canSuper ? 'choose' : 'app');
  };

  if (gate === 'cover') return <SwayCover onCreate={() => setGate('join')} onEnter={() => setGate('login')} />;
  if (gate === 'login') return <Login onBack={() => setGate('cover')} onDone={enter} />;
  if (gate === 'join') return <Join onBack={() => setGate('cover')} onDone={enter} />;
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
        {chatId === null && openId === null && tab === 'feed' && <Feed onOpen={setOpenId} />}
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
          onPropose={() => { setOpenId(null); setChatId(null); setTab('feed'); }}
        />
      )}
      {notices && <Notices onClose={() => setNotices(false)} />}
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
      <label className="relative mt-8 text-sm text-white/60">Correo</label>
      <input className="sway-field mt-1" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
      <label className="relative mt-4 text-sm text-white/60">Contraseña</label>
      <input className="sway-field mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
      {error && <p className="relative mt-3 text-sm text-[#d06a45]">{error}</p>}
      <button type="button" className="sway-clay relative mt-8 h-14 rounded-2xl" onClick={submit}>Entrar</button>
    </div>
  );
}

function ageError(value: string, missing: string) {
  const text = value.trim();
  if (!text) return missing;
  if (!/^\d+$/.test(text)) return 'La edad va en números, por ejemplo 34.';
  const years = Number(text);
  if (years < 18) return 'En SWAY se entra desde los 18.';
  if (years > 80) return 'Escribe una edad entre 18 y 80.';
  return '';
}

function Join({ onBack, onDone }: { onBack: () => void; onDone: (session: { token: string; profile: SwayPerson; canSuper: boolean }) => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [alias, setAlias] = useState('');
  const [role, setRole] = useState<'solo_male' | 'solo_female' | 'couple'>('solo_male');
  const [age, setAge] = useState('');
  const [ageMax, setAgeMax] = useState('');
  const [styles, setStyles] = useState<string[]>([]);
  const [seeks, setSeeks] = useState<string[]>([]);
  const [limits, setLimits] = useState<string[]>(['Preservativo', 'Derecho a parar']);
  const [interests, setInterests] = useState<string[]>([]);
  const [bond, setBond] = useState('solo_selectivo');
  const [error, setError] = useState('');
  const [field, setField] = useState('');
  const toggle = (list: string[], value: string, setList: (next: string[]) => void) => setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const fail = (next: string, name: string) => { setError(next); setField(name); };
  const continueStep = () => {
    if (alias.trim().length < 2) return fail('Escribe cómo quieres que te vean.', 'alias');
    const first = ageError(age, 'Escribe la edad.');
    if (first) return fail(first, 'age');
    if (role === 'couple') {
      const second = ageError(ageMax, 'En una pareja escribe las dos edades.');
      if (second) return fail(second, 'ageMax');
    }
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return fail('Revisa el correo. Tiene que verse como nombre@correo.com.', 'email');
    if (password.length < 8) return fail(password ? 'La contraseña necesita 8 caracteres.' : 'Escribe una contraseña.', 'password');
    setError('');
    setField('');
    setBond(role === 'couple' ? 'pareja_que_juega' : bond === 'pareja_que_juega' ? 'solo_selectivo' : bond);
    setStep(2);
  };
  const submit = async () => {
    if (styles.length === 0) return fail('Elige al menos una práctica. Así la afinidad tiene de dónde salir.', 'styles');
    if (seeks.length === 0) return fail('Elige a quién buscas.', 'seeks');
    try {
      onDone(await swayApi.signup({ email: email.trim().toLowerCase(), password, alias: alias.trim(), role, age: age.trim(), ageMax: ageMax.trim(), seeks, styles, bond, limits, interests }));
    } catch (err) {
      const problem = err as Error & { field?: string };
      setError(problem.message || 'No se pudo crear.');
      setField(problem.field || '');
    }
  };
  return (
    <div className="relative h-dvh overflow-y-auto bg-black px-6 py-8 text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64"><SwayMural className="h-full w-full" /><div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black" /></div>
      <button type="button" onClick={step === 2 ? () => setStep(1) : onBack} className="relative text-sm text-[#e7b5a4]">Volver</button>
      <p className="relative mt-6 text-xs tracking-[0.18em] text-white/45">PASO {step} DE 2</p>
      <h1 className="relative mt-2 font-sway text-5xl">{step === 1 ? 'Crear cuenta' : 'Tu estilo'}</h1>
      <p className="relative mt-2 text-sm text-white/60">{step === 1 ? 'Bogotá es el primer cuarto. +18.' : 'Con esto se calcula la afinidad. No es un número al azar.'}</p>
      {step === 1 && (
        <div className="relative mt-6 space-y-3">
          <div className="flex gap-2">
            {([['solo_male', 'Hombre'], ['solo_female', 'Mujer'], ['couple', 'Pareja']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setRole(id)} className={`h-11 flex-1 rounded-full border text-sm ${role === id ? 'border-[#d06a45] bg-[#d06a45]/18 text-white' : 'border-white/15 text-white/70'}`}>{label}</button>
            ))}
          </div>
          <Field label="Nombre" value={alias} onChange={setAlias} bad={field === 'alias'} autoComplete="nickname" />
          <Field label={role === 'couple' ? 'Tu edad' : 'Edad'} value={age} onChange={setAge} bad={field === 'age'} inputMode="numeric" />
          {role === 'couple' && <Field label="Edad de la otra persona" value={ageMax} onChange={setAgeMax} bad={field === 'ageMax'} inputMode="numeric" />}
          <Field label="Correo" value={email} onChange={setEmail} bad={field === 'email'} type="email" autoComplete="email" />
          <Field label="Contraseña" value={password} onChange={setPassword} bad={field === 'password'} type="password" autoComplete="new-password" />
        </div>
      )}
      {step === 2 && (
        <div className="relative mt-6 space-y-5">
          <Choice title="Buscan" options={['Pareja', 'Hombre', 'Mujer']} selected={seeks} onToggle={(value) => toggle(seeks, value, setSeeks)} />
          <Choice title="Prácticas" options={[...PRACTICES]} selected={styles} onToggle={(value) => toggle(styles, value, setStyles)} />
          <Choice title="Cómo se relacionan" options={BONDS.map((item) => item.label)} selected={[bondLabel(bond)]} onToggle={(label) => setBond(BONDS.find((item) => item.label === label)?.id || bond)} />
          <Choice title="Acuerdos" options={[...LIMITS]} selected={limits} onToggle={(value) => toggle(limits, value, setLimits)} />
          <Choice title="Intereses" options={[...INTERESTS]} selected={interests} onToggle={(value) => toggle(interests, value, setInterests)} />
        </div>
      )}
      {error && <p className="relative mt-4 text-sm text-[#d06a45]">{error}</p>}
      <button type="button" className="sway-clay relative mt-6 h-14 w-full rounded-2xl" onClick={step === 1 ? continueStep : submit}>{step === 1 ? 'Continuar' : 'Crear cuenta'}</button>
    </div>
  );
}

function Field({ label, value, onChange, bad, type = 'text', inputMode, autoComplete }: { label: string; value: string; onChange: (value: string) => void; bad?: boolean; type?: string; inputMode?: 'numeric' | 'email' | 'text'; autoComplete?: string }) {
  return (
    <label className="block text-sm text-white/60">
      {label}
      <input className={`sway-field mt-1 ${bad ? 'sway-bad' : ''}`} type={type} inputMode={inputMode} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} />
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
  const [people, setPeople] = useState<SwayPerson[]>([]);
  useEffect(() => {
    swayApi.people({ city: cityOnly ? 'Bogotá' : '', role, verified }, mode).then((data) => setPeople(data.people)).catch(() => setPeople([]));
  }, [cityOnly, role, verified, mode]);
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
            <div className="mt-4 space-y-2">
              {person.bars.map((bar) => (
                <div key={bar.label} className="flex items-center gap-3 text-sm text-white/70">
                  <span className="w-24">{bar.label}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="sway-bar block h-full" style={{ width: `${bar.value}%` }} /></span>
                  <span className="w-9 text-right">{bar.value}%</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      {person.verificationNote && <p className="relative mt-3 text-xs leading-relaxed text-white/55">{person.verificationNote}</p>}
      {!mine && (
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <button type="button" disabled={!data.chatOpen} onClick={onChat} className="sway-outline flex h-12 items-center justify-center gap-2 rounded-2xl disabled:opacity-40"><Pencil className="h-4 w-4" />Mensaje</button>
          <button type="button" onClick={() => (person.following ? swayApi.unfollow(person.id) : swayApi.follow(person.id)).then((next) => setData({ ...data, profile: next.profile }))} className={`h-12 rounded-2xl ${person.following ? 'bg-white text-black' : 'sway-outline'}`}>{person.following ? 'Siguiendo' : 'Seguir'}</button>
        </div>
      )}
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
    ['Prácticas', person.styles],
    ['Relación', [bondLabel(person.bond), ...person.seeks.map((item) => `busca ${item}`)]],
    ['Acuerdos', person.limits],
    ['Intereses', person.interests]
  ] as const;
  return (
    <div className="mt-4 space-y-3">
      {groups.map(([label, items]) => (
        <div key={label}>
          <p className="text-xs text-white/45">{label}</p>
          <p className="mt-1 text-sm text-white/80">{items.length ? items.join(' · ') : 'Sin declarar'}</p>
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

function Feed({ onOpen }: { onOpen: (id: number) => void }) {
  const [tab, setTab] = useState<'general' | 'seguidos' | 'eventos'>('general');
  const [posts, setPosts] = useState<SwayPost[]>([]);
  const [events, setEvents] = useState<{ id: number; title: string; day: string; city: string; audience: string; spots: number; host: string }[]>([]);
  const [strip, setStrip] = useState<SwayPerson[]>([]);
  const [draft, setDraft] = useState('');
  const load = () => swayApi.feed(tab).then((data) => { setPosts(data.posts || []); setEvents(data.events || []); });
  useEffect(() => { load().catch(() => undefined); }, [tab]);
  useEffect(() => { swayApi.strip().then((data) => setStrip(data.people)).catch(() => undefined); }, []);
  const publish = async () => {
    if (draft.trim().length < 2) return;
    await swayApi.post(draft.trim());
    setDraft('');
    setTab('general');
    load();
  };
  return (
    <div className="px-4 pb-28 pt-5">
      <p className="sway-kicker">Cerca de tu estilo</p>
      <h1 className="mt-2 font-sway text-4xl text-[#d06a45]">Inicio</h1>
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
        {([['general', 'General'], ['seguidos', 'Seguidos'], ['eventos', 'Eventos']] as const).map(([id, label]) => (
          <Pill key={id} on={tab === id} onClick={() => setTab(id)}>{label}</Pill>
        ))}
      </div>
      {tab !== 'eventos' && (
        <div className="mt-4 flex gap-2">
          <input className="sway-field" placeholder="Un post" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="button" className="sway-clay rounded-xl px-4 text-sm" onClick={publish}>Publicar</button>
        </div>
      )}
      <div className="mt-4 space-y-3">
        {tab === 'eventos' && events.map((event) => (
          <article key={event.id} className="rounded-3xl border border-white/10 bg-black/40 p-4">
            <p className="font-sway text-3xl">{event.title}</p>
            <p className="mt-1 text-sm text-[#c4a574]">{event.host}</p>
            <p className="mt-2 text-sm text-white/70">{event.day} · {event.city}</p>
            <p className="mt-1 text-sm text-white/55">{event.audience} · {event.spots} lugares</p>
          </article>
        ))}
        {tab !== 'eventos' && posts.map((post) => <PostCard key={post.id} post={post} onChange={(next) => setPosts((list) => list.map((item) => item.id === next.id ? next : item))} onOpen={() => onOpen(post.author.id)} />)}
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
  const [lines, setLines] = useState<{ id: number; senderId: number; body: string }[]>([]);
  const [alias, setAlias] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const load = () => swayApi.messages(personId).then((data) => { setLines(data.messages); setAlias(data.alias); }).catch((err) => setError(err instanceof Error ? err.message : 'Cerrado.'));
  useEffect(() => { load(); }, [personId]);
  const send = async () => {
    if (!text.trim()) return;
    await swayApi.send(personId, text.trim());
    setText('');
    load();
  };
  return (
    <div className="flex h-full flex-col bg-black/35">
      <div className="flex items-center gap-4 px-4 py-3">
        <button type="button" onClick={onBack} className="text-sm text-[#e7b5a4]">Volver</button>
        <p className="font-sway text-2xl">{alias}</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4">
        {error && <p className="text-sm text-[#d06a45]">{error}</p>}
        {lines.map((line) => <p key={line.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${line.senderId === mine ? 'sway-clay ml-auto' : 'border border-white/15'}`}>{line.body}</p>)}
      </div>
      {!error && (
        <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <input className="sway-field" value={text} onChange={(event) => setText(event.target.value)} placeholder="Mensaje" />
          <button className="sway-clay rounded-xl px-4">Enviar</button>
        </form>
      )}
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
