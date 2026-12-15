import React from 'react';

/** Exact brand assets extracted from the provided sexosfera references. */
export const SEXOSFERA_MARK_SRC = '/brand/sexosfera-mark.png';
export const SEXOSFERA_WORDMARK_SRC = '/brand/sexosfera-wordmark.png';

type BrandSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const MARK_H: Record<BrandSize, string> = {
  xs: 'h-6',
  sm: 'h-8',
  md: 'h-11',
  lg: 'h-16',
  xl: 'h-[5.25rem]',
};

const WORD_H: Record<BrandSize, string> = {
  xs: 'h-4',
  sm: 'h-5',
  md: 'h-7',
  lg: 'h-9',
  xl: 'h-11',
};

/** Principal logo: exact X mark (blue tip + green dot). Keep aspect ratio. */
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
    <img
      src={SEXOSFERA_MARK_SRC}
      alt={title}
      draggable={false}
      className={`${MARK_H[size]} w-auto shrink-0 object-contain ${className}`}
    />
  );
}

/** Exact united wordmark “seXosfera” — never split into se + mark + osfera. */
export function SexosferaWordmark({
  className = '',
  size = 'lg',
  title = 'sexosfera',
}: {
  className?: string;
  size?: BrandSize;
  title?: string;
}) {
  return (
    <img
      src={SEXOSFERA_WORDMARK_SRC}
      alt={title}
      draggable={false}
      className={`${WORD_H[size]} w-auto max-w-full shrink-0 object-contain ${className}`}
    />
  );
}

/** Welcome / splash: full united wordmark only. */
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

/** App header: X mark only (no wordmark text). */
export function SexosferaHeaderBrand({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center ${className}`}>
      <SexosferaMark size="xs" />
    </div>
  );
}
