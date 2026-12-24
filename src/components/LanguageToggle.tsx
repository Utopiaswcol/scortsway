import React from 'react';
import { Globe } from 'lucide-react';
import { useI18n, type AppLang } from '../sway/i18n';

export interface LanguageToggleProps {
  /** Optional controlled value; defaults to I18nContext. */
  lang?: AppLang;
  /** Optional controlled handler; defaults to I18nContext.setLang. */
  onChange?: (next: AppLang) => void;
  /** Visual density: compact pill for headers/login, default pill, or row for settings/profile. */
  variant?: 'compact' | 'default' | 'row';
  /** Show subtle globe icon inside pill variants. */
  showIcon?: boolean;
  className?: string;
}

/**
 * Minimalist ES | EN language switcher matching Scortsway's dark & copper aesthetic
 * (#C17A4A copper accent, #1c1816 warm obsidian surface, #f3ebe3 ivory ink).
 */
export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  lang: controlledLang,
  onChange,
  variant = 'compact',
  showIcon = false,
  className = '',
}) => {
  const ctx = useI18n();
  const active: AppLang = controlledLang ?? ctx.lang;
  const pick = (next: AppLang) => {
    if (next === active) return;
    if (onChange) onChange(next);
    else ctx.setLang(next);
  };

  if (variant === 'row') {
    return (
      <div
        role="group"
        data-no-i18n="true"
        aria-label={active === 'en' ? 'Language' : 'Idioma'}
        className={`flex items-center justify-between gap-3 rounded-[0.85rem] border border-[#b0947a]/22 bg-[#1c1816]/90 px-3.5 py-2.5 text-[#f3ebe3] ${className}`}
      >
        <span className="inline-flex items-center gap-2 text-[0.84rem] text-[#f3ebe3]/85">
          <Globe className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.65} aria-hidden />
          <span>{active === 'en' ? 'Language' : 'Idioma'}</span>
        </span>
        <span className="inline-flex items-center rounded-full border border-[#C17A4A]/40 bg-[#120f0d] p-0.5">
          {(['es', 'en'] as const).map((code) => {
            const on = active === code;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={on}
                onClick={() => pick(code)}
                className={`rounded-full px-2.5 py-1 text-[0.68rem] font-medium uppercase tracking-[0.12em] transition-colors ${
                  on
                    ? 'bg-[#C17A4A] text-[#16110d] shadow-[0_2px_10px_rgba(193,122,74,0.35)]'
                    : 'text-[#f3ebe3]/62 hover:text-[#f3ebe3]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            );
          })}
        </span>
      </div>
    );
  }

  const isCompact = variant === 'compact';

  return (
    <div
      role="group"
      data-no-i18n="true"
      aria-label={active === 'en' ? 'Select language' : 'Seleccionar idioma'}
      className={`inline-flex shrink-0 items-center rounded-full border border-[#C17A4A]/40 bg-[#1c1816]/90 p-0.5 text-[#f3ebe3] shadow-[0_4px_14px_rgba(0,0,0,0.32)] backdrop-blur-md ${className}`}
    >
      {showIcon && (
        <Globe
          className={`ml-1.5 mr-0.5 shrink-0 text-[#C17A4A]/85 ${isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5'}`}
          strokeWidth={1.7}
          aria-hidden
        />
      )}
      {(['es', 'en'] as const).map((code, idx) => {
        const on = active === code;
        return (
          <React.Fragment key={code}>
            {idx === 1 && (
              <span className="mx-0.5 h-3 w-px bg-[#b0947a]/22" aria-hidden />
            )}
            <button
              type="button"
              aria-pressed={on}
              aria-label={code === 'es' ? 'Español' : 'English'}
              onClick={() => pick(code)}
              className={`rounded-full font-medium uppercase tracking-[0.12em] transition-colors ${
                isCompact ? 'px-2 py-0.5 text-[0.64rem] leading-tight' : 'px-2.5 py-1 text-[0.7rem] leading-tight'
              } ${
                on
                  ? 'bg-[#C17A4A] text-[#16110d] shadow-[0_2px_8px_rgba(193,122,74,0.35)]'
                  : 'text-[#f3ebe3]/65 hover:text-[#f3ebe3]'
              }`}
            >
              {code.toUpperCase()}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default LanguageToggle;
