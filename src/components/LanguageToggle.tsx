'use client';

import { useLocale } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/translate';

const TONES = {
  dark: {
    track: 'border-line bg-raised/80 hover:border-forest',
    idle: 'text-muted',
    on: 'text-on-accent',
    thumb: 'bg-forest',
  },
  light: {
    track: 'border-line bg-raised hover:border-forest/40',
    idle: 'text-muted',
    on: 'text-on-accent',
    thumb: 'bg-forest',
  },
} as const;

interface LanguageToggleProps {
  tone?: keyof typeof TONES;
  className?: string;
  /** Replaces the default behaviour (e.g. the ask page also switches the question language). */
  onChange?: (next: Locale) => void;
}

/**
 * One switch, two scripts: अ (Hindi) and A (English). The thumb sits under the language in use, and each
 * letter is drawn in its own script so the control can be found without reading either language.
 */
export function LanguageToggle({ tone = 'light', className = '', onChange }: LanguageToggleProps) {
  const { locale, setLocale } = useLocale();
  const c = TONES[tone];
  const hindi = locale === 'hi';
  const next: Locale = hindi ? 'en' : 'hi';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={hindi}
      aria-label="हिंदी / English"
      title={hindi ? 'Switch to English' : 'हिंदी में देखें'}
      onClick={() => (onChange ? onChange(next) : setLocale(next))}
      className={`relative inline-grid h-10 w-[76px] shrink-0 grid-cols-2 items-center rounded-full border p-[3px] transition-colors ${c.track} ${className}`}
    >
      <span
        aria-hidden
        className={`absolute left-[3px] top-[3px] h-[32px] w-[34px] rounded-full shadow-sm transition-transform duration-slow ease-standard ${c.thumb} ${
          hindi ? 'translate-x-0' : 'translate-x-[34px]'
        }`}
      />
      <span
        lang="hi"
        aria-hidden
        className={`relative z-10 text-center text-[17px] font-medium leading-none transition-colors duration-300 ${hindi ? c.on : c.idle}`}
      >
        अ
      </span>
      <span
        lang="en"
        aria-hidden
        className={`relative z-10 text-center text-[16px] font-medium leading-none transition-colors duration-300 ${hindi ? c.idle : c.on}`}
      >
        A
      </span>
    </button>
  );
}
