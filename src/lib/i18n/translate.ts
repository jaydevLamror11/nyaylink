import { HI } from './hi';

export type Locale = 'en' | 'hi';
export type Vars = Record<string, string | number>;

export const LOCALE_COOKIE = 'nl_lang';
export const isLocale = (v: unknown): v is Locale => v === 'en' || v === 'hi';

/** Marks a string for translation without translating it yet (for constants translated at render time). */
export const N = (en: string) => en;

const reported = new Set<string>();

function reportMissing(en: string) {
  if (process.env.NODE_ENV === 'production' || reported.has(en) || !/[A-Za-z]{3}/.test(en)) return;
  reported.add(en);
  console.warn(`[i18n] No Hindi translation for: ${JSON.stringify(en)}`);
  const w = globalThis as { __nlMissing?: string[] };
  (w.__nlMissing ??= []).push(en);
}

/** English text is the key. `{name}` placeholders are filled from `vars`. Missing Hindi falls back to English and is logged in development. */
export function translate(locale: Locale, en: string, vars?: Vars): string {
  let out = en;
  if (locale === 'hi') {
    const hit = HI[en];
    if (hit) out = hit;
    else reportMissing(en);
  }
  return vars ? out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : out;
}
