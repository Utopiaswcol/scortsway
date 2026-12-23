import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Hand, ShieldCheck, X } from 'lucide-react';
import { swayApi, type SwayPerson } from '../sway/client';
import {
  RASCA_DESC_MAX,
  RASCA_DESC_MIN,
  RASCA_LABEL,
  RASCA_PHOTOS_MAX,
  RASCA_PHOTOS_MIN,
  RASCA_POSITIONING,
  RASCA_PRICE_MAX,
  RASCA_QUESTIONS,
  RASCA_SAFETY_GUIDE,
  RASCA_SERVICE_BLURB,
  RASCA_STATUS_LABELS,
  RASCA_VIDEO_MAX_MB,
  RASCA_VISITOR_SAFETY,
  parseRascaStatus,
  rascaDescriptionReady,
  rascaPriceLabel,
  type RascaStatus,
} from '../sway/rasca';

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

function readAsData(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function compressPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    if (file.size > 25 * 1024 * 1024) {
      reject(new Error('La foto es demasiado pesada. Elige una más liviana.'));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const maxEdge = 1200;
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo preparar la foto.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.82, 0.7, 0.58, 0.45]) {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= 2_400_000) {
            resolve(dataUrl);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.38));
      } catch {
        reject(new Error('No se pudo preparar la foto. Prueba JPEG o PNG.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo abrir la imagen. Usa JPEG o PNG.'));
    };
    img.src = objectUrl;
  });
}

/** Insignia de tarjeta: solo modelos aceptadas. */
export function RascaBadge() {
  return (
    <span
      title="Aceptada para Ráscame la espalda"
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[0.3rem] border border-[#C17A4A]/70 bg-[#C17A4A]/22 px-1.5 py-0.5 text-[0.58rem] font-medium tracking-[0.03em] text-[#f6dcc4]"
    >
      <Hand className="h-2.5 w-2.5" strokeWidth={2} aria-hidden />
      {RASCA_LABEL}
    </span>
  );
}

/** Caja destacada en la tarjeta de Explorar. */
export function RascaOfferBox({ compact = false, price }: { compact?: boolean; price?: number }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-[0.55rem] border border-[#C17A4A]/70 bg-gradient-to-r from-[#C17A4A]/25 to-[#C17A4A]/8 ${
        compact ? 'mt-2 px-2 py-1.5' : 'px-3 py-2.5'
      }`}
    >
      <Hand className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 text-[#f0c9a6]`} strokeWidth={1.7} />
      <span className="min-w-0">
        <span className={`block font-medium leading-tight text-[#f6dcc4] ${compact ? 'text-[0.72rem]' : 'text-[0.86rem]'}`}>{RASCA_LABEL}</span>
        <span className={`block leading-snug text-[#e8eef6]/55 ${compact ? 'text-[0.6rem]' : 'text-[0.7rem]'}`}>
          {price ? `Servicio aceptado · ${rascaPriceLabel(price)}` : 'Servicio aceptado · cuidado e higiene'}
        </span>
      </span>
    </div>
  );
}

export function RascaOfferButton({
  person,
  viewer,
  mine,
  chatOpen,
  onChat,
  ContactActions,
}: {
  person: SwayPerson;
  viewer: SwayPerson | null;
  mine: boolean;
  chatOpen: boolean;
  onChat: () => void;
  ContactActions: React.ComponentType<{
    person: SwayPerson;
    viewer: SwayPerson | null;
    chatOpen: boolean;
    onChat: () => void;
  }>;
}) {
  const [open, setOpen] = useState(false);
  const modal = open ? (
    <RascaOfferModal
      person={person}
      viewer={viewer}
      mine={mine}
      chatOpen={chatOpen}
      onChat={() => {
        setOpen(false);
        onChat();
      }}
      onClose={() => setOpen(false)}
      ContactActions={ContactActions}
    />
  ) : null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative z-10 mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[0.8rem] border border-[#C17A4A] bg-[#C17A4A]/25 text-[0.95rem] font-medium text-[#f6dcc4] shadow-[0_10px_24px_rgba(193,122,74,0.22)] transition-colors hover:bg-[#C17A4A]/35"
      >
        <Hand className="h-4 w-4" strokeWidth={1.8} />
        {RASCA_LABEL}
      </button>
      {typeof document !== 'undefined' && modal ? createPortal(modal, document.body) : modal}
    </>
  );
}

