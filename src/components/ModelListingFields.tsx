import React, { useRef } from 'react';
import { Lock, Star } from 'lucide-react';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_LABELS,
  MAX_FEATURED_ATTRS,
  MAX_MODEL_LANGUAGES,
  MODEL_LANGUAGES,
  SERVICE_AUDIENCES,
  SERVICE_AUDIENCE_LABELS,
  SERVICE_PLACES,
  SERVICE_PLACE_LABELS,
  attributeOptionsFor,
  languagesTagLabel,
  normalizeFeaturedAttrs,
  type AttributeKey,
  type ModelAttributes,
  type ModelLanguage,
  type ServiceAudience,
  type ServicePlace,
  MAX_SERVICE_TAGS,
  MODEL_TYPES,
  PRIMARY_SERVICES,
  SECONDARY_SERVICES,
  MODEL_TYPE_LABELS,
  RATE_MAX,
  SCHEDULE_DAYS,
  SOLO_CONVERSAR,
  SOLO_CONVERSAR_NOTICE,
  NOVIA_DESC_MAX,
  NOVIA_DESC_MIN,
  NOVIA_POR_UN_DIA_LABEL,
  NOVIA_PRICE_MAX,
  noviaOfferReady,
  noviaPriceLabel,
  parseSchedule,
  rateLabel,
  scheduleLabel,
  timeLabel,
  toggleExtraService,
  toggleModelService,
  type ModelSchedule,
  type ModelType,
} from '../sway/services';

/** Toggle «Modo solo conversar»: independiente de los tags de servicio. */
export function SoloConversarToggle({
  on,
  onChange,
  centered = false,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
  centered?: boolean;
}) {
  return (
    <div className="w-full">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => onChange(!on)}
        className={`flex h-11 w-full items-center gap-2.5 rounded-[0.8rem] border px-3.5 text-left transition-colors ${
          on ? 'border-[#C17A4A] bg-[#C17A4A]/20' : 'border-[#C17A4A]/35 bg-[#C17A4A]/[0.06] hover:bg-[#C17A4A]/12'
        } ${centered ? '' : ''}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[0.86rem] font-medium leading-tight text-[#f6dcc4]">Modo solo conversar</span>
          <span className="block truncate text-[0.66rem] leading-tight text-[#f3ebe3]/45">
            {on ? 'Activo · los tags de servicio quedan bloqueados' : 'Solo ofrece conversación, sin otros servicios'}
          </span>
        </span>
        <span
          aria-hidden
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#C17A4A]' : 'bg-[#f3ebe3]/15'}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#f6dcc4] transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`} />
        </span>
      </button>
      {on && (
        <p className={`mt-2 rounded-[0.45rem] border border-[#C17A4A]/45 bg-[#C17A4A]/10 px-2.5 py-1.5 text-[0.72rem] leading-snug text-[#f0c9a6] ${centered ? 'text-center' : ''}`} role="status">
          {SOLO_CONVERSAR_NOTICE}
        </p>
      )}
    </div>
  );
}

