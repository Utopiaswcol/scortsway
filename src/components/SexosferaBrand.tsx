import React from 'react';

/** Temporary Scortsway wordmark while the new brand assets are prepared. */
export const SEXOSFERA_MARK_SRC = '/brand/sexosfera-mark.png';
export const SEXOSFERA_WORDMARK_SRC = '/brand/sexosfera-wordmark.png';

type BrandSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const WORD_SIZE: Record<BrandSize, string> = {
  xs: 'text-[0.95rem]',
  sm: 'text-[1.15rem]',
  md: 'text-[1.45rem]',
  lg: 'text-[1.85rem]',
  xl: 'text-[2.35rem]',
};

export function SexosferaMark({
  className = '',
  size = 'md',
  title = 'Scortsway',
}: {
  className?: string;
  size?: BrandSize;
  title?: string;
}) {
  return (
    <span className={`font-sway tracking-[0.08em] text-[#C17A4A] ${WORD_SIZE[size]} ${className}`} aria-label={title}>
      {title}
    </span>
  );
}

export function SexosferaWordmark({
  className = '',
  size = 'lg',
  title = 'Scortsway',
}: {
  className?: string;
  size?: BrandSize;
  title?: string;
}) {
  return (
    <span className={`font-sway tracking-[0.12em] text-[#f3ebe3] ${WORD_SIZE[size]} ${className}`} aria-label={title}>
      {title}
    </span>
  );
}

export function SexosferaLockup({
  className = '',
  wordSize = 'xl',
}: {
  className?: string;
  markSize?: BrandSize;
  wordSize?: BrandSize;
}) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <SexosferaWordmark size={wordSize} />
    </div>
  );
}

export function SexosferaHeaderBrand({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center ${className}`}>
      <SexosferaMark size="xs" />
    </div>
  );
}
