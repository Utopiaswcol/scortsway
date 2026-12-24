import React from 'react';
import { BookOpen, Calculator, Home, MessageCircle, Plus, Search, User } from 'lucide-react';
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
  | 'feed'
  | 'education';

/** Menú según el tipo de cuenta: creadora (Inicio, Educación, +, Mensajes, Perfil) o usuario (Inicio, Explorar, Mensajes, Perfil). */
export type NavAudience = 'creadora' | 'usuario';

interface BottomNavProps {
  activeTab: MainAppTab;
  setActiveTab: (tab: MainAppTab) => void;
  audience?: NavAudience;
  onNotify?: () => void;
  onPropose?: () => void;
  onLeave?: () => void;
  onHome?: () => void;
  onInicio?: () => void;
  onPanic?: () => void;
  doorActive?: boolean;
  className?: string;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  audience = 'usuario',
  onPropose,
  onLeave,
  onHome,
  onInicio,
  onPanic,
  doorActive = false,
  className = ''
}) => {
  const go = (tab: MainAppTab) => {
    haptics.selection();
    onLeave?.();
    setActiveTab(tab);
  };

  const explore = () => {
    haptics.selection();
    onLeave?.();
    onHome?.();
    setActiveTab('explore');
  };

  const inicio = () => {
    if (onInicio) onInicio();
    else go('feed');
  };

  const item = (tab: MainAppTab, label: string, icon: typeof Home, onClick: () => void = () => go(tab)) => {
    const on = !doorActive && activeTab === tab;
    const Icon = icon;
    return (
      <button type="button" onClick={onClick} className="flex flex-1 flex-col items-center gap-0.5 py-1">
        <Icon className={`h-[1.15rem] w-[1.15rem] ${on ? 'text-[#C17A4A]' : 'text-[#f3ebe3]/58'}`} strokeWidth={1.25} />
        <span className={`text-[9px] tracking-[0.04em] ${on ? 'text-[#C17A4A]' : 'text-[#f3ebe3]/54'}`}>{label}</span>
        <span className={`mt-0.5 h-px w-3 rounded-full ${on ? 'bg-[#C17A4A]/80' : 'bg-transparent'}`} />
      </button>
    );
  };

  return (
    <nav className={`sway-bottom-nav fixed bottom-0 left-0 right-0 z-40 ${className} pb-safe pt-1.5 backdrop-blur-xl`}>
      <div className="mx-auto flex max-w-md items-end px-1.5">
        {item('feed', 'Inicio', Home, inicio)}
        {audience === 'creadora'
          ? item('education', 'Educación', BookOpen)
          : item('explore', 'Explorar', Search, explore)}
        {onPropose && (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            onPropose();
          }}
          title="Publicar"
          className={`-mt-5 flex h-11 w-11 flex-col items-center justify-center rounded-full border bg-[#1c1816]/95 transition-shadow ${
            doorActive
              ? 'border-[#d4af37]/85 shadow-[0_0_0_1px_rgba(212,175,55,0.35),0_0_18px_rgba(193,122,74,0.35)]'
              : 'border-[#C17A4A]/55 shadow-[0_0_16px_rgba(193,122,74,0.22)]'
          }`}
          aria-label="Publicar"
        >
          <Plus className="h-5 w-5 text-[#f3ebe3]" strokeWidth={1.35} />
        </button>
        )}
        {item('chat', 'Mensajes', MessageCircle)}
        {item('dual_profile', 'Perfil', User)}
        {onPanic && (
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              onPanic();
            }}
            aria-label="Calculadora"
            title="Calculadora"
            className="flex flex-1 flex-col items-center gap-0.5 py-1"
          >
            <Calculator className="h-[1.15rem] w-[1.15rem] text-[#f3ebe3]/52 transition-colors hover:text-[#f3ebe3]/80" strokeWidth={1.25} />
            <span className="text-[9px] tracking-[0.04em] text-[#f3ebe3]/44">Calc</span>
            <span className="mt-0.5 h-px w-3 rounded-full bg-transparent" />
          </button>
        )}
      </div>
    </nav>
  );
};
