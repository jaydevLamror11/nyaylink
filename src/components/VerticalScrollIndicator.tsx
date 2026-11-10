'use client';

import React from 'react';
import { useT } from '@/lib/i18n/locale';

export const VerticalScrollIndicator: React.FC = () => {
  const t = useT();
  return (
    <div
      data-nl="scroll-indicator"
      className="absolute z-20 pointer-events-none hidden lg:flex flex-col items-center select-none"
      style={{
        left: '95.8%',
        top: '31vh',
      }}
      aria-hidden="true"
    >
      {/* "LEGAL" label rotated -90deg */}
      <span
        className="text-[11px] font-normal tracking-[0.32em] text-gold uppercase mb-4"
        style={{
          writingMode: 'vertical-rl',
          transform: 'rotate(180deg)',
        }}
      >
        {t('LEGAL')}
      </span>

      {/* 1px vertical gold line with 8px ivory dot ~25% down */}
      <div className="relative w-[1px] h-[98px] bg-gold/50 my-2">
        <span
          className="absolute -left-[3.5px] w-2 h-2 rounded-full bg-cream shadow-[0_0_8px_rgba(243,237,226,0.7)]"
          style={{ top: '25%' }}
        />
      </div>

    </div>
  );
};
