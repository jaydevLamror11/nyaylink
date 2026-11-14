import React from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  asLink?: boolean;
  href?: string;
  tone?: 'light' | 'dark' | 'auto';
  showText?: boolean;
}

/**
 * Interlocking Brass Loops Icon (approved brand identity)
 */
export function BrandIcon({ className = 'w-6 h-6', stroke = '#B49A70' }: { className?: string; stroke?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back loop curve */}
      <rect
        x="6"
        y="10.5"
        width="13"
        height="7.5"
        rx="3.75"
        transform="rotate(-26 6 10.5)"
        stroke={stroke}
        strokeWidth="2"
      />
      {/* Front interlocking loop */}
      <rect
        x="13.5"
        y="14"
        width="13"
        height="7.5"
        rx="3.75"
        transform="rotate(-26 13.5 14)"
        stroke={stroke}
        strokeWidth="2"
      />
      {/* Interlocking bridge highlight */}
      <path
        d="M 12.8 11.2 C 14.1 10.6, 15.6 11.2, 16.2 12.5"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({
  className = '',
  size = 'md',
  asLink = true,
  href = '/',
  tone = 'auto',
  showText = true,
}: BrandLogoProps) {
  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-7 h-7',
  };

  const textSizes = {
    sm: 'text-xl',
    md: 'text-[24px]',
    lg: 'text-[28px]',
  };

  const textTone =
    tone === 'dark' ? 'text-cream' : tone === 'light' ? 'text-forest' : 'text-forest';

  const content = (
    <span className={`inline-flex items-center gap-2.5 font-display font-medium leading-none ${className}`}>
      <BrandIcon className={iconSizes[size]} />
      {showText && <span className={`${textSizes[size]} tracking-[-0.01em] ${textTone}`}>NyayLink</span>}
    </span>
  );

  if (asLink) {
    return (
      <Link href={href} className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2">
        {content}
      </Link>
    );
  }

  return content;
}
