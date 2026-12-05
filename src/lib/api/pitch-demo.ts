import type { AdvocateProfile, AppRole, ClientProfile, Session } from './types';

export const PITCH_DEMO_ENABLED = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

const SESSION = 'nyaylink:pitch:role';
const PREFIX = 'nyaylink:pitch:';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

export const PITCH_CLIENT: ClientProfile = {
  id: 'pitch-demo-client',
  name: 'Demo client',
  language: 'en-IN',
  createdAt: CREATED_AT,
};

export const PITCH_LAWYER: AdvocateProfile = {
  id: 'pitch-demo-lawyer',
  name: 'Demo lawyer',
  email: 'lawyer@example.invalid',
  city: 'New Delhi',
  barCouncil: 'DL',
  enrollmentNumber: '',
  enrollmentYear: 0,
  practiceAreas: ['tenancy', 'labour', 'family'],
  languages: ['en-IN', 'hi-IN'],
  feeInr: 1000,
  modes: ['video'],
  verificationStatus: 'verified',
  createdAt: CREATED_AT,
};

export function pitchRole(): AppRole | null {
  if (!PITCH_DEMO_ENABLED || typeof window === 'undefined') return null;
  try {
    const role = sessionStorage.getItem(SESSION);
    return role === 'client' || role === 'advocate' ? role : null;
  } catch {
    return null;
  }
}

export function setPitchRole(role: AppRole | null): void {
  if (role) sessionStorage.setItem(SESSION, role);
  else sessionStorage.removeItem(SESSION);
}

export function isPitchSession(session: Session | null | undefined): boolean {
  return PITCH_DEMO_ENABLED && (session?.userId === PITCH_CLIENT.id || session?.userId === PITCH_LAWYER.id);
}

export const pitchStorageKey = (key: string) => PREFIX + key;
