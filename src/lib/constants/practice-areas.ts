import { N } from '@/lib/i18n/translate';

/** Intake categories (see lib/ai/prompts.ts IntakeSchema) with plain-language labels. */
export const PRACTICE_AREAS = [
  { id: 'property', label: N('Property & land') },
  { id: 'family', label: N('Family & marriage') },
  { id: 'criminal', label: N('Police & criminal matters') },
  { id: 'consumer', label: N('Consumer complaints') },
  { id: 'labour', label: N('Work & salary') },
  { id: 'cyber', label: N('Online fraud & cyber') },
  { id: 'business', label: N('Business & contracts') },
  { id: 'tenancy', label: N('Renting & tenancy') },
  { id: 'documents', label: N('Documents & affidavits') },
  { id: 'other', label: N('Something else') },
] as const;

export type PracticeAreaId = (typeof PRACTICE_AREAS)[number]['id'];

export function practiceAreaLabel(id: string): string {
  return PRACTICE_AREAS.find((p) => p.id === id)?.label ?? id;
}

/** Loosely resolve a category id or display name (e.g. from /ask) to an id. */
export function resolvePracticeArea(input?: string | null): PracticeAreaId | null {
  if (!input) return null;
  const q = input.trim().toLowerCase();
  const hit = PRACTICE_AREAS.find(
    (p) => p.id === q || p.label.toLowerCase() === q || q.includes(p.id),
  );
  return hit ? hit.id : null;
}

export const CONSULTATION_MODES = [
  { id: 'video', label: N('Video') },
  { id: 'phone', label: N('Phone') },
  { id: 'in_person', label: N('In person') },
] as const;

export type ConsultationMode = (typeof CONSULTATION_MODES)[number]['id'];
