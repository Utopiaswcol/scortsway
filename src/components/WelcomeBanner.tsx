import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export type WelcomeBannerKind = 'mujer' | 'hombre' | 'pareja' | 'fantasma';

const BANNER_SRC: Record<WelcomeBannerKind, string> = {
  mujer: '/banners/mujer.jpg',
  hombre: '/banners/hombre.jpg',
  pareja: '/banners/pareja.jpg',
  fantasma: '/banners/fantasma.jpg',
};

const BANNER_ALT: Record<WelcomeBannerKind, string> = {
  mujer: 'Tu perfil es la puerta a cientos de oportunidades',
  hombre: 'Tu perfil es la puerta a cientos de oportunidades',
  pareja: 'Tu perfil es la puerta a cientos de oportunidades',
  fantasma: 'Encuentra acompañantes a tu gusto',
};

/** Hit areas over the X and Continuar already drawn on the approved art. */
const HITS: Record<WelcomeBannerKind, { close: string; go: string }> = {
  fantasma: {
    close: 'right-[3%] top-[2.2%] h-[8%] w-[12%]',
    go: 'bottom-[7.5%] left-[11%] h-[8.5%] w-[78%]',
  },
  mujer: {
    close: 'left-[2%] top-[1.6%] h-[7%] w-[12%]',
    go: 'bottom-[15%] left-[5%] h-[8%] w-[52%]',
  },
  hombre: {
    close: 'right-[3%] top-[1.8%] h-[7%] w-[12%]',
    go: 'bottom-[11%] left-[14%] h-[8.5%] w-[72%]',
  },
  pareja: {
    close: 'right-[2.5%] top-[1.8%] h-[7%] w-[12%]',
    go: 'bottom-[13%] left-[9%] h-[9%] w-[82%]',
  },
};

export function creatorBannerKind(modelType?: string | null, profileType?: string | null): WelcomeBannerKind {
  const raw = String(modelType || profileType || '').toLowerCase();
  if (raw === 'hombre') return 'hombre';
  if (raw === 'pareja') return 'pareja';
  return 'mujer';
}

export function WelcomeBanner({
  kind,
  onClose,
  onRegister,
  onExplore,
}: {
  kind: WelcomeBannerKind;
  onClose: () => void;
  onRegister?: () => void;
  onExplore?: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const view = (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label={BANNER_ALT[kind]}>
      <div className="relative max-h-[96dvh] w-full max-w-[26rem] overflow-hidden rounded-[1rem] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <img src={BANNER_SRC[kind]} alt={BANNER_ALT[kind]} className="block max-h-[96dvh] w-full object-contain object-top" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className={`absolute z-10 rounded-full ${HITS[kind].close}`}
        />
        {kind === 'fantasma' ? (
          <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRegister?.();
              }}
              className="h-10 flex-1 rounded-[0.7rem] bg-[#C17A4A] text-[0.82rem] font-medium text-[#16110d]"
            >
              Registrarme
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onExplore?.();
              }}
              className="h-10 flex-1 rounded-[0.7rem] border border-[#C17A4A]/50 bg-[#16110d]/90 text-[0.82rem] font-medium text-[#f0c9a6]"
            >
              Explorar
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#f3ebe3]/35 bg-[#16110d]/90 text-[1rem] text-[#f3ebe3]"
            >
              X
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Continuar"
            className={`absolute z-10 rounded-[0.85rem] ${HITS[kind].go}`}
          />
        )}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(view, document.body) : view;
}
