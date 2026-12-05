'use client';

import React from 'react';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const TAGLINE_ITEMS = [N('LEGAL HELP'), N('EXPERT GUIDANCE'), N('A STRONGER INDIA')];
// Language names are always shown in their own script.
const LANGUAGES = ['हिंदी', 'English', 'বাংলা', 'தமிழ்', 'తెలుగు', 'मराठी', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'ਪੰਜਾਬੀ', 'ଓଡ଼ିଆ', 'اردو'];

/** The motto and the twelve intake languages as a slow ticker between hairlines, just below the hero. */
export const BottomTagline: React.FC = () => {
  const t = useT();
  const track = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {TAGLINE_ITEMS.map((item, i) => (
        <React.Fragment key={item}>
          <li className="whitespace-nowrap px-6 text-caption uppercase tracking-[0.3em] text-bronze-deep sm:text-small">{t(item)}</li>
          <li aria-hidden className="h-1.5 w-1.5 rotate-45 bg-bronze/60" />
          <li className="whitespace-nowrap px-6 font-display text-[1.375rem] italic text-ink sm:text-h3">
            {LANGUAGES.slice(i * 4, i * 4 + 4).join('  ·  ')}
          </li>
          <li aria-hidden className="h-1.5 w-1.5 rotate-45 bg-bronze/60" />
        </React.Fragment>
      ))}
    </ul>
  );
  return (
    <div data-nl="tagline" aria-label={t('Platform Motto')} className="nl-marquee-wrap relative select-none overflow-hidden border-y border-line py-5">
      <div className="nl-marquee">
        {track(false)}
        {track(true)}
      </div>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-paper to-transparent sm:w-32" />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-paper to-transparent sm:w-32" />
    </div>
  );
};
