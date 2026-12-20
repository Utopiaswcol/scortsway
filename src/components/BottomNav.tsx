import React from 'react';
import { Home, MessageCircle, Plus, Search, User } from 'lucide-react';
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
        <Icon className={`h-[1.15rem] w-[1.15rem] ${on ? 'text-[#C17A4A]' : 'text-[#e8eef6]/42'}`} strokeWidth={1.25} />
        <span className={`text-[9px] tracking-[0.04em] ${on ? 'text-[#C17A4A]' : 'text-[#e8eef6]/38'}`}>{label}</span>
        <span className={`mt-0.5 h-px w-3 rounded-full ${on ? 'bg-[#C17A4A]/80' : 'bg-transparent'}`} />
      </button>
    );
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#8aa0bc]/18 bg-[linear-gradient(180deg,rgba(26,8,10,0.55)_0%,rgba(18,4,6,0.92)_55%,rgba(14,3,5,0.98)_100%)] pb-safe pt-1.5 backdrop-blur-xl">
      <div className="mx-auto flex max-w-md items-end px-1.5">
        <button type="button" onClick={() => (onInicio ? onInicio() : home())} className="flex flex-1 flex-col items-center gap-0.5 py-1">
          <Home className={`h-[1.15rem] w-[1.15rem] ${!doorActive && activeTab === 'feed' ? 'text-[#C17A4A]' : 'text-[#e8eef6]/42'}`} strokeWidth={1.25} />
          <span className={`text-[9px] tracking-[0.04em] ${!doorActive && activeTab === 'feed' ? 'text-[#C17A4A]' : 'text-[#e8eef6]/38'}`}>Inicio</span>
          <span className={`mt-0.5 h-px w-3 rounded-full ${!doorActive && activeTab === 'feed' ? 'bg-[#C17A4A]/80' : 'bg-transparent'}`} />
        </button>
        <button type="button" onClick={home} className="flex flex-1 flex-col items-center gap-0.5 py-1">
          <Search className={`h-[1.15rem] w-[1.15rem] ${!doorActive && activeTab === 'explore' ? 'text-[#C17A4A]' : 'text-[#e8eef6]/42'}`} strokeWidth={1.25} />
          <span className={`text-[9px] tracking-[0.04em] ${!doorActive && activeTab === 'explore' ? 'text-[#C17A4A]' : 'text-[#e8eef6]/38'}`}>Explorar</span>
          <span className={`mt-0.5 h-px w-3 rounded-full ${!doorActive && activeTab === 'explore' ? 'bg-[#C17A4A]/80' : 'bg-transparent'}`} />
        </button>
        {onPropose && (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onPropose();
          }}
          title="Publicar"
          className={`-mt-5 flex h-11 w-11 flex-col items-center justify-center rounded-full border bg-[#2a1216]/95 transition-shadow ${
            doorActive
              ? 'border-[#d4af37]/85 shadow-[0_0_0_1px_rgba(212,175,55,0.35),0_0_18px_rgba(200,133,78,0.35)]'
              : 'border-[#C17A4A]/55 shadow-[0_0_16px_rgba(200,133,78,0.22)]'
          }`}
          aria-label="Publicar"
        >
          <Plus className="h-5 w-5 text-[#e8eef6]" strokeWidth={1.35} />
        </button>
        )}
        {item('chat', 'Mensajes', MessageCircle)}
        {item('dual_profile', 'Perfil', User)}
      </div>
    </nav>
  );
};
