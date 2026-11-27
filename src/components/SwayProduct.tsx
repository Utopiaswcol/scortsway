import React, { useEffect, useState } from 'react';
import { BadgeCheck, Heart, MapPin, Mars, MessageCircle, Pencil, ThumbsDown, ThumbsUp, Venus, X } from 'lucide-react';
import { BottomNav, type MainAppTab } from './BottomNav';
import { SwayCover, SwayMural } from './SwayCover';
import { loadToken, saveToken, swayApi, type SwayPerson, type SwayPost } from '../sway/client';

type Gate = 'cover' | 'login' | 'join' | 'choose' | 'app';
type Mode = 'user' | 'super';

const AXES = ['Intercambio', 'Integrantes', 'Participación', 'Vínculo', 'Acuerdos'];
const STYLES = ['Full Swap', 'Soft Swap', 'Tríos', 'Voyeur', 'BDSM', 'Cena'];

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
      <div className="flex h-dvh flex-col justify-end bg-black px-6 pb-12 text-white">
        <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-64" />
        <p className="font-sway text-5xl">Javier</p>
        <p className="mt-2 text-sm text-white/65">Esta cuenta puede entrar de las dos maneras.</p>
        <button type="button" className="sway-clay mt-8 h-14 rounded-2xl" onClick={() => { setMode('user'); setGate('app'); }}>Entrar como usuario</button>
        <button type="button" className="mt-3 h-14 rounded-2xl border border-white/25" onClick={() => { setMode('super'); setGate('app'); }}>Entrar como super usuario</button>
      </div>
    );
  }

  return (
    <div className="mx-auto h-dvh max-w-md overflow-hidden bg-black text-white">
      <main className="h-full overflow-y-auto">
        {chatId !== null && <Chat personId={chatId} mine={me!.id} onBack={() => setChatId(null)} />}
        {chatId === null && openId !== null && (
          <ProfileView
            id={openId}
            mode={mode}
            onBack={() => setOpenId(null)}
            onChat={() => setChatId(openId)}
          />
        )}
        {chatId === null && openId === null && tab === 'feed' && <Feed onOpen={setOpenId} />}
        {chatId === null && openId === null && tab === 'explore' && <Explore onOpen={setOpenId} />}
        {chatId === null && openId === null && tab === 'dual_profile' && me && (
          <ProfileView id={me.id} mode={mode} mine onChat={() => undefined} />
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

function Join({ onBack, onDone }: { onBack: () => void; onDone: (session: { token: string; profile: SwayPerson; canSuper: boolean }) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [alias, setAlias] = useState('');
  const [role, setRole] = useState<'solo_male' | 'solo_female' | 'couple'>('solo_male');
  const [age, setAge] = useState('');
  const [styles, setStyles] = useState<string[]>([]);
  const [error, setError] = useState('');
  const toggle = (value: string) => setStyles((list) => list.includes(value) ? list.filter((item) => item !== value) : list.length >= 3 ? list : [...list, value]);
  const submit = async () => {
    try {
      onDone(await swayApi.signup({ email, password, alias, role, age: Number(age), city: 'Bogotá', seeks: ['Pareja'], styles }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear.');
    }
  };
  return (
    <div className="relative h-dvh overflow-y-auto bg-black px-6 py-8 text-white">
      <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
      <button type="button" onClick={onBack} className="relative text-sm text-[#c4a574]">Volver</button>
      <h1 className="relative mt-6 font-sway text-5xl">Crear cuenta</h1>
      <p className="relative mt-2 text-sm text-white/60">Bogotá es el primer cuarto. +18.</p>
      <div className="relative mt-6 flex gap-2">
        {([['solo_male', 'Hombre'], ['solo_female', 'Mujer'], ['couple', 'Pareja']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setRole(id)} className={`h-11 flex-1 rounded-full border text-sm ${role === id ? 'border-[#d06a45] bg-[#d06a45]/18' : 'border-white/15 text-white/70'}`}>{label}</button>
        ))}
      </div>
      <input className="sway-field relative mt-4" placeholder="Nombre" value={alias} onChange={(event) => setAlias(event.target.value)} />
      <input className="sway-field relative mt-3" placeholder="Edad" inputMode="numeric" value={age} onChange={(event) => setAge(event.target.value)} />
      <input className="sway-field relative mt-3" placeholder="Correo" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input className="sway-field relative mt-3" placeholder="Contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <div className="relative mt-4 flex flex-wrap gap-2">
        {STYLES.map((item) => (
          <button key={item} type="button" onClick={() => toggle(item)} className={`rounded-full border px-3 py-1.5 text-sm ${styles.includes(item) ? 'border-[#d06a45] bg-[#d06a45]/18' : 'border-white/15 text-white/70'}`}>{item}</button>
        ))}
      </div>
      {error && <p className="relative mt-3 text-sm text-[#d06a45]">{error}</p>}
      <button type="button" className="sway-clay relative mt-6 h-14 w-full rounded-2xl" onClick={submit}>Crear cuenta</button>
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

function Explore({ onOpen }: { onOpen: (id: number) => void }) {
  const [cityOnly, setCityOnly] = useState(true);
  const [role, setRole] = useState('');
  const [verified, setVerified] = useState(false);
  const [people, setPeople] = useState<SwayPerson[]>([]);
  useEffect(() => {
    swayApi.people({ city: cityOnly ? 'Bogotá' : '', role, verified }).then((data) => setPeople(data.people)).catch(() => setPeople([]));
  }, [cityOnly, role, verified]);
  return (
    <div className="relative min-h-full pb-28">
      <div className="pointer-events-none absolute inset-0"><SwayMural className="h-full w-full opacity-40" /><div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/75 to-black" /></div>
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
    <span className="mt-1 inline-flex gap-1">
      {person.verifiedApp && <BadgeCheck className="h-4 w-4 text-[#3b82f6]" />}
      {person.verifiedUsers && <BadgeCheck className="h-4 w-4 text-[#d06a45]" />}
    </span>
  );
}

function ProfileView({ id, mode, mine, onBack, onChat }: { id: number; mode: Mode; mine?: boolean; onBack?: () => void; onChat: () => void }) {
  const [data, setData] = useState<{ profile: SwayPerson; posts: SwayPost[]; chatOpen: boolean } | null>(null);
  const [panel, setPanel] = useState<'posts' | 'galeria' | 'gusta'>('posts');
  const [editing, setEditing] = useState(false);
  const load = () => swayApi.profile(id).then(setData);
  useEffect(() => { load().catch(() => setData(null)); }, [id]);
  if (!data) return <p className="p-6 text-sm text-white/50">Cargando.</p>;
  const person = data.profile;
  const age = person.ageMin === person.ageMax ? `${person.ageMin} años` : `Rango de edad ${person.ageMin}–${person.ageMax} años`;
  const liked = data.posts.filter((post) => post.mine === 'like');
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
      <section className="relative mt-6 rounded-3xl border border-white/10 p-4">
        <p className="sway-kicker">Afinidad de estilo</p>
        <p className="mt-2 font-sway text-7xl leading-none text-[#d06a45]">{person.affinity}%</p>
        <div className="mt-4 space-y-2">
          {AXES.map((label, index) => (
            <div key={label} className="flex items-center gap-3 text-sm text-white/70">
              <span className="w-28">{label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="sway-bar block h-full" style={{ width: `${person.axes[index] || 0}%` }} /></span>
              <span className="w-9 text-right">{person.axes[index] || 0}%</span>
            </div>
          ))}
        </div>
      </section>
      {!mine && (
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <button type="button" disabled={!data.chatOpen} onClick={onChat} className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 disabled:opacity-40"><Pencil className="h-4 w-4" />Mensaje</button>
          <button type="button" onClick={() => (person.following ? swayApi.unfollow(person.id) : swayApi.follow(person.id)).then((next) => setData({ ...data, profile: next.profile }))} className={`h-12 rounded-2xl ${person.following ? 'bg-white text-black' : 'border border-white/25'}`}>{person.following ? 'Siguiendo' : 'Seguir'}</button>
        </div>
      )}
      {!mine && !data.chatOpen && <p className="relative mt-2 text-xs text-white/45">El chat espera que los dos estén activos y que alguno tenga la verificación azul.</p>}
      {mode === 'super' && <button type="button" className="relative mt-3 text-sm text-[#d06a45]" onClick={() => setEditing((value) => !value)}>Editar este perfil</button>}
      {editing && <Editor person={person} onSaved={(next) => { setData({ ...data, profile: next }); setEditing(false); }} />}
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
            <div className="grid grid-cols-3 gap-2">{person.gallery.map((item) => <img key={item.id} src={item.url} alt="" className="h-24 w-full rounded-2xl object-cover" />)}{person.gallery.length === 0 && <p className="text-sm text-white/45">La galería está vacía.</p>}</div>
          ) : <p className="text-sm text-white/60">La galería se abre cuando los dos se siguen.</p>}
        </div>
      )}
      {panel === 'gusta' && <div className="relative mt-4 space-y-3">{liked.map((post) => <p key={post.id} className="text-sm text-white/75">{post.body}</p>)}{liked.length === 0 && <p className="text-sm text-white/45">Todavía no marcó me gusta.</p>}</div>}
    </div>
  );
}

function Editor({ person, onSaved }: { person: SwayPerson; onSaved: (person: SwayPerson) => void }) {
  const [alias, setAlias] = useState(person.alias);
  const [bio, setBio] = useState(person.bio);
  const [affinity, setAffinity] = useState(String(person.affinity));
  const [verifiedApp, setVerifiedApp] = useState(person.verifiedApp);
  const [verifiedUsers, setVerifiedUsers] = useState(person.verifiedUsers);
  const [active, setActive] = useState(person.active);
  const save = async () => {
    const result = await swayApi.saveProfile(person.id, { alias, bio, affinity: Number(affinity), verifiedApp, verifiedUsers, active });
    onSaved(result.profile);
  };
  return (
    <div className="relative mt-4 space-y-2 rounded-3xl border border-[#d06a45]/40 p-4">
      <p className="sway-kicker">Super usuario</p>
      <input className="sway-field" value={alias} onChange={(event) => setAlias(event.target.value)} />
      <textarea className="sway-field h-24 py-2" value={bio} onChange={(event) => setBio(event.target.value)} />
      <input className="sway-field" inputMode="numeric" value={affinity} onChange={(event) => setAffinity(event.target.value)} />
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedApp} onChange={(event) => setVerifiedApp(event.target.checked)} />Verificación azul</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedUsers} onChange={(event) => setVerifiedUsers(event.target.checked)} />Verificación naranja</label>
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
      <h1 className="font-sway text-4xl text-[#d06a45]">Inicio</h1>
      <div className="scrollbar-none mt-4 flex gap-3 overflow-x-auto">
        {strip.map((person) => (
          <button key={person.id} type="button" onClick={() => onOpen(person.id)} className="w-20 shrink-0 text-center">
            <Face person={person} size="mx-auto h-16 w-16" />
            <p className="mt-1 truncate text-[11px]">{person.alias.split(' ')[0]}</p>
            <p className="font-sway text-lg leading-none text-[#d06a45]">{person.affinity}%</p>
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
          <button type="button" className="sway-clay rounded-xl px-4" onClick={publish}>Publicar</button>
        </div>
      )}
      <div className="mt-4 space-y-3">
        {tab === 'eventos' && events.map((event) => (
          <article key={event.id} className="rounded-3xl border border-white/10 p-4">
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
    <article className="rounded-3xl border border-white/10 p-4">
      <button type="button" onClick={onOpen} className="flex items-center gap-3 text-left">
        <Face person={post.author} size="h-10 w-10" />
        <span>
          <span className="block">{post.author.alias}</span>
          <span className="font-sway text-lg text-[#d06a45]">{post.author.affinity}%</span>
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
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const load = () => swayApi.messages(personId).then((data) => setLines(data.messages)).catch((err) => setError(err instanceof Error ? err.message : 'Cerrado.'));
  useEffect(() => { load(); }, [personId]);
  const send = async () => {
    if (!text.trim()) return;
    await swayApi.send(personId, text.trim());
    setText('');
    load();
  };
  return (
    <div className="flex h-full flex-col">
      <button type="button" onClick={onBack} className="px-4 py-3 text-left text-sm text-[#c4a574]">Volver</button>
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
