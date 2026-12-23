import React, { useEffect, useState } from 'react';
import { ExternalLink, HeartPulse, Megaphone, PiggyBank, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { swayApi, type SwayEducationPost } from '../sway/client';
import { EDUCATION_AREAS, EDUCATION_AREA_LABELS, type EducationArea } from '../sway/services';

const AREA_ICONS: Record<EducationArea, typeof ShieldCheck> = {
  seguridad: ShieldCheck,
  marketing: Megaphone,
  finanzas: PiggyBank,
  bienestar: HeartPulse,
};

/** Educación: guías para creadoras (seguridad, marketing, finanzas, bienestar). El super usuario publica y oculta. */
export function EducationSection({ bell, canManage = false }: { bell?: React.ReactNode; canManage?: boolean }) {
  const [posts, setPosts] = useState<SwayEducationPost[] | null>(null);
  const [error, setError] = useState('');
  const [area, setArea] = useState<EducationArea | 'todas'>('todas');
  const [openId, setOpenId] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    swayApi.education()
      .then((data) => setPosts(data.posts))
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'No se pudo cargar Educación.');
        setPosts([]);
      });
  }, []);

  const remove = async (id: number) => {
    if (!window.confirm('¿Ocultar esta guía para las creadoras?')) return;
    try {
      await swayApi.removeEducation(id);
      setPosts((current) => (current || []).filter((post) => post.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo ocultar.');
    }
  };

  const visible = (posts || []).filter((post) => area === 'todas' || post.area === area);

  return (
    <div className="px-5 pb-28 pt-6 md:pb-12 phl:px-6 phl:pb-8 phl:pt-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/70">PARA CREADORAS</p>
          <h1 className="mt-2 font-sway text-[2.55rem] leading-none tracking-[0.02em] text-[#f3ebe3] phl:mt-1 phl:text-[1.7rem]">Educación</h1>
          <p className="mt-2 text-sm text-[#f3ebe3]/48 phl:mt-1 phl:text-[0.78rem]">Guías cortas para trabajar segura, crecer y cuidarte.</p>
        </div>
        {bell}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 phl:mt-3">
        {(['todas', ...EDUCATION_AREAS] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setArea(id)}
            className={`sway-chip px-3 py-1 text-[0.74rem] ${area === id ? 'sway-chip-on' : ''}`}
          >
            {id === 'todas' ? 'Todas' : EDUCATION_AREA_LABELS[id]}
          </button>
        ))}
      </div>

      {canManage && (
        composing ? (
          <EducationComposer
            initialArea={area === 'todas' ? 'seguridad' : area}
            onCancel={() => setComposing(false)}
            onSaved={(post) => {
              setPosts((current) => [...(current || []), post]);
              setComposing(false);
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setComposing(true)}
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[0.7rem] border border-dashed border-[#C17A4A]/55 text-[0.82rem] text-[#f0c9a6]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.8} />
            Admin: publicar guía
          </button>
        )
      )}

      <div className="mt-4 space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
        {posts === null && <p className="text-sm text-[#f3ebe3]/42 md:col-span-full">Cargando…</p>}
        {error && <p className="text-sm text-[#e0b08a] md:col-span-full">{error}</p>}
        {posts !== null && !error && visible.length === 0 && (
          <p className="sway-card rounded-[1.1rem] px-5 py-8 text-center text-sm text-[#f3ebe3]/48 md:col-span-full">Todavía no hay guías en esta área.</p>
        )}
        {visible.map((post) => {
          const Icon = AREA_ICONS[post.area] || ShieldCheck;
          const expanded = openId === post.id;
          return (
            <article key={post.id} className="sway-model-card rounded-[0.9rem] px-4 py-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.6rem] border border-[#C17A4A]/40 bg-[#C17A4A]/10">
                  <Icon className="h-[1.1rem] w-[1.1rem] text-[#C17A4A]" strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">{EDUCATION_AREA_LABELS[post.area].toUpperCase()}</p>
                  <h2 className="mt-1 text-[1rem] font-medium leading-snug text-[#f3ebe3]">{post.title}</h2>
                  <p className="mt-1.5 text-[0.82rem] leading-relaxed text-[#f3ebe3]/60">{post.summary}</p>
                </div>
              </div>
              {expanded && post.body && (
                <p className="mt-3 whitespace-pre-line rounded-[0.6rem] border border-[#b0947a]/18 bg-[#16120f]/80 px-3 py-2.5 text-[0.8rem] leading-relaxed text-[#f3ebe3]/70">
                  {post.body}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                {post.url && (
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-[0.6rem] bg-[#C17A4A] px-3 text-[0.78rem] font-medium text-[#16110d]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Abrir enlace
                  </a>
                )}
                {post.body && (
                  <button
                    type="button"
                    onClick={() => setOpenId(expanded ? null : post.id)}
                    className="inline-flex h-9 items-center rounded-[0.6rem] border border-[#C17A4A]/50 px-3 text-[0.78rem] text-[#f0c9a6]"
                  >
                    {expanded ? 'Cerrar' : 'Leer'}
                  </button>
                )}
                {canManage && (
                  <button
                    type="button"
                    onClick={() => void remove(post.id)}
                    className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-[0.6rem] border border-[#b0947a]/30 px-3 text-[0.74rem] text-[#f3ebe3]/55"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Ocultar
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** Super: nueva guía con enlace externo (https) y/o contenido interno. */
function EducationComposer({
  initialArea,
  onCancel,
  onSaved,
}: {
  initialArea: EducationArea;
  onCancel: () => void;
  onSaved: (post: SwayEducationPost) => void;
}) {
  const [area, setArea] = useState<EducationArea>(initialArea);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [url, setUrl] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const save = async () => {
    if (busy) return;
    if (!url.trim() && !body.trim()) {
      setNote('Agrega un enlace o el contenido de la guía.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.addEducation({ area, title, summary, url, body });
      onSaved(result.post);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo publicar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-[0.85rem] border border-[#C17A4A]/45 bg-[#16120f]/90 px-4 py-3.5">
      <p className="text-[0.66rem] tracking-[0.14em] text-[#C17A4A]">NUEVA GUÍA</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {EDUCATION_AREAS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setArea(id)}
            className={`sway-chip px-3 py-1 text-[0.74rem] ${area === id ? 'sway-chip-on' : ''}`}
          >
            {EDUCATION_AREA_LABELS[id]}
          </button>
        ))}
      </div>
      <input className="sway-field mt-3" maxLength={120} placeholder="Título" value={title} onChange={(event) => setTitle(event.target.value)} />
      <input className="sway-field mt-2" maxLength={280} placeholder="Resumen corto" value={summary} onChange={(event) => setSummary(event.target.value)} />
      <input className="sway-field mt-2" maxLength={500} placeholder="Enlace (https://…) opcional" value={url} onChange={(event) => setUrl(event.target.value)} />
      <textarea
        className="sway-field mt-2 h-24 py-2"
        maxLength={8000}
        placeholder="Contenido de la guía (opcional si hay enlace)"
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="h-10 flex-1 rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
        >
          {busy ? 'Publicando…' : 'Publicar'}
        </button>
        <button type="button" onClick={onCancel} className="h-10 rounded-[0.7rem] border border-[#b0947a]/30 px-4 text-sm text-[#f3ebe3]/60">
          Cancelar
        </button>
      </div>
    </div>
  );
}
