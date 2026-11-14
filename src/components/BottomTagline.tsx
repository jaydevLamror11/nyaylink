'use client';

import React from 'react';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const TAGLINE_ITEMS = [N('LEGAL HELP'), N('EXPERT GUIDANCE'), N('A STRONGER INDIA')];

/** The motto, set in ink on paper just below the hero photograph. */
export const BottomTagline: React.FC = () => {
  const t = useT();
  return (
    <div
      data-nl="tagline"
      aria-label={t('Platform Motto')}
      className="flex items-center justify-center gap-4 px-5 pb-10 pt-2 text-center select-none"
    >
      <span aria-hidden className="hidden h-px w-16 bg-brass/40 md:block" />
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-caption text-brass font-medium sm:text-small">
        {TAGLINE_ITEMS.map((item, idx) => (
          <React.Fragment key={item}>
            <span className="whitespace-nowrap uppercase tracking-[0.22em] sm:tracking-[0.3em]">{t(item)}</span>
            {idx < TAGLINE_ITEMS.length - 1 && (
              <span aria-hidden className="select-none font-light text-brass/50">
                /
              </span>
            )}
          </React.Fragment>
        ))}
      </p>
      <span aria-hidden className="hidden h-px w-16 bg-brass/40 md:block" />
    </div>
  );
};
