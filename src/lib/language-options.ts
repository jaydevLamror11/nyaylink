import { SUPPORTED_LANGUAGES } from '@/lib/languages';

/** Native-script labels for pickers ("English" rather than "English (India)"). */
export const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((l) => ({
  code: l.code,
  label: l.shortCode === 'en' ? 'English' : l.nativeName,
  englishName: l.shortCode === 'en' ? 'English' : l.englishName,
  dir: l.dir,
}));

export function languageLabel(code: string): string {
  return LANGUAGE_OPTIONS.find((l) => l.code === code)?.label ?? code;
}
