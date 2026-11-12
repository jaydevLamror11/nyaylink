/** `admin` accounts exist on the backend only (created by Google sign-in); the web app has no admin screens yet. */
export type Role = 'client' | 'advocate' | 'admin';
/** The roles that have screens in the web app. */
export type AppRole = Exclude<Role, 'admin'>;

export interface Session {
  role: Role;
  /** The account (user) id. Not the same as Lawyer.id, which is the advocate profile id. */
  userId: string;
  name: string;
}

/**
 * pending: enrollment not checked yet (hidden from the public directory).
 * verified: an admin checked the enrollment details; shown as "Enrollment verified".
 * rejected: the check failed; hidden from the public directory.
 */
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface Lawyer {
  /** The advocate profile id (what bookings and slots use). Differs from Session.userId on the real backend. */
  id: string;
  name: string;
  city: string;
  /** State of practice. Defaults from the Bar Council at signup. */
  state?: string;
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

/**
 * Hard filters (remove advocates): practiceArea and language when chosen in the /discover UI, plus mode,
 * maxFeeInr and query. `city` is never a hard filter: it only adds to the match score.
 * With `rank: true` (an intake handoff from /ask) practiceArea and language stop filtering too and only affect
 * the score and the "why this advocate" reasons.
 * Backend: GET /lawyers?category&lang&city&state&mode&maxFee&query&rank&page. The total count is in the
 * X-Total-Count response header.
 */
export interface LawyerFilters {
  /** Adds score for the same city (case-insensitive). Never removes an advocate. */
  city?: string | null;
  /** Soft filter: set when the request comes from an AI intake handoff (the URL carries rank=true). */
  rank?: boolean;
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
  /** Why the enrollment check failed. Set only when verificationStatus is 'rejected'. */
  rejectionReason?: string | null;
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
  /** State of practice: one of practiceStates(barCouncil). */
  state: string;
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
  /** The lead (case) this file belongs to, if any. */
  leadId?: string;
  addedAt: string;
  updatedAt: string;
}

export interface VaultDocumentMeta {
  name?: string;
  category: string;
  note?: string;
  /** Files the document under one of the advocate's leads. */
  leadId?: string;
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
  listDocuments(filter?: { leadId?: string }): Promise<VaultDocument[]>;
  addDocument(file: File, meta: VaultDocumentMeta): Promise<VaultDocument>;
  updateDocument(id: string, patch: Partial<VaultDocumentMeta>): Promise<VaultDocument>;
  deleteDocument(id: string): Promise<void>;
  getDocumentFile(id: string): Promise<Blob>;
}
