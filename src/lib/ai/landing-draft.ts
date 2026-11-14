/** One unsubmitted question, held in this tab's memory only during client navigation. */
export interface LandingDraft { id: number; text: string; language: string; expiresAt: number }
let pending: LandingDraft | null = null;
let sequence = 0;
export function putLandingDraft(text: string, language: string, now = Date.now()): boolean {
  const clean = text.trim().slice(0, 4000);
  if (!clean) return false;
  pending = { id: ++sequence, text: clean, language, expiresAt: now + 10 * 60_000 };
  return true;
}
export function peekLandingDraft(now = Date.now()): LandingDraft | null {
  if (pending && pending.expiresAt <= now) pending = null;
  return pending;
}
export function clearLandingDraft(id?: number): void {
  if (id === undefined || pending?.id === id) pending = null;
}
