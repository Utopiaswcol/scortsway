import React from 'react';
import { MODEL_TYPES, MODEL_TYPE_LABELS, RATE_MAX, rateLabel, type ModelType } from '../sway/services';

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
        <div className={`flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : ''}`}>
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
          En tu tarjeta: <span className="text-[#f0c9a6]">{preview}</span>
        </p>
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