/** Toggle + precio + descripción de la oferta «Novia por un día». Independiente del tag de servicio. */
export function NoviaPorUnDiaFields({
  on,
  price,
  description,
  onToggle,
  onPrice,
  onDescription,
  centered = false,
}: {
  on: boolean;
  price: string;
  description: string;
  onToggle: (next: boolean) => void;
  onPrice: (next: string) => void;
  onDescription: (next: string) => void;
  centered?: boolean;
}) {
  const ready = noviaOfferReady(on, price, description);
  return (
    <div className="w-full">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => onToggle(!on)}
        className={`flex h-11 w-full items-center gap-2.5 rounded-[0.8rem] border px-3.5 text-left transition-colors ${
          on ? 'border-[#C17A4A] bg-[#C17A4A]/20' : 'border-[#C17A4A]/35 bg-[#C17A4A]/[0.06] hover:bg-[#C17A4A]/12'
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[0.86rem] font-medium leading-tight text-[#f6dcc4]">{NOVIA_POR_UN_DIA_LABEL}</span>
          <span className="block truncate text-[0.66rem] leading-tight text-[#f3ebe3]/45">
            {on ? 'Activa · indica precio y qué incluye' : 'Oferta aparte, con precio y descripción'}
          </span>
        </span>
        <span
          aria-hidden
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#C17A4A]' : 'bg-[#f3ebe3]/15'}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#f6dcc4] transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`} />
        </span>
      </button>
      {on && (
        <div className="mt-2.5 space-y-2.5">
          <label className="sway-chip flex h-11 w-full items-center gap-1.5 px-3">
            <span className="text-[0.68rem] text-[#f3ebe3]/55">PRECIO $</span>
            <input
              inputMode="numeric"
              aria-label="Precio de Novia por un día"
              value={price}
              onChange={(event) => onPrice(event.target.value.replace(/\D/g, '').slice(0, String(NOVIA_PRICE_MAX).length))}
              className="min-w-0 flex-1 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
              placeholder="350"
            />
          </label>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <p className="text-[0.68rem] tracking-[0.14em] text-[#f3ebe3]/45">QUÉ INCLUYE</p>
              <span className="tabular-nums text-[0.7rem] text-[#f3ebe3]/40">{description.trim().length}/{NOVIA_DESC_MAX}</span>
            </div>
            <textarea
              className="sway-field h-20 py-3"
              maxLength={NOVIA_DESC_MAX}
              placeholder="Describe en pocas líneas qué incluye este día"
              value={description}
              onChange={(event) => onDescription(event.target.value.slice(0, NOVIA_DESC_MAX))}
            />
          </div>
          <p className={`text-[0.72rem] ${ready ? 'text-[#9fe3b8]/80' : 'text-[#e0b08a]'} ${centered ? 'text-center' : ''}`}>
            {ready
              ? `En tu perfil: ${noviaPriceLabel(price)} · ${description.trim()}`
              : `Para guardar, indica el precio y una descripción (mín. ${NOVIA_DESC_MIN} caracteres).`}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Service tags a model shows in Explorar. Same rules as the server (normalizeModelServices).
 * «Solo conversar» is a mode, not a tag: when locked, every chip is disabled.
 */
export function ModelServicesPicker({
  value,
  onChange,
  centered = false,
  onTap,
  locked = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  centered?: boolean;
  onTap?: () => void;
  locked?: boolean;
}) {
  const clean = value.filter((service) => service !== SOLO_CONVERSAR);
  const full = clean.length >= MAX_SERVICE_TAGS;
  // Older profiles may still carry a secondary tag as principal: keep it visible so she can swap it out.
  const legacy = clean.filter((service) => !(PRIMARY_SERVICES as readonly string[]).includes(service) && service !== SOLO_CONVERSAR);
  return (
    <div className={`w-full ${locked ? 'pointer-events-none opacity-40' : ''}`} aria-disabled={locked}>
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {[...PRIMARY_SERVICES, ...legacy].map((service) => {
          const on = clean.includes(service);
          const blocked = locked || (!on && full);
          return (
            <button
              key={service}
              type="button"
              disabled={blocked}
              aria-pressed={on}
              onClick={() => {
                if (locked) return;
                onTap?.();
                onChange(toggleModelService(clean, service));
              }}
              className={`sway-chip ${on ? 'sway-chip-on' : ''}`}
            >
              {service}
            </button>
          );
        })}
      </div>
      {locked ? (
        <p className={`mt-1.5 text-[0.68rem] text-[#f3ebe3]/40 ${centered ? 'text-center' : ''}`}>
          Tags bloqueados mientras el modo solo conversar esté activo.
        </p>
      ) : (
        <p className={`mt-1.5 text-[0.68rem] ${clean.length === MAX_SERVICE_TAGS ? 'text-[#9fe3b8]/80' : 'text-[#f3ebe3]/45'} ${centered ? 'text-center' : ''}`}>
          {clean.length === MAX_SERVICE_TAGS
            ? `Listo · ${MAX_SERVICE_TAGS}/${MAX_SERVICE_TAGS} principales · toca uno marcado para cambiarlo`
            : `Elige ${MAX_SERVICE_TAGS} principales · ${clean.length}/${MAX_SERVICE_TAGS}`}
        </p>
      )}
    </div>
  );
}

/** Secondary tags: as many as she wants, shown only in the full profile. Off while solo-conversar mode is on. */
export function ModelExtraServicesPicker({
  main,
  value,
  onChange,
  centered = false,
  locked = false,
}: {
  main: string[];
  value: string[];
  onChange: (next: string[]) => void;
  centered?: boolean;
  locked?: boolean;
}) {
  const options = [...SECONDARY_SERVICES, ...PRIMARY_SERVICES].filter((service) => service !== SOLO_CONVERSAR && !main.includes(service));
  if (locked) {
    return <p className={`text-[0.7rem] text-[#f3ebe3]/40 ${centered ? 'text-center' : ''}`}>Con el modo solo conversar no hay tags secundarios.</p>;
  }
  return (
    <div className="w-full">
      <div className={`flex flex-wrap gap-1.5 ${centered ? 'justify-center' : ''}`}>
        {options.map((service) => {
          const on = value.includes(service);
          return (
            <button
              key={service}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggleExtraService(value, main, service))}
              className={`sway-chip px-2.5 py-1 text-[0.76rem] ${on ? 'sway-chip-on' : 'opacity-80'}`}
            >
              {on ? '✓ ' : '+ '}
              {service}
            </button>
          );
        })}
      </div>
      <p className={`mt-1.5 text-[0.68rem] text-[#f3ebe3]/40 ${centered ? 'text-center' : ''}`}>
        Opcional · {value.length} {value.length === 1 ? 'secundario' : 'secundarios'} · solo se ven en tu perfil
      </p>
    </div>
  );
}

/** Lugar de servicio: varios a la vez, independiente de los tags. */
export function ServicePlacesPicker({ value, onChange, centered = false }: { value: ServicePlace[]; onChange: (next: ServicePlace[]) => void; centered?: boolean }) {
  const toggle = (place: ServicePlace) => {
    const next = value.includes(place) ? value.filter((item) => item !== place) : [...value, place];
    onChange(SERVICE_PLACES.filter((item) => next.includes(item)));
  };
  return (
    <div className="w-full">
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {SERVICE_PLACES.map((place) => (
          <button key={place} type="button" aria-pressed={value.includes(place)} onClick={() => toggle(place)} className={`sway-chip ${value.includes(place) ? 'sway-chip-on' : ''}`}>
            {value.includes(place) ? '✓ ' : ''}
            {SERVICE_PLACE_LABELS[place]}
          </button>
        ))}
      </div>
      <p className={`mt-1.5 text-[0.68rem] text-[#f3ebe3]/40 ${centered ? 'text-center' : ''}`}>
        {value.length === 0 ? 'Sin elegir: tu perfil dirá «A consultar».' : 'Puedes marcar varios · se ve en tu tarjeta y en tu perfil'}
      </p>
    </div>
  );
}

/** A quién presta servicio la acompañante (Mujeres, Hombres, Parejas, Grupos). */
export function ServiceAudiencesPicker({
  value,
  onChange,
  centered = false,
}: {
  value: ServiceAudience[];
  onChange: (next: ServiceAudience[]) => void;
  centered?: boolean;
}) {
  const toggle = (audience: ServiceAudience) => {
    const next = value.includes(audience) ? value.filter((item) => item !== audience) : [...value, audience];
    onChange(SERVICE_AUDIENCES.filter((item) => next.includes(item)));
  };
  return (
    <div className="w-full">
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {SERVICE_AUDIENCES.map((audience) => (
          <button
            key={audience}
            type="button"
            aria-pressed={value.includes(audience)}
            onClick={() => toggle(audience)}
            className={`sway-chip ${value.includes(audience) ? 'sway-chip-on' : ''}`}
          >
            {value.includes(audience) ? '✓ ' : ''}
            {SERVICE_AUDIENCE_LABELS[audience]}
          </button>
        ))}
      </div>
      <p className={`mt-1.5 text-[0.68rem] ${value.length === 0 ? 'text-[#e0b08a]' : 'text-[#f3ebe3]/45'} ${centered ? 'text-center' : ''}`}>
        {value.length === 0
          ? 'Selecciona al menos una opción.'
          : 'Puedes editarlo más adelante · se ve en tu perfil y se filtra en Explorar'}
      </p>
    </div>
  );
}

/** Selector opcional de idiomas (1 o 2) para el perfil público de la acompañante. */
export function LanguagesPicker({
  value,
  onChange,
  centered = false,
}: {
  value: ModelLanguage[];
  onChange: (next: ModelLanguage[]) => void;
  centered?: boolean;
}) {
  const toggle = (lang: ModelLanguage) => {
    if (value.includes(lang)) {
      onChange(value.filter((item) => item !== lang));
      return;
    }
    if (value.length >= MAX_MODEL_LANGUAGES) return;
    const next = [...value, lang];
    onChange(MODEL_LANGUAGES.filter((item) => next.includes(item)));
  };
  const tagPreview = languagesTagLabel(value);
  return (
    <div className="w-full">
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {MODEL_LANGUAGES.map((lang) => {
          const active = value.includes(lang);
          const disabled = !active && value.length >= MAX_MODEL_LANGUAGES;
          return (
            <button
              key={lang}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => toggle(lang)}
              className={`sway-chip ${active ? 'sway-chip-on' : ''} ${disabled ? 'opacity-40' : ''}`}
            >
              {active ? '✓ ' : ''}
              {lang}
            </button>
          );
        })}
      </div>
      <p className={`mt-1.5 text-[0.68rem] text-[#f3ebe3]/48 ${centered ? 'text-center' : ''}`}>
        {tagPreview
          ? `Se mostrará en tu perfil: ${tagPreview} (${value.length}/${MAX_MODEL_LANGUAGES})`
          : `Opcional · elige 1 o 2 idiomas (si no eliges ninguno, no aparece nada).`}
      </p>
    </div>
  );
}

