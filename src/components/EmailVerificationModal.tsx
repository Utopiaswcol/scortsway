import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { swayApi, type SwayPerson } from '../sway/client';

/** Pantalla obligatoria del código de 6 dígitos. No hay salida al perfil hasta verificar. */
export function EmailVerificationModal({
  email,
  initialResendsLeft,
  initialDevCode,
  initialSent,
  onResendsChange,
  onVerified,
  onExit,
}: {
  email: string;
  initialResendsLeft: number;
  initialDevCode?: string;
  initialSent?: boolean;
  onResendsChange: (left: number) => void;
  onVerified: (profile: SwayPerson) => void;
  onExit: () => void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendsLeft, setResendsLeft] = useState(Math.max(0, Math.min(3, initialResendsLeft)));
  const [devCode, setDevCode] = useState(initialDevCode || '');
  const [sent, setSent] = useState(Boolean(initialSent));
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleVerify = async () => {
    const clean = code.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setError('Ingresa un código válido de 6 dígitos.');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const result = await swayApi.verifyEmail(clean);
      onVerified(result.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código incorrecto. Revisa tu correo e intenta de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (resending || resendsLeft <= 0) return;
    setResending(true);
    setError('');
    setInfo('');
    try {
      const result = await swayApi.resendEmailCode();
      const left = Math.max(0, Number(result.resendsLeft ?? 0));
      setResendsLeft(left);
      onResendsChange(left);
      if (result.devCode) setDevCode(result.devCode);
      setSent(Boolean(result.sent) || Boolean(result.devCode));
      setInfo(result.sent ? 'Te enviamos un nuevo código a tu correo.' : 'Se generó un código nuevo.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo reenviar el código.';
      if (msg.includes('máximo de 3')) {
        setResendsLeft(0);
        onResendsChange(0);
      }
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-verify-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0c0c] px-4"
    >
      <div className="w-full max-w-sm rounded-[1rem] border border-[#C17A4A]/40 bg-[#16120f] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C17A4A]/45 bg-[#C17A4A]/14 text-[#C17A4A]">
          <Mail className="h-5 w-5" strokeWidth={1.85} aria-hidden />
        </div>
        <h2 id="email-verify-title" className="mt-4 font-sway text-[1.45rem] font-medium leading-snug text-[#f3ebe3]">
          Verifica tu correo para entrar
        </h2>
        {email && (
          <p className="mt-1.5 break-all text-sm font-medium text-[#f0c9a6]">{email}</p>
        )}
        <p className="mt-2 text-sm leading-relaxed text-[#f3ebe3]/78">
          {sent
            ? 'Ingresa el código de 6 dígitos que enviamos a tu correo. Expira en 30 minutos.'
            : 'La cuenta quedó creada. En este entorno el correo todavía no está configurado, así que el mensaje no salió.'}
        </p>
        {devCode && (
          <p className="mt-3 rounded-[0.55rem] border border-[#C17A4A]/35 bg-[#1d1713] px-3 py-2 text-sm text-[#f6dcc4]">
            Código de prueba local: <span className="font-mono tracking-[0.2em]">{devCode}</span>
          </p>
        )}

        <div className="mt-5">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(digits);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && code.length === 6 && !busy) {
                void handleVerify();
              }
            }}
            placeholder="000000"
            aria-label="Código de 6 dígitos"
            className="w-full rounded-[0.65rem] border border-[#b0947a]/35 bg-[#0e0c0a] px-4 py-3.5 text-center font-mono text-[1.85rem] font-semibold tracking-[0.42em] text-[#f6dcc4] placeholder:text-[#f3ebe3]/55 focus:border-[#C17A4A] focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-[0.55rem] border border-[#e08b78]/45 bg-[#2b1714]/90 px-3 py-2 text-xs text-[#f5c4b8]">
            {error}
          </p>
        )}
        {info && !error && (
          <p role="status" className="mt-3 rounded-[0.55rem] border border-[#6cb88a]/40 bg-[#14261c]/85 px-3 py-2 text-xs text-[#b7e8c9]">
            {info}
          </p>
        )}

        <button
          type="button"
          disabled={busy || code.length !== 6}
          onClick={() => void handleVerify()}
          className="sway-btn sway-btn-primary mt-5 h-12 w-full text-base font-medium disabled:opacity-40"
        >
          {busy ? 'Verificando…' : 'Verificar'}
        </button>

        <button
          type="button"
          disabled={resending || resendsLeft <= 0}
          onClick={() => void handleResend()}
          className="mt-3 flex h-10 w-full items-center justify-center rounded-[0.55rem] border border-[#b0947a]/28 bg-[#1d1713] px-3 text-sm text-[#f0c9a6] transition-colors hover:border-[#C17A4A]/55 disabled:opacity-40"
        >
          {resending
            ? 'Reenviando…'
            : resendsLeft > 0
              ? `Reenviar código (${resendsLeft}/3)`
              : 'Sin reenvíos disponibles'}
        </button>

        <button
          type="button"
          onClick={onExit}
          className="mt-4 text-sm text-[#f3ebe3]/78 underline-offset-4 hover:text-[#f3ebe3] hover:underline"
        >
          Salir y verificar después
        </button>
      </div>
    </div>
  );
}
