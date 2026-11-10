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
  /** Exact city, compared case-insensitively. */
  city?: string | null;
  /** Indicative consultation fee must be at or below this amount, in rupees. */
  maxFeeInr?: number | null;
  practiceArea?: string | null;
  language?: string | null;
  mode?: string | null;
  /** Matches the advocate's name. */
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

export type EventType = 'consultation' | 'hearing' | 'deadline' | 'reminder';
export type EventStatus = 'scheduled' | 'completed' | 'cancelled';

export interface CalendarEvent {
  id: string;
  type: EventType;
  title: string;
  /** ISO timestamp. For all-day events this is local midnight of the day. */
  start: string;
  durationMin: number;
  allDay: boolean;
  /** The other party: the client (advocate view) or the advocate (client view). */
  withName?: string;
  mode?: string;
  location?: string;
  notes?: string;
  status: EventStatus;
  /** Illustrative event loaded from the demo schedule, not a real appointment. */
  sample?: boolean;
  createdAt: string;
}

export type CalendarEventInput = Omit<CalendarEvent, 'id' | 'createdAt'>;

export interface VaultDocument {
  id: string;
  /** Display name, editable. Starts as the uploaded file name. */
  name: string;
  /** One of the ids in lib/vault/categories. */
  category: string;
  /** Free text: a case, a client or a reminder about the file. */
  note?: string;
  /** Bytes. */
  size: number;
  mimeType: string;
  addedAt: string;
  updatedAt: string;
}

export interface VaultDocumentMeta {
  name?: string;
  category: string;
  note?: string;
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
  /** Calendar events of the signed-in user. */
  listEvents(): Promise<CalendarEvent[]>;
  createEvent(input: CalendarEventInput): Promise<CalendarEvent>;
  createEvents(inputs: CalendarEventInput[]): Promise<CalendarEvent[]>;
  updateEvent(id: string, patch: Partial<CalendarEventInput>): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
  /** Documents the signed-in user keeps in their vault. */
  listDocuments(): Promise<VaultDocument[]>;
  addDocument(file: File, meta: VaultDocumentMeta): Promise<VaultDocument>;
  updateDocument(id: string, patch: Partial<VaultDocumentMeta>): Promise<VaultDocument>;
  deleteDocument(id: string): Promise<void>;
  getDocumentFile(id: string): Promise<Blob>;
}
