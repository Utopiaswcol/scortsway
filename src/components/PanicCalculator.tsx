import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export const PANIC_CODE_KEY = 'sway_panic_code_v1';
export const PANIC_INTRO_SEEN_KEY = 'sway_panic_intro_seen_v1';
export const DEFAULT_PANIC_CODE = '123';

export function hasSeenPanicIntro(): boolean {
  try {
    return localStorage.getItem(PANIC_INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPanicIntroSeen(): void {
  try {
    localStorage.setItem(PANIC_INTRO_SEEN_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function loadPanicCode(): string {
  try {
    const raw = (localStorage.getItem(PANIC_CODE_KEY) || '').trim();
    if (/^\d{2,10}$/.test(raw)) return raw;
  } catch {
    /* ignore */
  }
  return DEFAULT_PANIC_CODE;
}

export function savePanicCode(raw: string): { ok: true; code: string } | { ok: false; error: string } {
  const clean = raw.trim();
  if (!/^\d{2,10}$/.test(clean)) {
    return { ok: false, error: 'Usa solo números (entre 2 y 10 dígitos).' };
  }
  try {
    localStorage.setItem(PANIC_CODE_KEY, clean);
  } catch {
    return { ok: false, error: 'No se pudo guardar el código en este dispositivo.' };
  }
  return { ok: true, code: clean };
}

type Op = '+' | '-' | '×' | '÷';

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  if (Object.is(n, -0)) return '0';
  const rounded = Number(n.toPrecision(12));
  return String(rounded);
}

function compute(a: number, b: number, op: Op): number {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '×') return a * b;
  if (b === 0) return NaN;
  return a / b;
}

/**
 * Full-screen discrete calculator overlay.
 * Zero branding or reference to the app. Exits ONLY when the user enters the exact secret code
 * as a standalone number and presses '='.
 */
export function PanicCalculatorOverlay({
  open,
  onUnlock,
}: {
  open: boolean;
  onUnlock: () => void;
}) {
  const [display, setDisplay] = useState('0');
  const [pendingValue, setPendingValue] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Op | null>(null);
  const [freshInput, setFreshInput] = useState(true);
  const [expressionHint, setExpressionHint] = useState('');
  const [standaloneDigits, setStandaloneDigits] = useState('');

  useEffect(() => {
    if (!open) return;
    const prevTitle = document.title;
    document.title = 'Calculadora';
    // Reset calculator state on every fresh open
    setDisplay('0');
    setPendingValue(null);
    setPendingOp(null);
    setFreshInput(true);
    setExpressionHint('');
    setStandaloneDigits('');
    return () => {
      document.title = prevTitle;
    };
  }, [open]);

  if (!open) return null;

  const isStandalone = pendingOp === null && pendingValue === null;

  const clearAll = () => {
    setDisplay('0');
    setPendingValue(null);
    setPendingOp(null);
    setFreshInput(true);
    setExpressionHint('');
    setStandaloneDigits('');
  };

  const pressDigit = (digit: string) => {
    if (display === 'Error') {
      setDisplay(digit);
      setPendingValue(null);
      setPendingOp(null);
      setFreshInput(false);
      setExpressionHint('');
      setStandaloneDigits(digit);
      return;
    }
    if (freshInput) {
      setDisplay(digit);
      setFreshInput(false);
      if (isStandalone) {
        setExpressionHint('');
        setStandaloneDigits(digit);
      } else {
        setStandaloneDigits('');
      }
      return;
    }
    if (display.replace(/[-.]/g, '').length >= 14) return;
    const next = display === '0' ? digit : `${display}${digit}`;
    setDisplay(next);
    if (isStandalone && !next.includes('.') && !next.includes('-')) {
      setStandaloneDigits((prev) => `${prev}${digit}`);
    } else {
      setStandaloneDigits('');
    }
  };

  const pressDot = () => {
    setStandaloneDigits('');
    if (display === 'Error' || freshInput) {
      setDisplay('0.');
      setFreshInput(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(`${display}.`);
    }
  };

  const pressBackspace = () => {
    if (display === 'Error' || freshInput) {
      setDisplay('0');
      setFreshInput(true);
      setStandaloneDigits('');
      return;
    }
    const next = display.length <= 1 || (display.length === 2 && display.startsWith('-')) ? '0' : display.slice(0, -1);
    setDisplay(next);
    if (next === '0') setFreshInput(true);
    if (isStandalone && standaloneDigits.length > 0) {
      setStandaloneDigits((prev) => prev.slice(0, -1));
    } else {
      setStandaloneDigits('');
    }
  };

  const pressPercent = () => {
    setStandaloneDigits('');
    const num = Number(display);
    if (!Number.isFinite(num)) return;
    const result = pendingValue !== null && (pendingOp === '+' || pendingOp === '-')
      ? (pendingValue * num) / 100
      : num / 100;
    setDisplay(formatNumber(result));
    setFreshInput(false);
  };

  const pressOp = (op: Op) => {
    setStandaloneDigits('');
    if (display === 'Error') return;
    const current = Number(display);
    if (!Number.isFinite(current)) return;
    if (pendingValue !== null && pendingOp !== null && !freshInput) {
      const res = compute(pendingValue, current, pendingOp);
      const formatted = formatNumber(res);
      setDisplay(formatted);
      if (formatted === 'Error') {
        setPendingValue(null);
        setPendingOp(null);
        setExpressionHint('');
        setFreshInput(true);
        return;
      }
      setPendingValue(res);
      setPendingOp(op);
      setExpressionHint(`${formatted} ${op}`);
      setFreshInput(true);
      return;
    }
    setPendingValue(current);
    setPendingOp(op);
    setExpressionHint(`${formatNumber(current)} ${op}`);
    setFreshInput(true);
  };

  const pressEquals = () => {
    // ONLY exact standalone secret code followed by '=' returns to the app.
    if (isStandalone && standaloneDigits !== '' && standaloneDigits === loadPanicCode()) {
      setStandaloneDigits('');
      onUnlock();
      return;
    }
    setStandaloneDigits('');
    if (pendingValue === null || pendingOp === null) return;
    const current = Number(display);
    if (!Number.isFinite(current)) return;
    const res = compute(pendingValue, current, pendingOp);
    const formatted = formatNumber(res);
    setExpressionHint(`${formatNumber(pendingValue)} ${pendingOp} ${formatNumber(current)} =`);
    setDisplay(formatted);
    setPendingValue(null);
    setPendingOp(null);
    setFreshInput(true);
  };

  const btnBase =
    'flex h-16 items-center justify-center rounded-2xl text-[1.45rem] font-medium select-none transition-transform active:scale-95';
  const btnNum = `${btnBase} bg-[#222428] text-[#f4f5f7] hover:bg-[#2b2e33]`;
  const btnFn = `${btnBase} bg-[#32353b] text-[#d8dce2] hover:bg-[#3d4148]`;
  const btnOp = `${btnBase} bg-[#3b6ea5] text-white hover:bg-[#467db8]`;
  const btnEq = `${btnBase} bg-[#2f855a] text-white hover:bg-[#389968]`;

  const returnCode = loadPanicCode();

  const view = (
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-[#111315] text-[#f4f5f7]"
      role="application"
      aria-label="Calculadora"
    >
      <div className="mx-auto flex h-full w-full max-w-sm flex-col justify-between px-5 pb-8 pt-6">
        <div className="flex items-center justify-between text-xs font-medium tracking-wide text-[#8d949e]">
          <span>Calculadora</span>
          <span>Estándar</span>
        </div>

        <div className="my-auto flex flex-col items-end justify-end py-6">
          <div className="min-h-[1.5rem] w-full truncate text-right text-sm text-[#8d949e]" aria-live="off">
            {expressionHint || '\u00A0'}
          </div>
          <div
            data-testid="calc-display"
            className="mt-1 w-full truncate text-right font-mono text-[3.2rem] font-light leading-none tracking-tight text-white"
            aria-live="polite"
          >
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          <button type="button" onClick={clearAll} className={btnFn} aria-label="Limpiar">C</button>
          <button type="button" onClick={pressBackspace} className={btnFn} aria-label="Borrar">⌫</button>
          <button type="button" onClick={pressPercent} className={btnFn} aria-label="Porcentaje">%</button>
          <button type="button" onClick={() => pressOp('÷')} className={btnOp} aria-label="Dividir">÷</button>

          <button type="button" onClick={() => pressDigit('7')} className={btnNum}>7</button>
          <button type="button" onClick={() => pressDigit('8')} className={btnNum}>8</button>
          <button type="button" onClick={() => pressDigit('9')} className={btnNum}>9</button>
          <button type="button" onClick={() => pressOp('×')} className={btnOp} aria-label="Multiplicar">×</button>

          <button type="button" onClick={() => pressDigit('4')} className={btnNum}>4</button>
          <button type="button" onClick={() => pressDigit('5')} className={btnNum}>5</button>
          <button type="button" onClick={() => pressDigit('6')} className={btnNum}>6</button>
          <button type="button" onClick={() => pressOp('-')} className={btnOp} aria-label="Restar">-</button>

          <button type="button" onClick={() => pressDigit('1')} className={btnNum}>1</button>
          <button type="button" onClick={() => pressDigit('2')} className={btnNum}>2</button>
          <button type="button" onClick={() => pressDigit('3')} className={btnNum}>3</button>
          <button type="button" onClick={() => pressOp('+')} className={btnOp} aria-label="Sumar">+</button>

          <button type="button" onClick={() => pressDigit('0')} className={`${btnNum} col-span-2`}>0</button>
          <button type="button" onClick={pressDot} className={btnNum} aria-label="Punto decimal">.</button>
          <button type="button" onClick={pressEquals} className={btnEq} aria-label="Igual">=</button>
        </div>

        <p className="mt-4 text-center text-[0.78rem] font-medium tracking-wide text-[#d8dce2]/85">
          Escribe {returnCode} = y regresas a la app.
        </p>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(view, document.body) : view;
}

/**
 * First-time explanation modal shown before entering the discrete panic calculator.
 */
export function PanicIntroModal({
  open,
  onEnter,
  onClose,
}: {
  open: boolean;
  onEnter: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  const code = loadPanicCode();
  const modal = (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="panic-intro-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[1.15rem] border border-red-500/40 bg-[#16120f] px-5 py-5 text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-red-400">
          SALIDA RÁPIDA DISCRETA
        </p>
        <h2 id="panic-intro-title" className="mt-1.5 font-sway text-[1.5rem] leading-tight text-[#f3ebe3]">
          Botón de pánico (Calculadora)
        </h2>
        <p className="mt-2.5 text-[0.84rem] leading-relaxed text-[#f3ebe3]/78">
          Este botón rojo te lleva de inmediato a una calculadora discreta por si necesitas ocultar la pantalla al instante.
        </p>
        <div className="mt-3 rounded-[0.8rem] border border-red-500/30 bg-red-950/30 px-3.5 py-2.5 text-[0.82rem] text-red-100">
          Para regresar a la app, escribe <span className="font-mono font-semibold text-white">{code}</span> seguido de{' '}
          <span className="font-mono font-semibold text-white">=</span>. Puedes cambiar tu código en Ajustes.
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 flex-1 rounded-[0.65rem] border border-[#b0947a]/30 bg-[#1c1612] text-[0.84rem] text-[#f3ebe3]/80"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={() => {
              markPanicIntroSeen();
              onEnter();
            }}
            className="h-10 flex-1 rounded-[0.65rem] bg-red-600 px-3 text-[0.84rem] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.35)] hover:bg-red-500"
          >
            Ir a la calculadora
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
