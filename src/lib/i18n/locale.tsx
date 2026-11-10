'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { HI } from './hi';
import { LOCALE_COOKIE, translate, type Locale, type Vars } from './translate';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({ locale: 'en', setLocale: () => undefined });

export function useLocale() {
  return useContext(LocaleContext);
}

export interface Translator {
  (en: string, vars?: Vars): string;
  /** Translate when the text is a known UI string; pass anything else (user data, server messages) through. */
  opt: (text: string) => string;
}

/** Returns `t('English text', { n: 3 })`, bound to the visitor's language. */
export function useT(): Translator {
  const { locale } = useLocale();
  return useMemo(() => {
    const t = (en: string, vars?: Vars) => translate(locale, en, vars);
    const opt = (text: string) => (locale === 'hi' && HI[text] ? HI[text] : text);
    return Object.assign(t, { opt }) as Translator;
  }, [locale]);
}

/**
 * Holds the site language. The server reads the same cookie, so the first paint is already in the right
 * language. A first visit from a browser that prefers Hindi starts in Hindi and says so once, with a way back.
 */
export function LocaleProvider({
  initial,
  detected,
  children,
}: {
  initial: Locale;
  /** True when the language came from the browser's Accept-Language header, not from a saved choice. */
  detected: boolean;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initial);
  const [notice, setNotice] = useState(false);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const root = document.documentElement;
    root.lang = next;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.remove('nl-lang-swap');
      void root.offsetWidth;
      root.classList.add('nl-lang-swap');
      window.setTimeout(() => root.classList.remove('nl-lang-swap'), 360);
    }
  }, []);

  useEffect(() => {
    if (!detected) return;
    // Remember the automatic choice so this notice appears only once.
    document.cookie = `${LOCALE_COOKIE}=${initial}; path=/; max-age=31536000; samesite=lax`;
    setNotice(true);
    const id = window.setTimeout(() => setNotice(false), 9000);
    return () => window.clearTimeout(id);
  }, [detected, initial]);

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);

  return (
    <LocaleContext.Provider value={value}>
      {children}
      {notice && (
        <div
          role="status"
          className="nl-fade-up fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-[rgba(143,106,42,0.4)] bg-[#FFFDF8] px-4 py-3 text-[14px] text-[#1F1A12] shadow-[0_12px_40px_rgba(60,40,10,0.18)] lg:bottom-6"
        >
          <span lang="hi">आपके ब्राउज़र की भाषा के अनुसार हिंदी दिखाई जा रही है।</span>
          <button
            type="button"
            lang="en"
            onClick={() => {
              setLocale('en');
              setNotice(false);
            }}
            className="h-10 shrink-0 rounded-lg border border-[#8F6A2A] px-3.5 text-[13.5px] text-[#7A5820] hover:bg-[#8F6A2A] hover:text-[#FFFDF8]"
          >
            English
          </button>
        </div>
      )}
    </LocaleContext.Provider>
  );
}
