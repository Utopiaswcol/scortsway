import React, { useState } from 'react';
import { X } from 'lucide-react';

/** Top-right close for mandatory signup / quiz steps. Confirms loss of progress → login. */
export function QuitSignupControl({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Cerrar registro"
        onClick={() => setOpen(true)}
        className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#b0947a]/28 bg-[#0c0c0c]/55 text-[#e8eef6]/75 transition-colors hover:border-[#C17A4A]/45 hover:text-[#e8eef6]"
      >
        <X className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.5} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#0c0c0c]/55 px-5 pb-10 backdrop-blur-[3px] sm:items-center sm:py-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quit-signup-title"
        >
          <div className="sway-card w-full max-w-md rounded-[1.2rem] px-5 py-6 text-center">
            <p id="quit-signup-title" className="font-sway text-[1.65rem] leading-snug text-[#e8eef6]">
              ¿Salir del registro?
            </p>
            <p className="mt-3 text-[0.9rem] leading-relaxed text-[#e8eef6]/68">
              Estas preguntas son obligatorias: afinan lo que ves y cuidan la calidad de Scortsway.
              Si sales ahora, <span className="text-[#e8eef6]/88">perderás el progreso</span> y te
              enviaremos a Entrar.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                className="sway-select sway-select-on flex h-12 w-full items-center justify-center font-sway text-[1.02rem]"
                onClick={() => setOpen(false)}
              >
                Seguir con el test
              </button>
              <button
                type="button"
                className="sway-select flex h-12 w-full items-center justify-center font-sway text-[1.02rem] text-[#e0b08a]"
                onClick={() => {
                  setOpen(false);
                  onConfirm();
                }}
              >
                Salir y perder progreso
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
