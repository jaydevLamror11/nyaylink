'use client';

import React from 'react';
import { useLocale, useT } from '@/lib/i18n/locale';

export const RotatingBadge: React.FC = () => {
  const t = useT();
  // Letter-spacing splits Devanagari conjuncts, so it is only used for Latin text.
  const spacing = useLocale().locale === 'hi' ? '0' : '0.32em';
  return (
    <div
      data-nl="badge"
      className="relative w-full h-full flex items-center justify-center select-none pointer-events-none"
      aria-label={t('Made for Bharat')}
    >
      {/* Rotating outer ring & circular text */}
      <div className="absolute inset-0 w-full h-full">
        <svg viewBox="0 0 140 140" className="w-full h-full">
          <defs>
            <path
              id="topArc"
              d="M 18, 70 A 52,52 0 0,1 122, 70"
              fill="none"
            />
            <path
              id="bottomArc"
              d="M 122, 70 A 52,52 0 0,1 18, 70"
              fill="none"
            />
          </defs>

          <circle
            cx="70"
            cy="70"
            r="68"
            fill="none"
            stroke="rgb(var(--c-bronze))"
            strokeWidth="1"
            strokeOpacity="0.8"
          />

          <text
            fill="rgb(var(--c-bronze))"
            fontSize="10"
            fontFamily="var(--font-body)"
            letterSpacing={spacing}
            fontWeight="400"
          >
            <textPath href="#topArc" startOffset="50%" textAnchor="middle">
              {t('MADE FOR')}
            </textPath>
          </text>

          <text
            fill="rgb(var(--c-bronze))"
            fontSize="10"
            fontFamily="var(--font-body)"
            letterSpacing={spacing}
            fontWeight="400"
          >
            <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">
              {t('BHARAT')}
            </textPath>
          </text>

          <circle cx="18" cy="70" r="1.6" fill="rgb(var(--c-bronze))" />
          <circle cx="122" cy="70" r="1.6" fill="rgb(var(--c-bronze))" />
        </svg>
      </div>

      {/* Static center scales of justice icon */}
      <div className="relative z-10 w-[42%] h-[42%] flex items-center justify-center text-bronze">
        <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
          <line x1="20" y1="6" x2="20" y2="33" stroke="rgb(var(--c-bronze))" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="20" cy="5.5" r="1.6" fill="rgb(var(--c-bronze))" />

          <path
            d="M 8 13.5 Q 20 10.5 32 13.5"
            stroke="rgb(var(--c-bronze))"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />

          <line x1="8.5" y1="13.5" x2="4.5" y2="22" stroke="rgb(var(--c-bronze))" strokeWidth="1" strokeOpacity="0.8" />
          <line x1="8.5" y1="13.5" x2="12.5" y2="22" stroke="rgb(var(--c-bronze))" strokeWidth="1" strokeOpacity="0.8" />

          <path
            d="M 3.5 22 C 3.5 25.5, 13.5 25.5, 13.5 22 Z"
            stroke="rgb(var(--c-bronze))"
            strokeWidth="1.2"
            fill="rgb(var(--c-bronze))"
            fillOpacity="0.15"
          />

          <line x1="31.5" y1="13.5" x2="27.5" y2="22" stroke="rgb(var(--c-bronze))" strokeWidth="1" strokeOpacity="0.8" />
          <line x1="31.5" y1="13.5" x2="35.5" y2="22" stroke="rgb(var(--c-bronze))" strokeWidth="1" strokeOpacity="0.8" />

          <path
            d="M 26.5 22 C 26.5 25.5, 36.5 25.5, 36.5 22 Z"
            stroke="rgb(var(--c-bronze))"
            strokeWidth="1.2"
            fill="rgb(var(--c-bronze))"
            fillOpacity="0.15"
          />

          <rect x="16" y="32" width="8" height="2" rx="0.5" fill="rgb(var(--c-bronze))" />
          <rect x="13" y="34" width="14" height="2.5" rx="1" fill="rgb(var(--c-bronze))" />
        </svg>
      </div>
    </div>
  );
};
