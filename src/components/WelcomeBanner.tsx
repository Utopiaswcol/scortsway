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

/** Zona invisible sobre la X ya dibujada en el arte aprobado. */
const CLOSE_HIT: Record<WelcomeBannerKind, string> = {
  fantasma: 'right-[3%] top-[2.2%] h-[8%] w-[12%]',
  mujer: 'left-[2%] top-[1.6%] h-[7%] w-[12%]',
  hombre: 'right-[3%] top-[1.8%] h-[7%] w-[12%]',
  pareja: 'right-[2.5%] top-[1.8%] h-[7%] w-[12%]',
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
        <img src={BANNER_SRC[kind]} alt="" className="block max-h-[96dvh] w-full object-contain object-top" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className={`absolute z-10 rounded-full ${CLOSE_HIT[kind]}`}
        />
        {kind === 'fantasma' ? (
          <div className="absolute left-[18.5%] top-[83.2%] z-10 flex h-[8.2%] w-[63%] gap-1.5 rounded-[0.9rem] bg-[#242424] p-[1.5%]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onExplore?.();
              }}
              className="sway-btn h-full flex-1 rounded-[0.75rem] border border-[#f4f3f4] font-sway text-[clamp(0.88rem,3.4vw,1.08rem)] font-medium tracking-[0.02em] text-[#141414] shadow-[0_6px_14px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.78)] hover:brightness-105 active:translate-y-px"
              style={{ background: 'linear-gradient(180deg, #EAE8E9 0%, #DAD8D9 100%)' }}
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRegister?.();
              }}
              className="sway-btn sway-btn-primary h-full flex-1 rounded-[0.75rem] font-sway text-[clamp(0.88rem,3.4vw,1.08rem)] font-medium tracking-[0.02em]"
            >
              Registrarme
            </button>
          </div>
        ) : kind === 'mujer' ? (
          <button
            type="button"
            onClick={onClose}
            className="sway-btn absolute left-[5.4%] top-[71.5%] z-10 flex h-[8.1%] w-[38.4%] items-center justify-center gap-2 rounded-full border border-[#cbb089] font-sway text-[clamp(1rem,4vw,1.28rem)] font-medium text-[#3a2a18] shadow-[0_6px_14px_rgba(90,60,30,0.12)] hover:brightness-[1.03] active:translate-y-px"
            style={{ background: 'linear-gradient(180deg, #fbeedc 0%, #f3e3cc 100%)' }}
          >
            Continuar <span aria-hidden>→</span>
          </button>
        ) : kind === 'hombre' ? (
          <button
            type="button"
            onClick={onClose}
            className="sway-btn absolute left-[19.5%] top-[84.3%] z-10 flex h-[7.4%] w-[61%] items-center justify-center gap-2 rounded-[0.85rem] border border-[#3a3a3a] font-sway text-[clamp(1rem,4vw,1.25rem)] font-medium text-white shadow-[0_8px_16px_rgba(0,0,0,0.28)] hover:brightness-110 active:translate-y-px"
            style={{ background: 'linear-gradient(180deg, #333335 0%, #1e1f21 100%)' }}
          >
            Continuar <span aria-hidden>→</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="sway-btn absolute left-[19.2%] top-[83.6%] z-10 flex h-[7.4%] w-[60.4%] items-center justify-center gap-2 rounded-[0.85rem] border border-[#6a5844] font-sway text-[clamp(1rem,4vw,1.25rem)] font-medium text-[#f3ebe3] shadow-[0_8px_16px_rgba(40,24,12,0.28)] hover:brightness-110 active:translate-y-px"
            style={{ background: 'linear-gradient(180deg, #3a2c20 0%, #2a2118 100%)' }}
          >
            Continuar <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(view, document.body) : view;
}
