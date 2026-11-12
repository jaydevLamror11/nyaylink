import type { MatchReason } from '@/lib/api/types';
import { practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import type { Translator } from './locale';

/** The text of a "why this matched" chip, in the visitor's language. The backend sends codes, never sentences. */
export function reasonText(t: Translator, r: MatchReason): string {
  switch (r.code) {
    case 'handles_category':
      return t('Handles {area} matters', { area: r.value ? t(practiceAreaLabel(r.value)) : '' });
    case 'speaks_language':
      return t('Speaks {language}', { language: r.value ? languageLabel(r.value) : '' });
    case 'same_city':
      return t('Same city');
    case 'same_state':
      return t('Same state');
    case 'available_soon':
      return t('Open slot in the next 7 days');
    case 'experienced':
      return t('5+ years of experience');
  }
}
