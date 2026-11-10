'use client';

import React from 'react';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const TAGLINE_ITEMS = [N('LEGAL HELP'), N('EXPERT GUIDANCE'), N('A STRONGER INDIA')];

export const BottomTagline: React.FC = () => {
  const t = useT();
  return (
    <div
      data-nl="tagline"
      className="absolute bottom-[5.6vh] left-0 right-0 z-20 flex items-center justify-center gap-3 text-center select-none px-4 pointer-events-none"
      aria-label={t('Platform Motto')}
    >
      {/* Left gold hairline */}
      <span className="w-[72px] h-[1px] bg-[#C9A46A] shrink-0 hidden md:block" aria-hidden="true" />

      {/* Tagline items with thin gold slashes */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center text-[10px] sm:text-[11px] md:text-[12px] lg:text-[14px] text-[#C9A46A] tracking-[0.22em] sm:tracking-[0.3em] lg:tracking-[0.4em] font-normal uppercase">
        {TAGLINE_ITEMS.map((item, idx) => (
          <React.Fragment key={item}>
            <span className="whitespace-nowrap">{t(item)}</span>
            {idx < TAGLINE_ITEMS.length - 1 && (
              <span className="opacity-80 select-none font-light" aria-hidden="true">
                /
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Right gold hairline */}
      <span className="w-[72px] h-[1px] bg-[#C9A46A] shrink-0 hidden md:block" aria-hidden="true" />
    </div>
  );
};
