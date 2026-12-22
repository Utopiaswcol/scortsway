import React from 'react';
import { BadgeCheck, Lock, MessagesSquare } from 'lucide-react';

/**
 * Marco de las pantallas previas a la app (portada, entrar, registro, consentimiento).
 * Móvil: transparente. Tablet: la pantalla va en una tarjeta centrada. Escritorio: panel de marca a la izquierda.
 * Teléfono en horizontal: panel de marca compacto a la izquierda y la pantalla desplazable a la derecha.
 */
export function SwayGateFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-dvh w-full md:flex md:overflow-hidden phl:flex phl:overflow-hidden">
      <div className="pointer-events-none absolute inset-0 hidden sway-app-backdrop md:block phl:block" />
      <div className="pointer-events-none absolute inset-0 hidden sway-app-texture md:block phl:block" />

      <aside className="relative hidden overflow-hidden lg:flex lg:w-[48%] lg:flex-col lg:justify-between lg:p-12 xl:w-[52%] xl:p-16 phl:flex phl:w-[38%] phl:flex-col phl:justify-between phl:py-6 phl:pl-[max(1.5rem,var(--sal))] phl:pr-6">
        <img
          src="/sway-cover-art.jpg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_22%] opacity-60"
          style={{ filter: 'brightness(0.7) contrast(1.05) saturate(0.4) hue-rotate(188deg) sepia(0.25)' }}
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,rgba(12,12,12,0.25)_0%,rgba(12,12,12,0.55)_55%,#0c0c0c_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_10%_0%,rgba(193,122,74,0.28),transparent_60%)]" />

        <div className="relative">
          <p className="font-sway text-[2.1rem] leading-none tracking-[0.12em] text-[#f3ebe3] phl:text-[1.6rem]">Scortsway</p>
          <p className="mt-2 text-[0.66rem] tracking-[0.26em] text-[#C17A4A] phl:mt-1.5 phl:text-[0.56rem]">PRIVADO · DISCRETO · +18</p>
        </div>

        <div className="relative max-w-[30rem]">
          <h2 className="font-sway text-[clamp(2.6rem,4.2vw,3.9rem)] font-medium leading-[1.02] tracking-[0.005em] text-[#f6efe8] phl:text-[clamp(1.35rem,3.2vw,1.85rem)] phl:leading-[1.08]">
            Modelos y creadoras,
            <span className="block text-[#e0a77c]">con la discreción que mereces.</span>
          </h2>
          <ul className="mt-9 space-y-4 text-[0.95rem] text-[#e8eef6]/72 phl:hidden">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C17A4A]/40 bg-[#C17A4A]/10">
                <BadgeCheck className="h-4 w-4 text-[#e0a77c]" strokeWidth={1.6} />
              </span>
              Perfiles verificados por la app y la comunidad
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C17A4A]/40 bg-[#C17A4A]/10">
                <MessagesSquare className="h-4 w-4 text-[#e0a77c]" strokeWidth={1.6} />
              </span>
              Mensajes privados, sin exponer tu número
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C17A4A]/40 bg-[#C17A4A]/10">
                <Lock className="h-4 w-4 text-[#e0a77c]" strokeWidth={1.6} />
              </span>
              Tu ubicación y tus datos nunca se publican
            </li>
          </ul>
        </div>

        <p className="relative text-[0.72rem] tracking-[0.08em] text-[#e8eef6]/38 phl:text-[0.62rem]">Solo para mayores de 18 años.</p>
      </aside>

      <div className="relative h-full md:flex md:min-w-0 md:flex-1 md:items-center md:justify-center md:p-8 phl:flex phl:min-w-0 phl:flex-1 phl:p-0">
        <div className="sway-gate-card relative h-full w-full">{children}</div>
      </div>
    </div>
  );
}
