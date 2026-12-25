import React from 'react';
import { Bell, BookOpen, Home, MessageCircle, Plus, Search, Settings, User } from 'lucide-react';
import type { MainAppTab, NavAudience } from './BottomNav';
import { LanguageToggle } from './LanguageToggle';

interface SwayDesktopNavProps {
  activeTab: MainAppTab;
  onTab: (tab: MainAppTab) => void;
  audience: NavAudience;
  alias?: string;
  photo?: string;
  noticeUnread?: number;
  noticesOpen?: boolean;
  settingsOpen?: boolean;
  composeOpen?: boolean;
  onNotify?: () => void;
  onSettings?: () => void;
  onPropose?: () => void;
}

/**
 * Tablet (≥768px): riel de iconos. Escritorio (≥1024px): barra lateral con textos.
 * Teléfono en horizontal: riel delgado solo con iconos. En móvil vertical se usa BottomNav.
 */
export const SwayDesktopNav: React.FC<SwayDesktopNavProps> = ({
  activeTab,
  onTab,
  audience,
  alias,
  photo,
  noticeUnread = 0,
  noticesOpen = false,
  settingsOpen = false,
  composeOpen = false,
  onNotify,
  onSettings,
  onPropose,
}) => {
  const overlay = noticesOpen || settingsOpen || composeOpen;
  const item = (key: string, label: string, Icon: typeof Home, on: boolean, onClick: () => void, badge = 0) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-current={on ? 'page' : undefined}
      aria-label={label}
      title={label}
      className={`group relative flex w-full flex-col items-center gap-1 rounded-[0.8rem] px-1 py-2.5 text-center transition-colors duration-150 lg:flex-row lg:gap-3.5 lg:px-3.5 lg:py-2.5 lg:text-left phl:gap-0 phl:rounded-[0.65rem] phl:py-[0.45rem] ${
        on ? 'bg-[#C17A4A]/[0.13] text-[#f6e6d8]' : 'text-[#f3ebe3]/68 hover:bg-[#C17A4A]/[0.06] hover:text-[#f3ebe3]'
      }`}
    >
      <span
        className={`absolute left-0 top-1/2 hidden h-6 w-[3px] -translate-y-1/2 rounded-r-full transition-opacity lg:block ${on ? 'bg-[#C17A4A] opacity-100' : 'opacity-0'}`}
        aria-hidden
      />
      <span className="relative">
        <Icon className={`h-[1.3rem] w-[1.3rem] phl:h-[1.2rem] phl:w-[1.2rem] ${on ? 'text-[#C17A4A]' : ''}`} strokeWidth={on ? 1.6 : 1.35} />
        {badge > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C17A4A] px-1 text-[0.55rem] font-semibold tabular-nums text-[#16110d]">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </span>
      <span className="text-[0.62rem] tracking-[0.04em] lg:text-[0.95rem] lg:tracking-[0.01em] phl:sr-only">{label}</span>
    </button>
  );

  return (
    <aside
      aria-label="Navegación principal"
      className="relative z-30 hidden h-full w-[5.75rem] shrink-0 flex-col border-r border-[#b0947a]/14 bg-[linear-gradient(180deg,rgba(24,20,18,0.86)_0%,rgba(14,12,11,0.92)_100%)] backdrop-blur-xl md:flex lg:w-[15.5rem] xl:w-[17rem] phl:flex phl:w-[3.6rem]"
    >
      <div className="flex h-[5.25rem] shrink-0 items-center justify-center px-3 lg:justify-start lg:px-6 phl:h-11 phl:px-1">
        <button type="button" onClick={() => onTab('feed')} className="text-left" aria-label="Scortsway · Inicio">
          <span className="font-sway text-[2rem] leading-none text-[#C17A4A] lg:hidden phl:text-[1.55rem]">S</span>
          <span className="hidden lg:block">
            <span className="block font-sway text-[1.7rem] leading-none tracking-[0.1em] text-[#f3ebe3]">Scortsway</span>
            <span className="mt-1.5 block text-[0.58rem] tracking-[0.22em] text-[#C17A4A]/80">PRIVADO · DISCRETO</span>
          </span>
        </button>
      </div>

      <nav className="scrollbar-none flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 lg:px-3 phl:gap-0.5 phl:px-1.5">
        {item('feed', 'Inicio', Home, !overlay && activeTab === 'feed', () => onTab('feed'))}
        {audience === 'creadora'
          ? item('education', 'Educación', BookOpen, !overlay && activeTab === 'education', () => onTab('education'))
          : item('explore', 'Explorar', Search, !overlay && activeTab === 'explore', () => onTab('explore'))}
        {item('chat', 'Mensajes', MessageCircle, !overlay && activeTab === 'chat', () => onTab('chat'))}
        {onNotify && item('notices', 'Notificaciones', Bell, noticesOpen, onNotify, noticeUnread)}
        {item('profile', 'Perfil', User, !overlay && activeTab === 'dual_profile', () => onTab('dual_profile'))}
        {onSettings && item('settings', 'Ajustes', Settings, settingsOpen, onSettings)}

        {onPropose && (
          <button
            type="button"
            onClick={onPropose}
            title="Publicar"
            aria-label="Publicar"
            className={`mx-auto mt-4 flex h-12 w-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#d08a58_0%,#C17A4A_100%)] text-[#16110d] shadow-[0_10px_26px_rgba(193,122,74,0.28)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-[0_14px_30px_rgba(193,122,74,0.38)] lg:h-11 lg:w-full lg:rounded-[0.8rem] phl:mt-1.5 phl:h-9 phl:w-9 ${
              composeOpen ? 'ring-2 ring-[#f0c9a6]/70' : ''
            }`}
          >
            <Plus className="h-5 w-5" strokeWidth={1.9} />
            <span className="hidden text-[0.95rem] font-medium tracking-[0.02em] lg:inline">Publicar</span>
          </button>
        )}
      </nav>

      <div className="shrink-0 border-t border-[#b0947a]/12 px-2 py-3 lg:px-3 phl:hidden">
        <div className="mb-2 hidden justify-center lg:flex lg:justify-start lg:px-3">
          <LanguageToggle variant="compact" showIcon />
        </div>
        <button
          type="button"
          onClick={() => onTab('dual_profile')}
          className="flex w-full items-center justify-center gap-3 rounded-[0.8rem] px-1 py-2 transition-colors hover:bg-white/[0.04] lg:justify-start lg:px-3"
          title={alias || 'Mi perfil'}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C17A4A]/40 bg-[#1c1816]">
            {photo ? (
              <img src={photo} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="font-sway text-lg text-[#C17A4A]">{(alias || '?').slice(0, 1)}</span>
            )}
          </span>
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate font-sway text-[1.1rem] leading-tight text-[#f3ebe3]">{alias || 'Mi perfil'}</span>
            <span className="block text-[0.66rem] tracking-[0.06em] text-[#f3ebe3]/72">{audience === 'creadora' ? 'Creadora' : 'Usuario'} · +18</span>
          </span>
        </button>
      </div>
    </aside>
  );
};
