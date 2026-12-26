import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, MessageCircle, Sparkles, X } from 'lucide-react';
import { swayApi, type SwayPerson } from '../sway/client';

export type UniqueServiceId = 'rasca' | 'solo' | 'novia' | 'abrazos';

const OPTIONS: { id: UniqueServiceId; label: string; hint: string; soon?: boolean; icon: React.ReactNode }[] = [
  { id: 'rasca', label: 'Ráscame la espalda', hint: 'Acompañantes con este servicio aprobado', icon: <NailsHandsIcon className="h-5 w-5" /> },
  { id: 'solo', label: 'Solo conversar', hint: 'Compañía para charlar, sin otros servicios', icon: <MessageCircle className="h-5 w-5" strokeWidth={1.8} /> },
  { id: 'novia', label: 'Novia por un día', hint: 'Experiencia con precio y descripción', icon: <Heart className="h-5 w-5" strokeWidth={1.8} /> },
  { id: 'abrazos', label: 'Solo abrazos y compañía', hint: 'Disponible muy pronto', soon: true, icon: <Sparkles className="h-5 w-5" strokeWidth={1.8} /> },
];

export function UniqueServicesFlow({
  open,
  mode,
  onClose,
  onOpenPerson,
}: {
  open: boolean;
  mode: 'user' | 'super';
  onClose: () => void;
  onOpenPerson: (id: number) => void;
}) {
  const [phase, setPhase] = useState<'video' | 'menu' | 'list'>('video');
  const [picked, setPicked] = useState<UniqueServiceId | null>(null);
  const [people, setPeople] = useState<SwayPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [videoMissing, setVideoMissing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhase('video');
    setPicked(null);
    setPeople([]);
    setVideoMissing(false);
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'list' || !picked || picked === 'abrazos') return;
    let live = true;
    setLoading(true);
    swayApi
      .people({ explore: true, kind: 'acompanante', usePrefs: false, unico: picked }, mode)
      .then((data) => {
        if (!live) return;
        setPeople(data.people.filter((person) => person.profileKind === 'acompanante'));
      })
      .catch(() => {
        if (live) setPeople([]);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [open, phase, picked, mode]);

  if (!open) return null;

  const closeVideo = () => setPhase('menu');

  const view = (
    <div className="fixed inset-0 z-[70] bg-[#0c0c0c] text-[#f3ebe3]">
      {phase === 'video' ? (
        <div className="relative flex h-full flex-col">
          <button
            type="button"
            onClick={closeVideo}
            aria-label="Cerrar"
            className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#C17A4A]/40 bg-black/55 text-[#f3ebe3]"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex flex-1 items-center justify-center px-4 pt-14">
            {videoMissing ? (
              <div className="max-w-sm text-center">
                <p className="font-sway text-[1.8rem] text-[#f6e6d8]">Ráscame la espalda</p>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-[#f3ebe3]/75">
                  Un servicio cercano y relajante. El video se activará aquí en cuanto esté publicado.
                </p>
              </div>
            ) : (
              <video
                src="/servicios/rasca.mp4"
                className="max-h-[72dvh] w-full max-w-lg rounded-[0.9rem] bg-black"
                controls
                playsInline
                autoPlay
                onError={() => setVideoMissing(true)}
              />
            )}
          </div>
          <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
            <button type="button" onClick={closeVideo} className="sway-btn sway-btn-primary h-12 w-full text-base font-medium">
              Continuar
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex h-full w-full max-w-lg flex-col px-5 pb-6 pt-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[0.72rem] tracking-[0.16em] text-[#C17A4A]">SERVICIOS ÚNICOS</p>
              <h2 className="mt-1 font-sway text-[1.85rem] leading-tight">
                {phase === 'list' && picked ? OPTIONS.find((item) => item.id === picked)?.label : 'Elige un servicio'}
              </h2>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#b0947a]/30 text-[#f3ebe3]/80">
              <X className="h-5 w-5" />
            </button>
          </div>

          {phase === 'menu' && (
            <div className="mt-5 space-y-2.5">
              {OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.soon}
                  onClick={() => {
                    if (item.soon) return;
                    setPicked(item.id);
                    setPhase('list');
                  }}
                  className="flex w-full items-center gap-3 rounded-[0.9rem] border border-[#C17A4A]/28 bg-[#16120f] px-4 py-3.5 text-left disabled:opacity-55"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C17A4A]/35 text-[#C17A4A]">{item.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[1.02rem] text-[#f3ebe3]">{item.label}</span>
                    <span className="mt-0.5 block text-[0.8rem] text-[#f3ebe3]/62">{item.hint}</span>
                  </span>
                  {item.soon && (
                    <span className="rounded-full border border-[#C17A4A]/40 px-2 py-0.5 text-[0.68rem] tracking-[0.08em] text-[#e0b08a]">Próximamente</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {phase === 'list' && (
            <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
              <button type="button" onClick={() => setPhase('menu')} className="mb-3 text-sm text-[#C17A4A]">
                Volver a servicios
              </button>
              {loading && <p className="text-sm text-[#f3ebe3]/65">Buscando acompañantes…</p>}
              {!loading && people.length === 0 && (
                <p className="rounded-[0.85rem] border border-[#b0947a]/20 bg-[#16120f] px-4 py-6 text-center text-[0.92rem] text-[#f3ebe3]/72">
                  Todavía no hay acompañantes con este servicio activo.
                </p>
              )}
              <div className="space-y-2.5">
                {people.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onOpenPerson(person.id)}
                    className="flex w-full items-center gap-3 rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f] px-3 py-2.5 text-left"
                  >
                    {person.photo ? (
                      <img src={person.photo} alt="" className="h-14 w-14 rounded-[0.7rem] object-cover" />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-[0.7rem] bg-[#1c1816] text-[#C17A4A]">{person.alias.slice(0, 1)}</span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-sway text-[1.15rem]">{person.alias}</span>
                      <span className="block truncate text-[0.78rem] text-[#f3ebe3]/62">{person.city || 'Colombia'}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(view, document.body) : view;
}

function NailsHandsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <path d="M8.2 18.4c-.4-3.2.4-6.6 1.5-8.7.4-.8 1.6-.7 1.8.2l.8 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12.4 14.2c.2-2.6.7-5.2 1.4-6.8.4-.8 1.6-.6 1.7.3l.4 5.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16.2 13.2c.3-2.4.9-4.8 1.6-6.3.4-.8 1.6-.6 1.7.3l.2 5.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M19.8 14.1c.5-2 .9-3.8 1.6-5 .4-.7 1.5-.5 1.6.4l.2 4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.6 18.8c.3 4.2 2.8 7.4 7.2 7.6 4.6.2 8.2-2.4 8.8-6.6.3-2.2-.6-3.8-2.2-4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.2 9.2c.1-.7.8-1.1 1.4-.8" stroke="#f3d2b4" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M14.2 6.8c.1-.7.8-1.1 1.4-.8" stroke="#f3d2b4" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M18.2 6.2c.1-.7.8-1.1 1.4-.8" stroke="#f3d2b4" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M21.8 8.6c.1-.7.8-1 1.3-.7" stroke="#f3d2b4" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function UniqueServicesFab({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Servicios únicos"
      title="Servicios únicos"
      className="fixed bottom-[5.35rem] left-3 z-[45] flex h-12 w-12 items-center justify-center rounded-full border border-[#e0b08a]/80 bg-[#C17A4A]/45 text-[#f6e6d8] shadow-[0_8px_22px_rgba(193,122,74,0.4)] backdrop-blur-md transition-transform active:scale-95 md:bottom-6 md:left-[18.5rem]"
    >
      <NailsHandsIcon className="h-7 w-7" />
    </button>
  );
}
