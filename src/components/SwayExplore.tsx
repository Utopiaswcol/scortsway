import React, { useEffect, useMemo, useState } from 'react';
import { SYSTEM_10_ADDITIONAL_CANDIDATES, type SystemCandidate } from '../data/profilesData';
import { SwayProfile } from './SwayProfile';

type RoleFilter = 'pareja' | 'hombre' | 'mujer' | null;

const TYPE_FILTERS: { id: RoleFilter; label: string }[] = [
  { id: 'pareja', label: 'Pareja' },
  { id: 'mujer', label: 'Mujer' },
  { id: 'hombre', label: 'Hombre' }
];

interface SwayExploreProps {
  onMessage: (person: SystemCandidate) => void;
  showBars?: boolean;
  listRequest?: number;
}

export const SwayExplore: React.FC<SwayExploreProps> = ({ onMessage, showBars = false, listRequest = 0 }) => {
  const [role, setRole] = useState<RoleFilter>(null);
  const [onlyCity, setOnlyCity] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    setOpenId(null);
  }, [listRequest]);

  const people = useMemo(() => {
    const filtered = SYSTEM_10_ADDITIONAL_CANDIDATES.filter((c) => {
      if (onlyCity && !/bogot/i.test(c.location)) return false;
      if (role === 'pareja' && c.role !== 'couple') return false;
      if (role === 'hombre' && c.role !== 'solo_male') return false;
      if (role === 'mujer' && c.role !== 'solo_female') return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      const aff = b.affinityPercentage - a.affinityPercentage;
      if (Math.abs(aff) <= 3) {
        const aCity = /bogot/i.test(a.location) ? 1 : 0;
        const bCity = /bogot/i.test(b.location) ? 1 : 0;
        if (aCity !== bCity) return bCity - aCity;
      }
      return aff;
    });
  }, [role, onlyCity]);

  const open = people.find((c) => c.candidateId === openId) || null;

  if (open) {
    return (
      <div key={open.candidateId} className="sway-profile-enter">
        <SwayProfile
          person={open}
          onBack={() => setOpenId(null)}
          showBars={showBars}
          onMessage={() => onMessage(open)}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-full text-[#f3e6d4]">
      <div className="pointer-events-none absolute inset-0 sway-app-backdrop" />
      <div className="pointer-events-none absolute inset-0 sway-app-texture" />

      <div className="relative px-5 pb-28 pt-6">
        <header>
          <p className="font-sway text-[3.15rem] leading-none tracking-[0.03em] text-[#f3e6d4]">SWAY</p>
          <h1 className="mt-3 font-sway text-[1.55rem] font-medium tracking-[0.04em] text-[#f3e6d4]/58">Explorar</h1>
        </header>

        <div className="scrollbar-none mt-6 flex gap-2.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setOnlyCity((v) => !v)}
            className={`sway-select shrink-0 px-4 py-2 font-sway text-[1.02rem] tracking-[0.02em] ${onlyCity ? 'sway-select-on' : ''}`}
          >
            {onlyCity ? 'Bogotá' : 'Todas'}
          </button>
          {TYPE_FILTERS.map((f) => {
            const on = role === f.id;
            return (
              <button
                key={f.label}
                type="button"
                onClick={() => setRole((current) => (current === f.id ? null : f.id))}
                className={`sway-select shrink-0 px-4 py-2 font-sway text-[1.02rem] tracking-[0.02em] ${on ? 'sway-select-on' : ''}`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-4">
          {people.length === 0 && (
            <p className="sway-card rounded-[1.1rem] px-5 py-10 text-center font-sway text-lg text-[#f3e6d4]/48">
              Nadie cerca con estos filtros.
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
  const [photoOk, setPhotoOk] = React.useState(true);
  const verified = person.verifiedBadges.length > 0;
  const city = person.location.replace('D.C.', '').split('/')[0].trim();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="sway-card relative w-full overflow-hidden rounded-[1.1rem] px-5 py-5 text-left"
    >
      <div className="flex gap-4">
        {photoOk ? (
          <img
            src={person.publicImage}
            alt=""
            onError={() => setPhotoOk(false)}
            className="sway-ring h-[4.75rem] w-[4.75rem] shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="sway-ring flex h-[4.75rem] w-[4.75rem] shrink-0 items-center justify-center rounded-full bg-[#3a241c] font-sway text-xl text-[#c4a574]">
            {person.alias.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-sway text-[1.55rem] leading-tight tracking-[0.01em] text-[#f3e6d4]">{person.alias}</p>
              {verified && (
                <span className="mt-1.5 block text-[11px] tracking-[0.04em] text-[#7eb6ff]/90">Verificado</span>
              )}
              <p className={`mt-2 text-[0.92rem] tracking-[0.02em] ${kind === 'Pareja' ? 'text-[#c4a574]/88' : 'text-[#f3e6d4]/62'}`}>
                {kind}
              </p>
              <p className="mt-1 text-[0.82rem] tracking-[0.03em] text-[#f3e6d4]/42">{city}</p>
            </div>
            <p className="sway-affinity shrink-0 pt-0.5 text-[2.65rem] leading-none">{person.affinityPercentage}%</p>
          </div>
        </div>
      </div>
    </button>
  );
}
