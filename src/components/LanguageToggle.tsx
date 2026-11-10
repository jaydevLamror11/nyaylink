'use client';

import { useLocale } from '@/lib/i18n/locale';
import type { Locale } from '@/lib/i18n/translate';

const TONES = {
  dark: {
    track: 'border-[rgba(201,164,106,0.45)] bg-[rgba(255,255,255,0.04)] hover:border-[#C9A46A]',
    idle: 'text-[#E9CFA0]/70',
    on: 'text-[#141210]',
    thumb: 'bg-[#C9A46A]',
  },
  light: {
    track: 'border-[rgba(143,106,42,0.4)] bg-[#FFFDF8] hover:border-[#8F6A2A]',
    idle: 'text-[#6A6154]',
    on: 'text-[#FFFDF8]',
    thumb: 'bg-[#8F6A2A]',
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
        className={`absolute left-[3px] top-[3px] h-[32px] w-[34px] rounded-full shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none ${c.thumb} ${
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
