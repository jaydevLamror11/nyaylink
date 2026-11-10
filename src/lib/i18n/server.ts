import { cookies, headers } from 'next/headers';
import { isLocale, LOCALE_COOKIE, translate, type Locale } from './translate';

/** Saved choice first; otherwise Hindi only when the browser's first-choice language is Hindi. */
export async function resolveLocale(): Promise<{ locale: Locale; detected: boolean }> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return { locale: saved, detected: false };
  const first = ((await headers()).get('accept-language') ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('hi') ? { locale: 'hi', detected: true } : { locale: 'en', detected: false };
}

/** For `generateMetadata`: page titles and descriptions in the visitor's language. */
export async function metaText(title: string, description?: string) {
  const { locale } = await resolveLocale();
  return {
    title: translate(locale, title),
    ...(description ? { description: translate(locale, description) } : {}),
  };
}