/**
 * Mis atributos: una opción por atributo (tocar la marcada la quita). Con onFeaturedChange, la estrella de cada
 * atributo elegido lo muestra en la tarjeta de Explorar (máx. MAX_FEATURED_ATTRS).
 */
export function ModelAttributesFields({
  value,
  onChange,
  gender,
  featured = [],
  onFeaturedChange,
  centered = false,
}: {
  value: ModelAttributes;
  onChange: (next: ModelAttributes) => void;
  gender: 'f' | 'm';
  featured?: AttributeKey[];
  onFeaturedChange?: (next: AttributeKey[]) => void;
  centered?: boolean;
}) {
  const shown = normalizeFeaturedAttrs(featured, value);
  const full = shown.length >= MAX_FEATURED_ATTRS;
  const pick = (key: AttributeKey, id: string) => {
    const next = { ...value };
    if (next[key] === id) delete next[key];
    else next[key] = id;
    onChange(next);
    if (onFeaturedChange && !next[key] && shown.includes(key)) onFeaturedChange(shown.filter((item) => item !== key));
  };
  const toggleFeatured = (key: AttributeKey) => {
    if (!onFeaturedChange) return;
    onFeaturedChange(shown.includes(key) ? shown.filter((item) => item !== key) : normalizeFeaturedAttrs([...shown, key], value));
  };
  return (
    <div className="w-full space-y-3">
      {onFeaturedChange && (
        <p className={`flex items-center gap-1.5 rounded-[0.45rem] border border-[#b0947a]/20 bg-[#16120f]/70 px-2.5 py-1.5 text-[0.7rem] leading-snug text-[#f3ebe3]/60 ${centered ? 'justify-center text-center' : ''}`}>
          <Star className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.8} aria-hidden />
          <span>
            Mostrar en tu tarjeta (máx. {MAX_FEATURED_ATTRS}): toca la estrella de un atributo elegido ·{' '}
            <span className={full ? 'text-[#9fe3b8]/85' : 'text-[#f0c9a6]'}>{shown.length}/{MAX_FEATURED_ATTRS}</span>
          </span>
        </p>
      )}
      {ATTRIBUTE_KEYS.map((key) => {
        const on = shown.includes(key);
        const canFeature = Boolean(value[key]) && (on || !full);
        return (
          <div key={key}>
            <div className={`mb-1.5 flex items-center gap-2 ${centered ? 'justify-center' : 'justify-between'}`}>
              <p className="text-[0.66rem] tracking-[0.14em] text-[#d8c4a8]/70">{ATTRIBUTE_LABELS[key].toUpperCase()}</p>
              {onFeaturedChange && value[key] && (
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={!canFeature}
                  onClick={() => toggleFeatured(key)}
                  title={canFeature ? undefined : `Ya destacas ${MAX_FEATURED_ATTRS}: quita uno para cambiarlo`}
                  className={`inline-flex items-center gap-1 rounded-[0.35rem] border px-1.5 py-0.5 text-[0.64rem] transition-colors disabled:opacity-35 ${
                    on ? 'border-[#C17A4A]/70 bg-[#C17A4A]/18 text-[#f0c9a6]' : 'border-[#b0947a]/25 text-[#f3ebe3]/55'
                  }`}
                >
                  <Star className="h-3 w-3" strokeWidth={1.8} fill={on ? 'currentColor' : 'none'} aria-hidden />
                  {on ? 'En tu tarjeta' : 'Destacar'}
                </button>
              )}
            </div>
            <div className={`flex flex-wrap gap-1.5 ${centered ? 'justify-center' : ''}`} role="group" aria-label={ATTRIBUTE_LABELS[key]}>
              {attributeOptionsFor(key, gender).map((option) => {
                const picked = value[key] === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => pick(key, option.id)}
                    className={`sway-chip px-2.5 py-1 text-[0.76rem] ${picked ? 'sway-chip-on' : ''}`}
                  >
                    {(gender === 'm' && option.m) || option.f}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <p className={`text-[0.68rem] text-[#f3ebe3]/40 ${centered ? 'text-center' : ''}`}>
        Todo es opcional · toca una opción marcada para quitarla · se usan en los filtros de Explorar
      </p>
    </div>
  );
}

const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

/** Horario: A consultar, 24 horas o un rango de horas; con los días que atiende. */
export function ScheduleFields({ value, onChange, centered = false }: { value: ModelSchedule; onChange: (next: ModelSchedule) => void; centered?: boolean }) {
  const set = (patch: Partial<ModelSchedule>) => onChange({ ...value, ...patch });
  const toggleDay = (day: number) =>
    set({ days: value.days.includes(day) ? value.days.filter((d) => d !== day) : [...value.days, day].sort((a, b) => a - b) });
  const modes: [ModelSchedule['mode'], string][] = [
    ['consultar', 'A consultar'],
    ['horario', 'Horario'],
    ['24h', '24 horas'],
  ];
  const timeSelect = (label: string, current: string, key: 'from' | 'to') => (
    <label className="sway-chip flex items-center gap-1.5 px-2.5 py-1.5">
      <span className="text-[0.68rem] text-[#f3ebe3]/55">{label}</span>
      <select
        aria-label={label === 'DE' ? 'Hora de inicio' : 'Hora de fin'}
        value={current}
        onChange={(event) => set({ [key]: event.target.value })}
        className="bg-transparent text-sm text-[#f3ebe3] outline-none [&>option]:bg-[#16120f]"
      >
        {HALF_HOURS.map((hhmm) => (
          <option key={hhmm} value={hhmm}>
            {timeLabel(hhmm)}
          </option>
        ))}
      </select>
    </label>
  );
  const valid = parseSchedule(value);
  return (
    <div className="w-full space-y-2.5">
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {modes.map(([id, label]) => (
          <button key={id} type="button" onClick={() => set({ mode: id })} className={`sway-chip ${value.mode === id ? 'sway-chip-on' : ''}`}>
            {label}
          </button>
        ))}
      </div>
      {value.mode !== 'consultar' && (
        <>
          <div className={`flex flex-wrap gap-1.5 ${centered ? 'justify-center' : ''}`} aria-label="Días de atención">
            {SCHEDULE_DAYS.map((label, day) => (
              <button
                key={label}
                type="button"
                aria-pressed={value.days.includes(day)}
                onClick={() => toggleDay(day)}
                className={`sway-chip min-w-[2.6rem] justify-center px-2 py-1 text-[0.74rem] ${value.days.includes(day) ? 'sway-chip-on' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          {value.mode === 'horario' && (
            <div className={`flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : ''}`}>
              {timeSelect('DE', value.from, 'from')}
              {timeSelect('A', value.to, 'to')}
            </div>
          )}
        </>
      )}
      <p className={`text-[0.72rem] ${valid.ok ? 'text-[#f3ebe3]/45' : 'text-[#e0b08a]'} ${centered ? 'text-center' : ''}`}>
        {valid.ok === false ? (
          valid.error
        ) : (
          <>
            En tu perfil: <span className="text-[#f0c9a6]">{scheduleLabel(valid.schedule)}</span>
          </>
        )}
      </p>
    </div>
  );
}

export interface ModelListingValue {
  modelType: ModelType;
  rateMin: string;
  rateMax: string;
  rateOnRequest: boolean;
}

/** Type + hourly rate for a model's Explorar card. Used at signup and when editing the profile. */
export function ModelListingFields({
  value,
  onChange,
  centered = false,
  hideType = false,
  lockType = false,
  hideRate = false,
}: {
  value: ModelListingValue;
  onChange: (next: ModelListingValue) => void;
  centered?: boolean;
  hideType?: boolean;
  lockType?: boolean;
  hideRate?: boolean;
}) {
  const set = (patch: Partial<ModelListingValue>) => onChange({ ...value, ...patch });
  const minInputRef = useRef<HTMLInputElement>(null);
  const maxInputRef = useRef<HTMLInputElement>(null);
  const activateRateInput = (target: 'min' | 'max') => {
    if (value.rateOnRequest) {
      set({ rateOnRequest: false });
    }
    const ref = target === 'min' ? minInputRef : maxInputRef;
    requestAnimationFrame(() => ref.current?.focus());
  };
  const digits = (raw: string) => raw.replace(/\D/g, '').slice(0, String(RATE_MAX).length);
  const preview = rateLabel({
    rateMin: Number(value.rateMin) || 0,
    rateMax: Number(value.rateMax) || 0,
    rateOnRequest: value.rateOnRequest,
  });
  const heading = `mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75 ${centered ? 'text-center' : ''}`;
  return (
    <div className="w-full space-y-4">
      {!hideType && (
      <div>
        <p className={heading}>TIPO DE ACOMPAÑANTE</p>
        {lockType ? (
          <div className={`rounded-[0.65rem] border border-[#b0947a]/22 bg-[#16120f]/80 px-3.5 py-2.5 ${centered ? 'text-center' : ''}`}>
            <div className={`flex items-center gap-2 ${centered ? 'justify-center' : 'justify-between'}`}>
              <span className="text-sm font-medium text-[#f3ebe3]">{MODEL_TYPE_LABELS[value.modelType]}</span>
              <span className="inline-flex items-center gap-1 rounded-[0.35rem] border border-[#b0947a]/25 bg-[#0e0c0a] px-2 py-0.5 text-[0.66rem] text-[#f3ebe3]/55">
                <Lock className="h-3 w-3 text-[#C17A4A]/80" strokeWidth={1.8} aria-hidden />
                Dato fijo
              </span>
            </div>
            <p className="mt-1.5 text-[0.72rem] text-[#f3ebe3]/52">Para cambiarlo contacta a soporte.</p>
          </div>
        ) : (
          <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
            {MODEL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => set({ modelType: type })}
                className={`sway-chip ${value.modelType === type ? 'sway-chip-on' : ''}`}
              >
                {MODEL_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        )}
      </div>
      )}
      {!hideRate && (
      <div>
        <p className={heading}>TARIFA POR HORA</p>
        <div
          onPointerDown={() => {
            if (value.rateOnRequest) set({ rateOnRequest: false });
          }}
        >
          <RateRangeSlider
            disabled={value.rateOnRequest}
            min={Number(value.rateMin) || 0}
            max={Number(value.rateMax) || Number(value.rateMin) || 0}
            onChange={(lo, hi) => set({ rateMin: String(lo), rateMax: String(hi), rateOnRequest: false })}
          />
        </div>
        <div className={`mt-2 flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : ''}`}>
          <label
            onClick={() => activateRateInput('min')}
            className={`sway-chip flex cursor-text items-center gap-1.5 px-2.5 py-1.5 transition-opacity ${value.rateOnRequest ? 'opacity-55 hover:opacity-85' : ''}`}
          >
            <span className="text-[0.68rem] text-[#f3ebe3]/55">DESDE $</span>
            <input
              ref={minInputRef}
              inputMode="numeric"
              aria-label="Tarifa mínima por hora"
              value={value.rateMin}
              onFocus={() => {
                if (value.rateOnRequest) set({ rateOnRequest: false });
              }}
              onChange={(event) => set({ rateMin: digits(event.target.value), rateOnRequest: false })}
              className="w-14 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <label
            onClick={() => activateRateInput('max')}
            className={`sway-chip flex cursor-text items-center gap-1.5 px-2.5 py-1.5 transition-opacity ${value.rateOnRequest ? 'opacity-55 hover:opacity-85' : ''}`}
          >
            <span className="text-[0.68rem] text-[#f3ebe3]/55">HASTA $</span>
            <input
              ref={maxInputRef}
              inputMode="numeric"
              aria-label="Tarifa máxima por hora"
              value={value.rateMax}
              onFocus={() => {
                if (value.rateOnRequest) set({ rateOnRequest: false });
              }}
              onChange={(event) => set({ rateMax: digits(event.target.value), rateOnRequest: false })}
              className="w-14 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <button
            type="button"
            aria-pressed={value.rateOnRequest}
            onClick={() => set({ rateOnRequest: !value.rateOnRequest })}
            className={`sway-chip ${value.rateOnRequest ? 'sway-chip-on' : ''}`}
          >
            A consultar
          </button>
        </div>
        <p className={`mt-1.5 text-[0.72rem] text-[#f3ebe3]/45 ${centered ? 'text-center' : ''}`}>
          En tu perfil: <span className="text-[#f0c9a6]">{preview}</span>
        </p>
      </div>
      )}
    </div>
  );
}

const RATE_SLIDER_FLOOR = 20;
const RATE_SLIDER_CEIL = 1000;
const RATE_SLIDER_STEP = 10;

/** Doble deslizador min–max; valores fuera del rango del slider se escriben en los campos. */
function RateRangeSlider({ min, max, disabled, onChange }: { min: number; max: number; disabled: boolean; onChange: (min: number, max: number) => void }) {
  const clamp = (n: number) => Math.min(RATE_SLIDER_CEIL, Math.max(RATE_SLIDER_FLOOR, n));
  const lo = clamp(min || 100);
  const hi = Math.max(clamp(max || 200), lo);
  const span = RATE_SLIDER_CEIL - RATE_SLIDER_FLOOR;
  const left = ((lo - RATE_SLIDER_FLOOR) / span) * 100;
  const right = ((hi - RATE_SLIDER_FLOOR) / span) * 100;
  return (
    <div className={disabled ? 'pointer-events-none opacity-35' : ''} aria-disabled={disabled}>
      <div className="sway-range">
        <div className="sway-range-track" />
        <div
          className="sway-range-fill"
          style={{ left: `calc(0.575rem + (100% - 1.15rem) * ${left / 100})`, right: `calc(0.575rem + (100% - 1.15rem) * ${(100 - right) / 100})` }}
        />
        <input
          type="range"
          min={RATE_SLIDER_FLOOR}
          max={RATE_SLIDER_CEIL}
          step={RATE_SLIDER_STEP}
          value={lo}
          disabled={disabled}
          aria-label="Tarifa mínima por hora"
          style={{ zIndex: lo >= RATE_SLIDER_CEIL - RATE_SLIDER_STEP ? 3 : 2 }}
          onChange={(event) => onChange(Math.min(Number(event.target.value), hi), hi)}
        />
        <input
          type="range"
          min={RATE_SLIDER_FLOOR}
          max={RATE_SLIDER_CEIL}
          step={RATE_SLIDER_STEP}
          value={hi}
          disabled={disabled}
          aria-label="Tarifa máxima por hora"
          style={{ zIndex: 2 }}
          onChange={(event) => onChange(lo, Math.max(Number(event.target.value), lo))}
        />
      </div>
      <div className="flex justify-between text-[0.6rem] text-[#f3ebe3]/32">
        <span>${RATE_SLIDER_FLOOR}</span>
        <span>${RATE_SLIDER_CEIL}+</span>
      </div>
    </div>
  );
}

export function listingFromPerson(person: {
  modelType?: string | null;
  rateMin?: number;
  rateMax?: number;
  rateOnRequest?: boolean;
}): ModelListingValue {
  const type = MODEL_TYPES.includes(person.modelType as ModelType) ? (person.modelType as ModelType) : 'chica';
  const ask = person.rateOnRequest !== false || !person.rateMin;
  return {
    modelType: type,
    rateMin: ask ? '' : String(person.rateMin),
    rateMax: ask ? '' : String(person.rateMax || person.rateMin),
    rateOnRequest: ask,
  };
}

export function listingPayload(value: ModelListingValue) {
  return {
    modelType: value.modelType,
    rateMin: Number(value.rateMin) || 0,
    rateMax: Number(value.rateMax) || Number(value.rateMin) || 0,
    rateOnRequest: value.rateOnRequest || !(Number(value.rateMin) > 0),
  };
}