function RascaOfferModal({
  person,
  viewer,
  mine,
  chatOpen,
  onChat,
  onClose,
  ContactActions,
}: {
  person: SwayPerson;
  viewer: SwayPerson | null;
  mine: boolean;
  chatOpen: boolean;
  onChat: () => void;
  onClose: () => void;
  ContactActions: React.ComponentType<{
    person: SwayPerson;
    viewer: SwayPerson | null;
    chatOpen: boolean;
    onChat: () => void;
  }>;
}) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[3px]" role="dialog" aria-modal="true" aria-labelledby="rasca-offer-title">
      <div className="max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-[1.15rem] border border-[#C17A4A]/40 bg-[#16120f] px-5 py-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.64rem] tracking-[0.16em] text-[#C17A4A]">SERVICIO EXCLUSIVO</p>
            <p id="rasca-offer-title" className="mt-1 font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">{RASCA_LABEL}</p>
            <p className="mt-1 text-[0.76rem] text-[#e8eef6]/52">{person.alias}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/25 p-2 text-[#e8eef6]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-[0.84rem] leading-relaxed text-[#e8eef6]/74">{RASCA_POSITIONING}</p>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-[0.4rem] border border-[#C17A4A]/55 bg-[#C17A4A]/15 px-2 py-1 text-[0.68rem] text-[#f0c9a6]">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
          Aceptada para este servicio
        </div>
        <div className="mt-3.5 rounded-[0.8rem] border border-[#C17A4A]/30 bg-[#C17A4A]/10 px-3.5 py-3">
          <p className="text-[0.62rem] tracking-[0.14em] text-[#C17A4A]/80">PRECIO</p>
          <p className="mt-1 font-sway text-[1.4rem] leading-none text-[#f0c9a6]">{rascaPriceLabel(person.rascaPrice)}</p>
        </div>
        <div className="mt-3.5">
          <p className="text-[0.62rem] tracking-[0.14em] text-[#e8eef6]/45">CÓMO LO OFRECE</p>
          <p className="mt-1.5 whitespace-pre-line text-[0.9rem] leading-relaxed text-[#e8eef6]/82">{person.rascaDescription || RASCA_SERVICE_BLURB}</p>
        </div>
        <div className="mt-3.5 rounded-[0.8rem] border border-[#b0947a]/18 bg-[#1c1816] px-3.5 py-3">
          <p className="text-[0.62rem] tracking-[0.14em] text-[#e8eef6]/45">PARA TU TRANQUILIDAD</p>
          <ul className="mt-2 space-y-1.5">
            {RASCA_VISITOR_SAFETY.map((line) => (
              <li key={line} className="text-[0.78rem] leading-snug text-[#e8eef6]/72">· {line}</li>
            ))}
          </ul>
        </div>
        {mine ? (
          <p className="mt-4 text-center text-[0.74rem] text-[#e8eef6]/45">Así lo ven quienes abren tu perfil.</p>
        ) : (
          <div className="mt-3">
            <ContactActions person={person} viewer={viewer} chatOpen={chatOpen} onChat={onChat} />
          </div>
        )}
      </div>
    </div>
  );
}

function statusHint(status: RascaStatus, price?: number) {
  if (status === 'approved') return `Aceptada · ${rascaPriceLabel(price)}`;
  if (status === 'pending') return 'Solicitud en revisión';
  if (status === 'rejected') return 'Puedes volver a enviar la solicitud';
  return 'Solicitud con fotos, vídeo y guía de seguridad';
}

export function rascaCreatorHint(person: SwayPerson) {
  return statusHint(parseRascaStatus(person.rascaStatus), person.rascaPrice);
}

