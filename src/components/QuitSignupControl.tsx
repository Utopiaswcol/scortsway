import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

/** Styled in-app confirmation modal when exiting or pressing Back during registration. */
export function SignupExitConfirmModal({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#0c0c0c]/70 px-5 pb-10 backdrop-blur-[3px] sm:items-center sm:py-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quit-signup-title"
    >
      <div className="sway-card w-full max-w-md rounded-[1.2rem] border border-[#C17A4A]/35 px-5 py-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[0.75rem] border border-[#C17A4A]/45 bg-[#C17A4A]/14 text-[#C17A4A]">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.9} aria-hidden />
        </div>
        <p id="quit-signup-title" className="font-sway text-[1.45rem] leading-snug text-[#f3ebe3]">
          Estás saliendo del registro de nuestra app. ¿Estás seguro?
        </p>
        <p className="mt-2.5 text-[0.86rem] leading-relaxed text-[#f3ebe3]/68">
          Si sales ahora, <span className="text-[#f3ebe3]/90">perderás el progreso</span> que llevas en el registro.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            className="sway-select sway-select-on flex h-12 w-full items-center justify-center font-sway text-[1.02rem]"
            onClick={onCancel}
          >
            No, continuar
          </button>
          <button
            type="button"
            className="sway-select flex h-12 w-full items-center justify-center font-sway text-[1.02rem] text-[#e0b08a]"
            onClick={onConfirm}
          >
            Sí, salir
          </button>
        </div>
      </div>
    </div>
  );
}

/** Top-right close for mandatory signup / quiz steps. Confirms loss of progress → login. */
export function QuitSignupControl({
  onConfirm,
  onRequestExit,
}: {
  onConfirm: () => void;
  onRequestExit?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Cerrar registro"
        onClick={() => {
          if (onRequestExit) {
            onRequestExit();
            return;
          }
          setOpen(true);
        }}
        className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#b0947a]/28 bg-[#0c0c0c]/55 text-[#f3ebe3]/75 transition-colors hover:border-[#C17A4A]/45 hover:text-[#f3ebe3]"
      >
        <X className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.5} />
      </button>

      {!onRequestExit && (
        <SignupExitConfirmModal
          open={open}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            onConfirm();
          }}
        />
      )}
    </>
  );
}
