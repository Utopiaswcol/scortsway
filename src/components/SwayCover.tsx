import React from 'react';
import { Lock } from 'lucide-react';

interface SwayCoverProps {
  onEnter: () => void;
  onCreate: () => void;
}

export const SwayCover: React.FC<SwayCoverProps> = ({ onEnter, onCreate }) => {
  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden bg-[#0c0809]">
      <div className="relative w-full shrink-0" style={{ aspectRatio: '576 / 520' }}>
        <img
          src="/sway-cover-art.jpg"
          alt=""
          width={576}
          height={520}
          decoding="async"
          fetchPriority="high"
          className="block h-full w-full object-cover object-[center_22%]"
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-b from-transparent via-[#0c0809]/45 to-[#0c0809]" />
      </div>

      <div className="relative z-10 -mt-[5%] flex min-h-0 flex-1 flex-col items-center px-[10.8%] pb-[max(1.4rem,env(safe-area-inset-bottom))]">
        <h1
          className="font-sway text-[clamp(3.75rem,15.4vw,4.7rem)] font-semibold leading-none tracking-[0.13em] text-[#f3e2c8]"
          style={{
            textShadow:
              '0 0 10px rgba(243, 226, 200, 0.68), 0 0 28px rgba(218, 193, 162, 0.4), 0 0 54px rgba(218, 193, 162, 0.18)',
            WebkitTextStroke: '0.35px rgba(243, 226, 200, 0.35)',
          }}
        >
          SWAY
        </h1>

        <p className="mt-[7%] font-sway text-[clamp(0.95rem,4.1vw,1.08rem)] font-medium leading-none tracking-[0.02em] text-[#e5d6c8]">
          Privado. Claro. Deseado.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="mt-[7.8%] flex h-[6.2%] min-h-[3.35rem] w-[56.5%] max-w-[20.3rem] items-center justify-center rounded-[0.7rem] border border-[#6a3a32] bg-[#561614] font-sway text-[clamp(1.02rem,4.4vw,1.15rem)] font-medium tracking-[0.01em] text-[#ffe8d6]"
        >
          Crear cuenta
        </button>
        <button
          type="button"
          onClick={onEnter}
          className="mt-[2.2%] flex h-[5.6%] min-h-[3.15rem] w-[56.5%] max-w-[20.3rem] items-center justify-center rounded-[0.7rem] border border-[#5a4b46] bg-[#1f1514] font-sway text-[clamp(1.02rem,4.4vw,1.15rem)] font-medium tracking-[0.01em] text-[#e5d6c8]"
        >
          Entrar
        </button>

        <div className="mt-auto flex flex-col items-center pt-5">
          <p className="flex items-center gap-2 font-sway text-[0.78rem] leading-none text-[#cfc8c0]">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} color="#cfc8c0" />
            Privacidad y seguridad garantizadas
          </p>
          <p className="mt-[0.95rem] text-[0.92rem] tracking-[0.2em] text-[#e9e2da]">+18</p>
          <span className="mt-[1.05rem] h-px w-[3.4rem] bg-[#9e938f]/85" />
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
      <rect width="390" height="640" fill="#070605" />
      <g opacity="0.55">
        <path d="M28 150 C70 40, 150 70, 168 168 C186 266, 120 250, 96 188 C72 126, 70 210, 28 150 Z" fill="#8d3e28" />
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
