import type { SVGProps } from 'react';

/** NyayLink's linked-ring identity. The wordmark stays Latin when the interface switches to Hindi. */
export function Logo({ markOnly = false, className = '', ...props }: SVGProps<SVGSVGElement> & { markOnly?: boolean }) {
  return (
    <svg viewBox={markOnly ? '0 0 44 36' : '0 0 196 44'} role="img" aria-label="NyayLink" className={className} {...props}>
      <g transform={markOnly ? undefined : 'translate(0 4)'} fill="none" stroke="rgb(var(--c-gold))" strokeWidth="2.4" strokeLinecap="round">
        <path d="M23 10h7a7 7 0 0 1 0 14h-6a7 7 0 0 1-6.8-5.4" />
        <path d="M21 26h-7a7 7 0 0 1 0-14h6a7 7 0 0 1 6.8 5.4" />
      </g>
      {!markOnly && <text x="51" y="33" fill="rgb(var(--c-forest))" fontFamily="var(--nf-display), Georgia, serif" fontSize="35" fontWeight="600" letterSpacing="-1.3">NyayLink</text>}
    </svg>
  );
}
