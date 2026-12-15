import React from 'react';
import { Bell, Home, Plus, Search, User } from 'lucide-react';
import { haptics } from '../services/hapticsService';

export type MainAppTab =
  | 'explore'
  | 'agenda'
  | 'chat'
  | 'media'
  | 'onboarding'
  | 'dual_profile'
  | 'simulator'
  | 'terminal'
  | 'code'
  | 'sql'
  | 'docs'
  | 'feed';

interface BottomNavProps {
  activeTab: MainAppTab;
  setActiveTab: (tab: MainAppTab) => void;
  onNotify?: () => void;
  onPropose?: () => void;
  onLeave?: () => void;
  onHome?: () => void;
  onInicio?: () => void;
  doorActive?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  onNotify,
  onPropose,
  onLeave,
  onHome,
  onInicio,
  doorActive = false
}) => {
  const go = (tab: MainAppTab) => {
    haptics.selection();
    onLeave?.();
    setActiveTab(tab);
  };

  const home = () => {
    haptics.selection();
    onLeave?.();
    onHome?.();
    setActiveTab('explore');
  };

  const item = (tab: MainAppTab, label: string, icon: typeof Home) => {
    const on = !doorActive && activeTab === tab;
    const Icon = icon;
    return (
      <button type="button" onClick={() => go(tab)} className="flex flex-1 flex-col items-center gap-0.5 py-1">
        <Icon className={`h-[1.15rem] w-[1.15rem] ${on ? 'text-[#d4b896]' : 'text-[#f3e6d4]/42'}`} strokeWidth={1.25} />
        <span className={`text-[9px] tracking-[0.04em] ${on ? 'text-[#d4b896]' : 'text-[#f3e6d4]/38'}`}>{label}</span>
        <span className={`mt-0.5 h-px w-3 rounded-full ${on ? 'bg-[#d4b896]/80' : 'bg-transparent'}`} />
      </button>
    );
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#cbb7a4]/18 bg-[linear-gradient(180deg,rgba(26,8,10,0.55)_0%,rgba(18,4,6,0.92)_55%,rgba(14,3,5,0.98)_100%)] pb-safe pt-1.5 backdrop-blur-xl">
      <div className="mx-auto flex max-w-md items-end px-1.5">
        <button type="button" onClick={() => (onInicio ? onInicio() : home())} className="flex flex-1 flex-col items-center gap-0.5 py-1">
          <Home className={`h-[1.15rem] w-[1.15rem] ${!doorActive && activeTab === 'feed' ? 'text-[#d4b896]' : 'text-[#f3e6d4]/42'}`} strokeWidth={1.25} />
          <span className={`text-[9px] tracking-[0.04em] ${!doorActive && activeTab === 'feed' ? 'text-[#d4b896]' : 'text-[#f3e6d4]/38'}`}>Inicio</span>
          <span className={`mt-0.5 h-px w-3 rounded-full ${!doorActive && activeTab === 'feed' ? 'bg-[#d4b896]/80' : 'bg-transparent'}`} />
        </button>
        <button type="button" onClick={home} className="flex flex-1 flex-col items-center gap-0.5 py-1">
          <Search className={`h-[1.15rem] w-[1.15rem] ${!doorActive && activeTab === 'explore' ? 'text-[#d4b896]' : 'text-[#f3e6d4]/42'}`} strokeWidth={1.25} />
          <span className={`text-[9px] tracking-[0.04em] ${!doorActive && activeTab === 'explore' ? 'text-[#d4b896]' : 'text-[#f3e6d4]/38'}`}>Explorar</span>
          <span className={`mt-0.5 h-px w-3 rounded-full ${!doorActive && activeTab === 'explore' ? 'bg-[#d4b896]/80' : 'bg-transparent'}`} />
        </button>
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onPropose?.();
          }}
          title="Publicar"
          className={`-mt-5 flex h-11 w-11 flex-col items-center justify-center rounded-full border bg-[#2a1216]/95 transition-shadow ${
            doorActive
              ? 'border-[#d4af37]/85 shadow-[0_0_0_1px_rgba(212,175,55,0.35),0_0_18px_rgba(200,133,78,0.35)]'
              : 'border-[#c4a574]/55 shadow-[0_0_16px_rgba(200,133,78,0.22)]'
          }`}
          aria-label="Publicar"
        >
          <Plus className="h-5 w-5 text-[#f3e6d4]" strokeWidth={1.35} />
        </button>
        <button type="button" onClick={() => { haptics.selection(); onNotify?.(); }} className="flex flex-1 flex-col items-center gap-0.5 py-1">
          <Bell className="h-[1.15rem] w-[1.15rem] text-[#f3e6d4]/42" strokeWidth={1.25} />
          <span className="text-[8px] leading-none tracking-[0.02em] text-[#f3e6d4]/38">Notificaciones</span>
          <span className="mt-0.5 h-px w-3 rounded-full bg-transparent" />
        </button>
        {item('dual_profile', 'Perfil', User)}
      </div>
    </nav>
  );
};
