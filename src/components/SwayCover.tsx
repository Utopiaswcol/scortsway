import React from 'react';
import { Lock } from 'lucide-react';
import { SexosferaLockup } from './SexosferaBrand';
import { LanguageToggle } from './LanguageToggle';

interface SwayCoverProps {
  /** Iniciar registro normal (pregunta acompañante o usuario). */
  onCreate?: () => void;
  /** Ir a iniciar sesión. */
  onLogin?: () => void;
  /** Usuario fantasma: explorar sin cuenta. */
  onExplore?: () => void;
  /** Aliases legacy para compatibilidad con usos existentes. */
  onEnter?: () => void;
  onGuest?: () => void;
}

export const SwayCover: React.FC<SwayCoverProps> = ({
  onCreate,
  onLogin,
  onExplore,
  onEnter,
  onGuest,
}) => {
  const handleLogin = onLogin ?? onEnter;
  const handleExplore = onExplore ?? onGuest;

  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto overflow-x-hidden bg-[#0c0c0c]">
      <div className="absolute right-4 top-4 z-20">
        <LanguageToggle variant="compact" />
      </div>
      <div className="relative w-full max-h-[40svh] shrink-0 overflow-hidden phl:hidden" style={{ aspectRatio: '576 / 520' }}>
        <img
          src="/sway-cover-art.jpg"
          alt=""
          width={576}
          height={520}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[center_22%]"
          style={{
            filter: 'brightness(0.9) contrast(1.05) saturate(0.58) sepia(0.14)',
          }}
          draggable={false}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'rgba(28, 18, 12, 0.16)',
            mixBlendMode: 'multiply',
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-transparent via-[#0c0c0c]/40 to-[#0c0c0c]" />
      </div>

      <div className="relative z-10 -mt-[5%] flex min-h-0 flex-1 flex-col items-center px-[9%] pb-[max(1.25rem,env(safe-area-inset-bottom))] phl:mt-0 phl:pb-[max(0.85rem,env(safe-area-inset-bottom))] phl:pt-4">
        <h1 className="sr-only">Scortsway</h1>
        <SexosferaLockup wordSize="xl" className="mt-1 w-full max-w-[16.5rem]" />

        <p className="mt-4 phl:mt-2.5 font-sway text-[clamp(0.95rem,4.1vw,1.08rem)] font-medium leading-none tracking-[0.02em] text-[#e8ddd4]">
          Privado. Discreto.
        </p>

        <div className="mt-5 phl:mt-3.5 flex w-full max-w-[19rem] flex-col gap-2.5">
          <button
            type="button"
            onClick={onCreate}
            className="sway-btn flex min-h-[3.6rem] w-full flex-col gap-0.5 border border-[#d4a07a]/65 bg-[#C17A4A] px-4 py-2.5 text-[#16110d] shadow-[0_8px_22px_rgba(193,122,74,0.28),inset_0_1px_0_rgba(255,236,220,0.28)] hover:bg-[#cc8554]"
          >
            <span className="font-sway text-[clamp(1.04rem,4.3vw,1.16rem)] font-semibold leading-tight tracking-[0.01em]">
              Regístrate
            </span>
            <span className="text-[0.72rem] font-medium leading-tight tracking-[0.01em] text-[#16110d]/80">
              Acompañante o usuario
            </span>
          </button>
          <button
            type="button"
            onClick={handleLogin}
            className="sway-btn flex min-h-[3.6rem] w-full flex-col gap-0.5 border border-[#d4a07a]/75 bg-[#241c17] px-4 py-2.5 text-[#f7ede3] shadow-[0_8px_22px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,236,220,0.14)] hover:border-[#e0a77c] hover:bg-[#2d231c]"
          >
            <span className="font-sway text-[clamp(1.04rem,4.3vw,1.16rem)] font-medium leading-tight tracking-[0.01em]">
              Entrar
            </span>
            <span className="text-[0.72rem] font-normal leading-tight tracking-[0.01em] text-[#e8ddd4]/74">
              Exclusivo para usuarios registrados
            </span>
          </button>
          {handleExplore && (
            <button
              type="button"
              onClick={handleExplore}
              className="sway-btn flex min-h-[3.15rem] w-full border border-[#C17A4A] bg-[#C17A4A]/18 font-sway text-[clamp(1.02rem,4.3vw,1.14rem)] font-medium tracking-[0.01em] text-[#f0c9a6] shadow-[0_10px_24px_rgba(193,122,74,0.2)] hover:bg-[#C17A4A]/26"
            >
              Explorar sin cuenta
            </button>
          )}
        </div>

        <p className="mt-3 max-w-[18.5rem] text-center text-[0.7rem] leading-snug text-[#f3ebe3]/62">
          Puedes explorar sin cuenta. El registro es rápido cuando quieras chatear, comentar o guardar.
        </p>

        <div className="mt-auto flex flex-col items-center pt-4 phl:pt-2.5">
          <p className="flex items-center gap-2 font-sway text-[0.78rem] leading-none text-[#c4b8ae]">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} color="#c4b8ae" />
            Privacidad y seguridad garantizadas
          </p>
          <p className="mt-3 text-[0.92rem] tracking-[0.2em] text-[#f3ebe3]/88">+18</p>
          <span className="mt-3 h-px w-[3.4rem] bg-[#b0947a]/85" />
        </div>
      </div>
    </div>
  );
};

