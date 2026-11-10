export type Role = 'client' | 'advocate';

export interface Session {
  role: Role;
  userId: string;
  name: string;
}

/**
 * sample_profile: illustrative seed data, not a real advocate.
 * checked_demo: signed up in demo mode; enrollment check auto-approved, NOT verified with any Bar Council.
 * verified: reserved for the real backend.
 */
export type VerificationStatus = 'sample_profile' | 'checked_demo' | 'pending' | 'verified';

export interface Lawyer {
  id: string;
  name: string;
  city: string;
  barCouncil: string;
  enrollmentNumber: string;
  enrollmentYear: number;
  practiceAreas: string[];
  languages: string[]; // language codes, e.g. 'hi-IN'
  feeInr: number;
  modes: string[];
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface LawyerFilters {
  practiceArea?: string | null;
  language?: string | null;
  mode?: string | null;
  query?: string | null;
}

export interface AdvocateProfile extends Lawyer {
  email: string;
  phone: string;
}

export interface ClientProfile {
  id: string;
  name: string;
  phone: string;
  language: string;
  createdAt: string;
}

export interface ClientSignupData {
  name: string;
  phone: string;
  language: string;
}

export interface AdvocateSignupData {
  name: string;
  phone: string;
  email: string;
  barCouncil: string;
  enrollmentNumber: string;
  enrollmentYear: number;
  city: string;
  practiceAreas: string[];
  languages: string[];
  feeInr: number;
  modes: string[];
  password: string;
}

export interface VerifyOtpResult {
  verified: true;
  /** Null when the number has no account yet (e.g. during signup). */
  session: Session | null;
}

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface ApiClient {
  requestOtp(phone: string, role: Role): Promise<{ sent: true }>;
  verifyOtp(phone: string, code: string): Promise<VerifyOtpResult>;
  signUpClient(data: ClientSignupData): Promise<Session>;
  signUpAdvocate(data: AdvocateSignupData): Promise<Session>;
  signInAdvocate(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;
  getProfile(): Promise<AdvocateProfile | ClientProfile | null>;
  listLawyers(filters?: LawyerFilters): Promise<Lawyer[]>;
}
