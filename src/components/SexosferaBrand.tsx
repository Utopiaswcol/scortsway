import React from 'react';

/** Brand colors from sexosfera mark / wordmark references. */
export const SEXOSFERA_BLUE = '#2E6FFF';
export const SEXOSFERA_GREEN = '#3DDC64';

type BrandSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const MARK_H: Record<BrandSize, string> = {
  xs: 'h-[1.05rem]',
  sm: 'h-7',
  md: 'h-10',
  lg: 'h-14',
  xl: 'h-[4.75rem]',
};

const WORD_H: Record<BrandSize, string> = {
  xs: 'h-[0.95rem]',
  sm: 'h-[1.15rem]',
  md: 'h-6',
  lg: 'h-9',
  xl: 'h-12',
};

/**
 * Principal logo: bold white X, blue lower-left tip, green accent dot.
 * Proportions matched to the provided sexosfera mark.
 */
export function SexosferaMark({
  className = '',
  size = 'md',
  title = 'sexosfera',
}: {
  className?: string;
  size?: BrandSize;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`${MARK_H[size]} w-auto shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      {/* \ stroke */}
      <path fill="#FFFFFF" d="M24 12 H42 L96 84 V100 H78 L24 28 Z" />
      {/* / stroke — white upper part */}
      <path fill="#FFFFFF" d="M96 12 H78 L60 36 L68 44 L96 12 Z" />
      <path fill="#FFFFFF" d="M60 36 L68 44 L54 58 L46 50 Z" />
      {/* / stroke — blue lower-left tip */}
      <path fill={SEXOSFERA_BLUE} d="M54 58 L46 50 L24 78 V100 H42 Z" />
      {/* Green accent dot above top-right tip */}
      <circle cx="100" cy="12" r="8" fill={SEXOSFERA_GREEN} />
    </svg>
  );
}

/** Wordmark: “sexosfera” with stylized X integrated (blue tip + green dot). */
export function SexosferaWordmark({
  className = '',
  size = 'sm',
  title = 'sexosfera',
}: {
  className?: string;
  size?: BrandSize;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 560 90"
      className={`${WORD_H[size]} w-auto shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <g
        fill="#FFFFFF"
        fontFamily="Outfit, 'Plus Jakarta Sans', system-ui, sans-serif"
        fontWeight="600"
        fontSize="68"
      >
        <text x="0" y="66" letterSpacing="-1.2">
          se
        </text>
        <text x="188" y="66" letterSpacing="-1.2">
          osfera
        </text>
      </g>
      <g transform="translate(108, 12) scale(0.92)">
        <path fill="#FFFFFF" d="M14 4 H28 L64 48 V60 H50 L14 16 Z" />
        <path fill="#FFFFFF" d="M64 4 H50 L42 14 L50 22 Z" />
        <path fill="#FFFFFF" d="M42 14 L50 22 L40 32 L32 24 Z" />
        <path fill={SEXOSFERA_BLUE} d="M40 32 L32 24 L14 46 V60 H28 Z" />
        <circle cx="66" cy="2" r="6" fill={SEXOSFERA_GREEN} />
      </g>
    </svg>
  );
}

/** Splash / cover lockup: mark above wordmark. */
export function SexosferaLockup({
  className = '',
  markSize = 'xl',
  wordSize = 'lg',
}: {
  className?: string;
  markSize?: BrandSize;
  wordSize?: BrandSize;
}) {
  return (
    <div className={`flex flex-col items-center gap-[0.7rem] ${className}`}>
      <SexosferaMark size={markSize} />
      <SexosferaWordmark size={wordSize} />
    </div>
  );
}

/** Compact header brand used on Inicio / Explorar. */
export function SexosferaHeaderBrand({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 opacity-90 ${className}`}>
      <SexosferaMark size="xs" />
      <SexosferaWordmark size="xs" />
    </div>
  );
}