export function SwayMural({ className = 'h-[68%] w-full' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 390 640"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="390" height="640" fill="#0c0c0c" />
      <g opacity="0.55">
        <path d="M28 150 C70 40, 150 70, 168 168 C186 266, 120 250, 96 188 C72 126, 70 210, 28 150 Z" fill="#C17A4A" />
        <path d="M118 168 C150 120, 196 150, 188 214 C180 278, 112 250, 118 168 Z" fill="#3a2a22" />
        <path d="M210 90 C270 20, 360 80, 348 190 C336 300, 250 250, 230 170 C210 90, 190 130, 210 90 Z" fill="#a34b32" />
        <path d="M248 176 C290 130, 350 170, 336 230 C322 290, 250 270, 248 176 Z" fill="#c9843a" opacity="0.85" />
        <path d="M40 420 L120 360 L150 470 L60 520 Z" fill="#2a221c" />
        <path d="M230 430 L320 390 L340 500 L240 530 Z" fill="#6e3424" />
      </g>
      <g stroke="#f2efe6" strokeWidth="1.15" fill="none" opacity="0.8">
        <path d="M40 80 C90 40, 150 70, 170 140 C190 210, 150 280, 120 340 C90 400, 70 470, 80 540" />
        <path d="M70 120 C110 90, 160 110, 175 170" />
        <path d="M118 168 C140 150, 168 160, 176 196 C184 232, 160 250, 132 246 C104 242, 96 210, 118 168 Z" />
        <path d="M132 198 C140 194, 156 194, 166 200" />
        <path d="M124 230 C140 238, 160 236, 172 222" />
        <path d="M150 250 L146 290 L168 286" />
        <path d="M200 70 C250 30, 330 60, 350 150 C370 240, 340 320, 300 390 C260 460, 240 520, 250 600" />
        <path d="M230 130 C270 100, 320 120, 338 180" />
        <path d="M248 176 C278 150, 324 168, 332 214 C340 260, 300 286, 262 274 C224 262, 220 210, 248 176 Z" />
        <path d="M268 214 C278 208, 300 208, 318 216" />
        <path d="M258 248 C280 260, 310 256, 328 238" />
        <path d="M300 280 L310 340 L286 360" />
        <circle cx="300" cy="430" r="36" />
        <circle cx="300" cy="430" r="14" />
        <path d="M250 430 h100" />
      </g>
      <g stroke="#a56a45" strokeWidth="0.7" fill="none" opacity="0.55">
        <path d="M20 40 L90 160 L40 240 L120 300 L60 420" />
        <path d="M180 20 L210 140 L250 90 L300 200 L360 80 L380 220" />
        <path d="M30 300 L140 260 L200 340 L120 390" />
        <path d="M220 360 L280 320 L340 400 L260 470" />
        <path d="M10 500 L80 460 L160 520 L90 580" />
      </g>
    </svg>
  );
}
