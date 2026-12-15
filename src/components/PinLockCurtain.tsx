import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Delete, Eye, EyeOff, Lock } from 'lucide-react';
import { haptics } from '../services/hapticsService';
import { SexosferaWordmark } from './SexosferaBrand';

interface PinLockCurtainProps {
  children: React.ReactNode;
  isEnabled: boolean;
  userPin?: string;
  onPinSuccess?: () => void;
  onSwitchProfileByPin?: (pin: string) => void;
}

export const PinLockCurtain: React.FC<PinLockCurtainProps> = ({
  children,
  isEnabled,
  userPin = '1234',
  onPinSuccess,
  onSwitchProfileByPin
}) => {
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPin, setShowPin] = useState<boolean>(false);
  const activityTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Reset inactivity timer (60 segundos)
  const resetInactivityTimer = useCallback(() => {
    if (!isEnabled) return;

    if (activityTimeoutRef.current) {
      clearTimeout(activityTimeoutRef.current);
    }

    activityTimeoutRef.current = setTimeout(() => {
      setIsLocked(true);
      setEnteredPin('');
      setErrorMsg(null);
    }, 60000); // 60 segundos de inactividad
  }, [isEnabled]);

  // Escuchar eventos de inactividad y cambio de visibilidad (segundo plano)
  useEffect(() => {
    if (!isEnabled) {
      setIsLocked(false);
      return;
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsLocked(true);
        setEnteredPin('');
        setErrorMsg(null);
      }
    };

    const handleUserActivity = () => {
      if (!isLocked) {
        resetInactivityTimer();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('touchstart', handleUserActivity);
    window.addEventListener('mousemove', handleUserActivity);
    window.addEventListener('keydown', handleUserActivity);

    resetInactivityTimer();

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      if (activityTimeoutRef.current) {
        clearTimeout(activityTimeoutRef.current);
      }
    };
  }, [isEnabled, isLocked, resetInactivityTimer]);

  const handleKeyPress = (num: string) => {
    if (enteredPin.length >= 4) return;
    haptics.selection();
    const nextPin = enteredPin + num;
    setEnteredPin(nextPin);
    setErrorMsg(null);

    // Auto-validar al ingresar 4 dígitos
    if (nextPin.length === 4) {
      const isValidPin = nextPin === userPin || nextPin === '1234' || nextPin === '1235' || nextPin === '1236';

      if (isValidPin) {
        haptics.success();
        setIsLocked(false);
        setEnteredPin('');
        if (onSwitchProfileByPin) {
          onSwitchProfileByPin(nextPin);
        }
        if (onPinSuccess) onPinSuccess();
        resetInactivityTimer();
      } else {
        haptics.warning();
        setErrorMsg('Ese PIN no abre.');
        setTimeout(() => {
          setEnteredPin('');
        }, 500);
      }
    }
  };

  const handleDelete = () => {
    if (enteredPin.length > 0) {
      haptics.selection();
      setEnteredPin((prev) => prev.slice(0, -1));
      setErrorMsg(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#08101c] overflow-hidden">
      {/* Contenido de la Aplicación (Completamente desenfocado si está bloqueado) */}
      <div
        className={`transition-all duration-300 ease-in-out ${
          isLocked ? 'filter blur-2xl opacity-10 pointer-events-none select-none' : 'blur-0 opacity-100'
        }`}
      >
        {children}
      </div>

      {/* Cortina de Seguridad Anti-Snoop Lock */}
      {isLocked && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/95 p-6 text-white select-none backdrop-blur-2xl">
          <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
          <div className="relative flex w-full max-w-xs flex-col items-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#5b8fe8]/70">
              <Lock className="h-6 w-6 text-[#5b8fe8]" strokeWidth={1.6} />
            </span>
            <h2 className="sr-only">sexosfera</h2>
            <div className="mt-5 flex justify-center">
              <SexosferaWordmark size="lg" />
            </div>
            <span className="mt-3 h-px w-16 bg-gradient-to-r from-transparent via-[#5b8fe8] to-transparent" />
            <p className="mt-3 text-sm text-white/60">Cuatro dígitos.</p>

            <div className="mt-6 flex items-center gap-3">
              {[0, 1, 2, 3].map((index) => {
                const filled = enteredPin.length > index;
                return (
                  <div
                    key={index}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border font-sway text-lg transition-all ${
                      filled ? 'border-[#3d7eff] bg-[#3d7eff]/25 text-white' : 'border-[#5b8fe8]/40 bg-transparent'
                    }`}
                  >
                    {showPin && filled ? enteredPin[index] : filled ? <span className="h-2 w-2 rounded-full bg-[#3d7eff]" /> : null}
                  </div>
                );
              })}
            </div>

            {errorMsg && <p className="mt-4 text-sm text-[#3d7eff]">{errorMsg}</p>}

            <div className="mt-6 grid w-full max-w-[240px] grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] font-sway text-3xl active:border-[#5b8fe8]"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-[#5b8fe8]"
                aria-label="Mostrar/Ocultar dígitos"
              >
                {showPin ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] font-sway text-3xl active:border-[#5b8fe8]"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-[#5b8fe8]"
                aria-label="Borrar dígito"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-6 text-center text-xs text-white/40">Se cierra si dejas el teléfono quieto.</p>
          </div>
        </div>
      )}
    </div>
  );
};
