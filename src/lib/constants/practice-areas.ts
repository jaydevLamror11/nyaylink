/** Intake categories (see lib/ai/prompts.ts IntakeSchema) with plain-language labels. */
export const PRACTICE_AREAS = [
  { id: 'property', label: 'Property & land' },
  { id: 'family', label: 'Family & marriage' },
  { id: 'criminal', label: 'Police & criminal matters' },
  { id: 'consumer', label: 'Consumer complaints' },
  { id: 'labour', label: 'Work & salary' },
  { id: 'cyber', label: 'Online fraud & cyber' },
  { id: 'business', label: 'Business & contracts' },
  { id: 'tenancy', label: 'Renting & tenancy' },
  { id: 'documents', label: 'Documents & affidavits' },
  { id: 'other', label: 'Something else' },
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
  { id: 'video', label: 'Video' },
  { id: 'phone', label: 'Phone' },
  { id: 'in_person', label: 'In person' },
] as const;

export type ConsultationMode = (typeof CONSULTATION_MODES)[number]['id'];
