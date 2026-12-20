import React, { useState } from 'react';
import {
  MAX_SERVICE_TAGS,
  MODEL_SERVICES,
  MODEL_TYPES,
  MODEL_TYPE_LABELS,
  RATE_MAX,
  SOLO_CONVERSAR,
  SOLO_CONVERSAR_NOTICE,
  rateLabel,
  toggleModelService,
  type ModelType,
} from '../sway/services';

/**
 * Service tags a model shows in Explorar. «Solo conversar» is exclusive: picking it clears and disables the rest.
 * Same rules as the server (normalizeModelServices).
 */
export function ModelServicesPicker({
  value,
  onChange,
  centered = false,
  onTap,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  centered?: boolean;
  onTap?: () => void;
}) {
  const [notice, setNotice] = useState(false);
  const solo = value.includes(SOLO_CONVERSAR);
  const full = !solo && value.length >= MAX_SERVICE_TAGS;
  return (
    <div className="w-full">
      <div className={`flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {MODEL_SERVICES.map((service) => {
          const on = value.includes(service);
          const isSolo = service === SOLO_CONVERSAR;
          const locked = !on && ((solo && !isSolo) || (full && !isSolo));
          return (
            <button
              key={service}
              type="button"
              disabled={locked}
              aria-pressed={on}
              onClick={() => {
                onTap?.();
                if (isSolo && !on) setNotice(true);
                if (isSolo && on) setNotice(false);
                onChange(toggleModelService(value, service));
              }}
              className={`sway-chip ${on ? 'sway-chip-on' : ''}`}
            >
              {service}
            </button>
          );
        })}
      </div>
      {(solo || notice) ? (
        <p className={`mt-2 rounded-[0.45rem] border border-[#C17A4A]/45 bg-[#C17A4A]/10 px-2.5 py-1.5 text-[0.72rem] leading-snug text-[#f0c9a6] ${centered ? 'text-center' : ''}`} role="status">
          {SOLO_CONVERSAR_NOTICE}
        </p>
      ) : (
        <p className={`mt-1.5 text-[0.68rem] text-[#e8eef6]/40 ${centered ? 'text-center' : ''}`}>
          Hasta {MAX_SERVICE_TAGS} tags · {value.length}/{MAX_SERVICE_TAGS}
        </p>
      )}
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
}: {
  value: ModelListingValue;
  onChange: (next: ModelListingValue) => void;
  centered?: boolean;
}) {
  const set = (patch: Partial<ModelListingValue>) => onChange({ ...value, ...patch });
  const digits = (raw: string) => raw.replace(/\D/g, '').slice(0, String(RATE_MAX).length);
  const preview = rateLabel({
    rateMin: Number(value.rateMin) || 0,
    rateMax: Number(value.rateMax) || 0,
    rateOnRequest: value.rateOnRequest,
  });
  const heading = `mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75 ${centered ? 'text-center' : ''}`;
  return (
    <div className="w-full space-y-4">
      <div>
        <p className={heading}>TIPO DE MODELO</p>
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
      </div>
      <div>
        <p className={heading}>TARIFA POR HORA</p>
        <RateRangeSlider
          disabled={value.rateOnRequest}
          min={Number(value.rateMin) || 0}
          max={Number(value.rateMax) || Number(value.rateMin) || 0}
          onChange={(lo, hi) => set({ rateMin: String(lo), rateMax: String(hi), rateOnRequest: false })}
        />
        <div className={`mt-2 flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : ''}`}>
          <label className={`sway-chip flex items-center gap-1.5 px-2.5 py-1.5 ${value.rateOnRequest ? 'opacity-40' : ''}`}>
            <span className="text-[0.68rem] text-[#e8eef6]/55">DESDE $</span>
            <input
              inputMode="numeric"
              aria-label="Tarifa mínima por hora"
              disabled={value.rateOnRequest}
              value={value.rateMin}
              onChange={(event) => set({ rateMin: digits(event.target.value) })}
              className="w-14 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <label className={`sway-chip flex items-center gap-1.5 px-2.5 py-1.5 ${value.rateOnRequest ? 'opacity-40' : ''}`}>
            <span className="text-[0.68rem] text-[#e8eef6]/55">HASTA $</span>
            <input
              inputMode="numeric"
              aria-label="Tarifa máxima por hora"
              disabled={value.rateOnRequest}
              value={value.rateMax}
              onChange={(event) => set({ rateMax: digits(event.target.value) })}
              className="w-14 bg-transparent text-right text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => set({ rateOnRequest: !value.rateOnRequest })}
            className={`sway-chip ${value.rateOnRequest ? 'sway-chip-on' : ''}`}
          >
            A consultar
          </button>
        </div>
        <p className={`mt-1.5 text-[0.72rem] text-[#e8eef6]/45 ${centered ? 'text-center' : ''}`}>
          En tu perfil: <span className="text-[#f0c9a6]">{preview}</span>
        </p>
      </div>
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
        <div className="sway-range-fill" style={{ left: `${left}%`, right: `${100 - right}%` }} />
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
      <div className="flex justify-between text-[0.6rem] text-[#e8eef6]/32">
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
