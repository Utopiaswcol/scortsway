import React, { useEffect, useMemo, useState } from 'react';
import { Heart, MapPin, Mars, ShieldCheck, Venus } from 'lucide-react';
import { SYSTEM_10_ADDITIONAL_CANDIDATES, type SystemCandidate } from '../data/profilesData';
import { SwayProfile } from './SwayProfile';

type RoleFilter = 'pareja' | 'hombre' | 'mujer' | null;

const FILTERS: { id: RoleFilter; label: string }[] = [
  { id: null, label: 'Ciudad' },
  { id: 'pareja', label: 'Pareja' },
  { id: 'hombre', label: 'Hombre' },
  { id: 'mujer', label: 'Mujer' }
];

interface SwayExploreProps {
  onMessage: (person: SystemCandidate) => void;
  showBars?: boolean;
  listRequest?: number;
}

export const SwayExplore: React.FC<SwayExploreProps> = ({ onMessage, showBars = false, listRequest = 0 }) => {
  const [role, setRole] = useState<RoleFilter>(null);
  const [onlyCity, setOnlyCity] = useState(true);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    setOpenId(null);
  }, [listRequest]);

  const people = useMemo(() => {
    return SYSTEM_10_ADDITIONAL_CANDIDATES.filter((c) => {
      if (onlyCity && !/bogot/i.test(c.location)) return false;
      if (onlyVerified && c.verifiedBadges.length === 0) return false;
      if (role === 'pareja' && c.role !== 'couple') return false;
      if (role === 'hombre' && c.role !== 'solo_male') return false;
      if (role === 'mujer' && c.role !== 'solo_female') return false;
      return true;
    });
  }, [role, onlyCity, onlyVerified]);

  const open = people.find((c) => c.candidateId === openId) || null;

  if (open) {
    return (
      <SwayProfile
        person={open}
        onBack={() => setOpenId(null)}
        showBars={showBars}
        onMessage={() => onMessage(open)}
      />
    );
  }

  return (
    <div className="relative min-h-full text-[#f3e6d4]">
      <div className="pointer-events-none absolute inset-0 sway-app-backdrop" />
      <div className="pointer-events-none absolute inset-0 sway-app-texture" />

      <div className="relative px-4 pb-28 pt-4">
        <header className="flex items-start justify-between">
          <div>
            <p className="font-sway text-5xl leading-none tracking-[0.04em] text-[#f3e6d4]">SWAY</p>
            <span className="mt-3 block h-px w-24 bg-gradient-to-r from-[#c4a574] via-[#c4a574] to-transparent" />
            <p className="mt-2 text-[11px] tracking-[0.42em] text-[#f3e6d4]/65">ENM</p>
          </div>
        </header>

        <h1 className="mt-6 font-sway text-[1.85rem] font-medium tracking-[0.02em] text-[#f3e6d4]/72">Explorar</h1>
        <p className="mt-1 text-sm text-[#f3e6d4]/52">Conecta con parejas y personas afines.</p>

        <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const on = f.id === null ? onlyCity : role === f.id;
            return (
              <button
                key={f.label}
                type="button"
                onClick={() => {
                  if (f.id === null) setOnlyCity((v) => !v);
                  else setRole((current) => (current === f.id ? null : f.id));
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${
                  on ? 'border-[#d06a45] bg-[#d06a45]/18 text-white' : 'border-white/15 text-white/70'
                }`}
              >
                {f.id === null ? (onlyCity ? 'Bogotá' : 'Colombia') : f.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOnlyVerified((v) => !v)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${
              onlyVerified ? 'border-[#7eb6ff] bg-[#7eb6ff]/15 text-[#7eb6ff]' : 'border-white/15 text-white/70'
            }`}
          >
            Verificados
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {people.length === 0 && (
            <p className="sway-card rounded-[1.35rem] px-4 py-8 text-center text-sm text-[#f3e6d4]/55">
              Con estos filtros no hay nadie en la sala. Quita uno y mira de nuevo.
            </p>
          )}
          {people.map((person) => (
            <Card key={person.candidateId} person={person} onOpen={() => setOpenId(person.candidateId)} />
          ))}
        </div>
      </div>
    </div>
  );
};

function Card({ person, onOpen }: { person: SystemCandidate; onOpen: () => void }) {
  const kind = person.role === 'couple' ? 'Pareja' : person.role === 'solo_female' ? 'Mujer' : 'Hombre';
  const KindIcon = person.role === 'couple' ? Heart : person.role === 'solo_female' ? Venus : Mars;
  const chips = chipsOf(person);
  const [photoOk, setPhotoOk] = React.useState(true);
  const verified = person.verifiedBadges.length > 0;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="sway-card relative w-full overflow-hidden rounded-[1.35rem] p-4 text-left"
    >
      {person.role === 'couple' && <span className="absolute bottom-4 left-0 top-4 w-px bg-[#c4a574]/70" />}
      <div className="flex gap-3.5">
        {photoOk ? (
          <img
            src={person.publicImage}
            alt=""
            onError={() => setPhotoOk(false)}
            className="sway-ring h-[4.6rem] w-[4.6rem] shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="sway-ring flex h-[4.6rem] w-[4.6rem] shrink-0 items-center justify-center rounded-full bg-[#3a241c] font-sway text-xl text-[#c4a574]">
            {person.alias.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[1.35rem] leading-tight text-[#f3e6d4]">{person.alias}</p>
              {verified && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#7eb6ff]/50 px-2 py-0.5 text-[10px] text-[#7eb6ff]">
                  <ShieldCheck className="h-3 w-3" />
                  Verificado
                </span>
              )}
            </div>
            <p className="sway-affinity text-[2.35rem] leading-none">{person.affinityPercentage}%</p>
          </div>
          <p className={`mt-1 flex items-center gap-1 text-sm ${kind === 'Pareja' ? 'text-[#c4a574]' : 'text-[#f3e6d4]/78'}`}>
            <KindIcon className="h-3.5 w-3.5" />
            {kind}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#f3e6d4]/48">
            <MapPin className="h-3 w-3 text-[#c4a574]" />
            {person.location.replace('D.C.', '').split('/')[0].trim()}
          </p>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[#f3e6d4]/10">
            <div className="sway-bar h-full rounded-full" style={{ width: `${person.affinityPercentage}%` }} />
          </div>
        </div>
      </div>
      {chips.length > 0 && (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span key={chip} className="rounded-full border border-[#cbb7a4]/28 px-2.5 py-1 text-[11px] text-[#f3e6d4]/72">
              {chip}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

function chipsOf(person: SystemCandidate) {
  const fromTitle = person.roleTitle.split('/').pop()?.trim() || '';
  const fromLine = person.tagline.split('•')[0].trim();
  const unique = [fromTitle, fromLine].filter((item, i, all) => item && item.length < 32 && all.indexOf(item) === i);
  return unique.slice(0, 2);
}