/** Ajustes de creadora: solicitud, estado y edición tras la aceptación. */
export function RascaCreatorEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const status = parseRascaStatus(person.rascaStatus);
  const [photos, setPhotos] = useState<string[]>([]);
  const [video, setVideo] = useState('');
  const [videoName, setVideoName] = useState('');
  const [safety, setSafety] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(() => RASCA_QUESTIONS.map(() => null));
  const [description, setDescription] = useState(person.rascaDescription || '');
  const [price, setPrice] = useState(person.rascaPrice ? String(person.rascaPrice) : '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDescription(person.rascaDescription || '');
    setPrice(person.rascaPrice ? String(person.rascaPrice) : '');
  }, [person.rascaDescription, person.rascaPrice, person.rascaStatus]);

  const addPhotos = async (files: FileList | null) => {
    if (!files || busy) return;
    setNote('');
    try {
      const next = [...photos];
      for (const file of Array.from(files)) {
        if (next.length >= RASCA_PHOTOS_MAX) break;
        if (!file.type.startsWith('image/')) throw new Error('Usa fotos JPEG, PNG o WebP.');
        next.push(await compressPhoto(file));
      }
      setPhotos(next);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudieron leer las fotos.');
    }
  };

  const addVideo = async (file: File | null) => {
    if (!file || busy) return;
    if (!VIDEO_TYPES.includes(file.type)) {
      setNote('Formato no válido: usa MP4, WebM o MOV.');
      return;
    }
    if (file.size > RASCA_VIDEO_MAX_MB * 1024 * 1024) {
      setNote(`El vídeo pesa más de ${RASCA_VIDEO_MAX_MB} MB. Grábalo más corto o en menor calidad.`);
      return;
    }
    setNote('');
    try {
      setVideo(await readAsData(file));
      setVideoName(file.name);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo leer el vídeo.');
    }
  };

  const apply = async () => {
    if (busy) return;
    if (photos.length < RASCA_PHOTOS_MIN) {
      setNote(`Sube al menos ${RASCA_PHOTOS_MIN} fotos claras de manos y uñas.`);
      return;
    }
    if (!video) {
      setNote('Sube un vídeo corto de manos y uñas, con buena luz.');
      return;
    }
    if (!safety) {
      setNote('Lee y acepta la guía de seguridad para continuar.');
      return;
    }
    if (answers.some((item) => item === null)) {
      setNote('Responde todas las preguntas de la prueba.');
      return;
    }
    if (!rascaDescriptionReady(description)) {
      setNote(`Escribe una descripción del servicio (mín. ${RASCA_DESC_MIN} caracteres).`);
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.rascaApply({
        photos,
        video,
        safetyAccepted: true,
        answers: answers.map((item) => Number(item)),
        description: description.trim(),
        price: Number(price) || 0,
      });
      onSaved(result.profile);
      setNote('Solicitud enviada. Queda en revisión; el servicio no se publica hasta ser aceptada.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setBusy(false);
    }
  };

  const saveOffer = async () => {
    if (busy) return;
    if (!rascaDescriptionReady(description)) {
      setNote(`Escribe una descripción del servicio (mín. ${RASCA_DESC_MIN} caracteres).`);
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.rascaOffer({ description: description.trim(), price: Number(price) || 0 });
      onSaved(result.profile);
      setNote('Guardado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sway-card mt-4 rounded-[0.95rem] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">SERVICIO EXCLUSIVO</p>
      <p className="mt-1.5 text-sm leading-snug text-[#e8eef6]/75">{RASCA_SERVICE_BLURB}</p>
      <p className="mt-2 text-[0.78rem] text-[#f0c9a6]">Estado: {RASCA_STATUS_LABELS[status]}</p>
      {person.rascaReviewNote && status !== 'none' && (
        <p className="mt-1 text-[0.74rem] leading-snug text-[#e8eef6]/55">{person.rascaReviewNote}</p>
      )}

      {status === 'pending' && (
        <p className="mt-3 rounded-[0.7rem] border border-[#C17A4A]/30 bg-[#C17A4A]/10 px-3 py-2.5 text-[0.8rem] leading-snug text-[#f6dcc4]">
          Tu solicitud está en revisión. Mientras tanto, el servicio no aparece en Explorar ni en tu perfil público.
        </p>
      )}

      {status === 'approved' && (
        <div className="mt-4 space-y-2.5">
          <p className="text-[0.78rem] leading-snug text-[#e8eef6]/65">Puedes actualizar la descripción y el precio. El servicio sigue visible para quienes te visitan.</p>
          <OfferFields description={description} price={price} onDescription={setDescription} onPrice={setPrice} />
          <button
            type="button"
            disabled={busy || !rascaDescriptionReady(description)}
            onClick={() => void saveOffer()}
            className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Guardando…' : 'Guardar descripción y precio'}
          </button>
        </div>
      )}

      {(status === 'none' || status === 'rejected') && (
        <div className="mt-4 space-y-4">
          {status === 'rejected' && (
            <p className="rounded-[0.7rem] border border-[#e0b08a]/30 bg-[#C17A4A]/8 px-3 py-2.5 text-[0.8rem] leading-snug text-[#e0b08a]">
              La solicitud no fue aceptada. Revisa la nota, sube fotos y vídeo nuevos, y vuelve a enviarla.
            </p>
          )}

          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#d8c4a8]/75">1 · FOTOS DE MANOS Y UÑAS</p>
            <p className="mt-1 text-[0.74rem] leading-snug text-[#e8eef6]/55">
              Mínimo {RASCA_PHOTOS_MIN} fotos, máximo {RASCA_PHOTOS_MAX}. Claras, con buena luz, donde se vean manos y uñas.
            </p>
            <input
              ref={photoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(event) => {
                void addPhotos(event.target.files);
                event.target.value = '';
              }}
            />
            <button type="button" onClick={() => photoRef.current?.click()} className="sway-chip mt-2">
              {photos.length > 0 ? `Fotos: ${photos.length}` : 'Subir fotos'}
            </button>
            {photos.length > 0 && (
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {photos.map((src, index) => (
                  <button
                    key={`${index}-${src.slice(-12)}`}
                    type="button"
                    onClick={() => setPhotos((list) => list.filter((_, i) => i !== index))}
                    className="relative aspect-square overflow-hidden rounded-[0.45rem] border border-[#C17A4A]/30"
                    aria-label={`Quitar foto ${index + 1}`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#d8c4a8]/75">2 · VÍDEO CORTO</p>
            <p className="mt-1 text-[0.74rem] leading-snug text-[#e8eef6]/55">
              Un vídeo breve de manos y uñas, MP4, WebM o MOV, hasta {RASCA_VIDEO_MAX_MB} MB.
            </p>
            <input
              ref={videoRef}
              type="file"
              accept={VIDEO_TYPES.join(',')}
              className="hidden"
              onChange={(event) => {
                void addVideo(event.target.files?.[0] || null);
                event.target.value = '';
              }}
            />
            <button type="button" onClick={() => videoRef.current?.click()} className="sway-chip mt-2">
              {video ? videoName || 'Vídeo listo' : 'Subir vídeo'}
            </button>
          </div>

          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#d8c4a8]/75">3 · GUÍA DE SEGURIDAD</p>
            <div className="mt-2 space-y-2">
              {RASCA_SAFETY_GUIDE.map((item) => (
                <div key={item.title} className="rounded-[0.65rem] border border-[#b0947a]/18 bg-[#16120f]/80 px-3 py-2.5">
                  <p className="text-[0.78rem] font-medium text-[#f6dcc4]">{item.title}</p>
                  <p className="mt-1 text-[0.74rem] leading-snug text-[#e8eef6]/65">{item.body}</p>
                </div>
              ))}
            </div>
            <label className="mt-2.5 flex items-start gap-2 text-[0.78rem] leading-snug text-[#e8eef6]/78">
              <input type="checkbox" checked={safety} onChange={(event) => setSafety(event.target.checked)} className="mt-0.5" />
              Leí y acepto la guía: higiene, consentimiento, señales de parar, sin lesiones, y manos o herramientas limpias.
            </label>
          </div>

          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#d8c4a8]/75">4 · PRUEBA CORTA</p>
            <div className="mt-2 space-y-3">
              {RASCA_QUESTIONS.map((question, qIndex) => (
                <div key={question.id}>
                  <p className="text-[0.8rem] text-[#f3ebe3]">{question.prompt}</p>
                  <div className="mt-1.5 space-y-1.5">
                    {question.options.map((option, optionIndex) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setAnswers((list) => list.map((item, i) => (i === qIndex ? optionIndex : item)))}
                        className={`block w-full rounded-[0.55rem] border px-3 py-2 text-left text-[0.76rem] ${
                          answers[qIndex] === optionIndex
                            ? 'border-[#C17A4A] bg-[#C17A4A]/20 text-[#f6dcc4]'
                            : 'border-[#b0947a]/20 text-[#e8eef6]/75'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#d8c4a8]/75">5 · DESCRIPCIÓN Y PRECIO</p>
            <div className="mt-2">
              <OfferFields description={description} price={price} onDescription={setDescription} onPrice={setPrice} />
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void apply()}
            className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Enviando…' : status === 'rejected' ? 'Volver a enviar solicitud' : 'Enviar solicitud'}
          </button>
        </div>
      )}
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function OfferFields({
  description,
  price,
  onDescription,
  onPrice,
}: {
  description: string;
  price: string;
  onDescription: (next: string) => void;
  onPrice: (next: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      <label className="sway-chip flex h-11 w-full items-center gap-1.5 px-3">
        <span className="text-[0.68rem] text-[#e8eef6]/55">PRECIO $ · OPCIONAL</span>
        <input
          inputMode="numeric"
          aria-label="Precio de Ráscame la espalda"
          value={price}
          onChange={(event) => onPrice(event.target.value.replace(/\D/g, '').slice(0, String(RASCA_PRICE_MAX).length))}
          className="min-w-0 flex-1 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
          placeholder="A consultar"
        />
      </label>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <p className="text-[0.68rem] tracking-[0.14em] text-[#e8eef6]/45">DESCRIPCIÓN DEL SERVICIO</p>
          <span className="tabular-nums text-[0.7rem] text-[#e8eef6]/40">{description.trim().length}/{RASCA_DESC_MAX}</span>
        </div>
        <textarea
          className="sway-field h-24 py-3"
          maxLength={RASCA_DESC_MAX}
          placeholder="Describe con calma cómo ofreces este cuidado: higiene, ritmo y lo que incluye."
          value={description}
          onChange={(event) => onDescription(event.target.value.slice(0, RASCA_DESC_MAX))}
        />
        <p className={`mt-1 text-[0.72rem] ${rascaDescriptionReady(description) ? 'text-[#9fe3b8]/80' : 'text-[#e0b08a]'}`}>
          {rascaDescriptionReady(description)
            ? 'La descripción se verá en la ventana del servicio cuando seas aceptada.'
            : `Mínimo ${RASCA_DESC_MIN} caracteres. El precio es opcional.`}
        </p>
      </div>
    </div>
  );
}

interface RascaQueueItem {
  id: number;
  alias: string;
  profilePhoto: string;
  description: string;
  price: number;
  photos: string[];
  video: string;
  appliedAt: string;
}

/** Cola de revisión para el super usuario. Las solicitudes reales quedan pendientes hasta esta decisión. */
export function RascaReviewQueue() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<RascaQueueItem[]>([]);
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState(0);

  const load = () => {
    swayApi.rascaQueue()
      .then((data) => setItems(data.requests))
      .catch((err) => setNote(err instanceof Error ? err.message : 'No se pudo cargar la cola.'));
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const decide = async (id: number, decision: 'approved' | 'rejected') => {
    if (busyId) return;
    setBusyId(id);
    setNote('');
    try {
      await swayApi.rascaReview(id, decision);
      setItems((list) => list.filter((item) => item.id !== id));
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar la decisión.');
    } finally {
      setBusyId(0);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex h-11 w-full items-center justify-between rounded-[0.8rem] border px-3.5 text-left ${
          open ? 'border-[#C17A4A] bg-[#C17A4A]/20' : 'border-[#C17A4A]/35 bg-[#C17A4A]/[0.06]'
        }`}
      >
        <span>
          <span className="block text-[0.86rem] font-medium text-[#f6dcc4]">Revisión · {RASCA_LABEL}</span>
          <span className="block text-[0.66rem] text-[#e8eef6]/45">Solicitudes pendientes de creadoras</span>
        </span>
        <span aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-3">
          {items.length === 0 && <p className="text-[0.74rem] text-[#e8eef6]/50">No hay solicitudes pendientes.</p>}
          {items.map((item) => (
            <div key={item.id} className="rounded-[0.8rem] border border-[#C17A4A]/28 bg-[#16120f]/90 px-3 py-3">
              <p className="font-sway text-[1.05rem] text-[#f3ebe3]">{item.alias}</p>
              <p className="mt-1 text-[0.74rem] leading-snug text-[#e8eef6]/65">{item.description}</p>
              <p className="mt-1 text-[0.7rem] text-[#f0c9a6]">{rascaPriceLabel(item.price)}</p>
              {item.photos.length > 0 && (
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {item.photos.map((src, index) => (
                    <img key={`${item.id}-${index}`} src={src} alt="" className="aspect-square w-full rounded-[0.4rem] object-cover" />
                  ))}
                </div>
              )}
              {item.video && (
                <video src={item.video} controls playsInline className="mt-2 max-h-40 w-full rounded-[0.5rem] bg-black" />
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void decide(item.id, 'approved')}
                  className="h-10 rounded-[0.65rem] bg-[#C17A4A] text-[0.8rem] font-medium text-[#16110d] disabled:opacity-50"
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void decide(item.id, 'rejected')}
                  className="h-10 rounded-[0.65rem] border border-[#e8a0a0]/40 text-[0.8rem] text-[#e8a0a0] disabled:opacity-50"
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))}
          {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
        </div>
      )}
    </div>
  );
}
