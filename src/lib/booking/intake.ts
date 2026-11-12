/** The AI case summary saved by /ask for the booking and directory handoff (AGENTS.md section 7). */
export const INTAKE_KEY = 'nyaylink:intake';

export function readIntake(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(INTAKE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const documentsNeeded = (intake: Record<string, unknown> | null): string[] =>
  Array.isArray(intake?.documents_needed) ? (intake!.documents_needed as unknown[]).filter((d): d is string => typeof d === 'string') : [];

/** What the confirmation page shows. Kept in this tab only, so a refresh still works. */
export interface ConfirmedBooking {
  booking: import('@/lib/api').BookingCreated;
  documents: string[];
}
const confirmedKey = (id: string) => `nyaylink:booking:${id}`;

export function saveConfirmed(value: ConfirmedBooking) {
  try {
    window.sessionStorage.setItem(confirmedKey(value.booking.id), JSON.stringify(value));
  } catch {
    /* private mode: the page falls back to the account list */
  }
}

export function loadConfirmed(id: string): ConfirmedBooking | null {
  try {
    const raw = window.sessionStorage.getItem(confirmedKey(id));
    return raw ? (JSON.parse(raw) as ConfirmedBooking) : null;
  } catch {
    return null;
  }
}
