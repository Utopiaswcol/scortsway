import React from 'react';
import { Lock } from 'lucide-react';
import { SexosferaLockup } from './SexosferaBrand';

interface SwayCoverProps {
  onEnter: () => void;
  onCreate: () => void;
  /** Usuario fantasma: explorar sin cuenta. */
  onGuest?: () => void;
}

export const SwayCover: React.FC<SwayCoverProps> = ({ onEnter, onCreate, onGuest }) => {
  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden bg-[#0c0c0c]">
      <div className="relative w-full shrink-0 phl:hidden" style={{ aspectRatio: '576 / 520' }}>
        <img
          src="/sway-cover-art.jpg"
          alt=""
          width={576}
          height={520}
          decoding="async"
          fetchPriority="high"
          className="block h-full w-full object-cover object-[center_22%]"
          style={{
            filter: 'brightness(0.86) contrast(1.05) saturate(0.42) hue-rotate(188deg) sepia(0.22)',
          }}
          draggable={false}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'rgba(10, 22, 40, 0.32)',
            mixBlendMode: 'multiply',
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-b from-transparent via-[#0c0c0c]/45 to-[#0c0c0c]" />
      </div>

      <div className="relative z-10 -mt-[5%] flex min-h-0 flex-1 flex-col items-center px-[10.8%] pb-[max(1.4rem,env(safe-area-inset-bottom))] phl:mt-0 phl:pb-[max(0.85rem,env(safe-area-inset-bottom))] phl:pt-5">
        <h1 className="sr-only">Scortsway</h1>
        <SexosferaLockup wordSize="xl" className="mt-1 w-full max-w-[16.5rem]" />

        <p className="mt-[7%] phl:mt-3 font-sway text-[clamp(0.95rem,4.1vw,1.08rem)] font-medium leading-none tracking-[0.02em] text-[#d5dde8]">
          Privado. Discreto.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="mt-[7.8%] phl:mt-5 flex h-[6.2%] min-h-[3.35rem] w-[56.5%] max-w-[20.3rem] items-center justify-center rounded-[0.7rem] border border-[#1a4068] bg-[#2a1e18] font-sway text-[clamp(1.02rem,4.4vw,1.15rem)] font-medium tracking-[0.01em] text-[#eef3fa]"
        >
          Crear cuenta
        </button>
        <button
          type="button"
          onClick={onEnter}
          className="mt-[2.2%] flex h-[5.6%] min-h-[3.15rem] w-[56.5%] max-w-[20.3rem] items-center justify-center rounded-[0.7rem] border border-[#2a4468] bg-[#161311] font-sway text-[clamp(1.02rem,4.4vw,1.15rem)] font-medium tracking-[0.01em] text-[#d5dde8]"
        >
          Entrar
        </button>
        {onGuest && (
          <button
            type="button"
            onClick={onGuest}
            className="mt-[2.6%] font-sway text-[0.86rem] tracking-[0.02em] text-[#C17A4A] underline-offset-4 hover:underline"
          >
            Explorar sin cuenta
          </button>
        )}
        <p className="mt-3 max-w-[18rem] text-center text-[0.68rem] leading-snug text-[#e8eef6]/45">
          Regístrate y desbloquea más. Comenta, guarda, ve contenido exclusivo y contacta modelos. 100% anónimo · Rápido · Seguro.
        </p>

        <div className="mt-auto flex flex-col items-center pt-5 phl:pt-3">
          <p className="flex items-center gap-2 font-sway text-[0.78rem] leading-none text-[#b8c4d6]">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} color="#b8c4d6" />
            Privacidad y seguridad garantizadas
          </p>
          <p className="mt-[0.95rem] text-[0.92rem] tracking-[0.2em] text-[#dce4f0]">+18</p>
          <span className="mt-[1.05rem] h-px w-[3.4rem] bg-[#7a90b0]/85" />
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
        <path d="M28 150 C70 40, 150 70, 168 168 C186 266, 120 250, 96 188 C72 126, 70 210, 28 150 Z" fill="#1e4fcc" />
        <path d="M118 168 C150 120, 196 150, 188 214 C180 278, 112 250, 118 168 Z" fill="#1c3a52" />
        <path d="M210 90 C270 20, 360 80, 348 190 C336 300, 250 250, 230 170 C210 90, 190 130, 210 90 Z" fill="#a34b32" />
        <path d="M248 176 C290 130, 350 170, 336 230 C322 290, 250 270, 248 176 Z" fill="#c9843a" opacity="0.85" />
        <path d="M40 420 L120 360 L150 470 L60 520 Z" fill="#14283a" />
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
