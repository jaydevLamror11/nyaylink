/** `admin` accounts exist on the backend only (created by Google sign-in); the web app has one admin screen, /admin. */
export type Role = 'client' | 'advocate' | 'admin';
/** The roles that have screens in the web app. */
export type AppRole = Exclude<Role, 'admin'>;

export interface Session {
  role: Role;
  /** The account (user) id. Not the same as Lawyer.id, which is the advocate profile id. */
  userId: string;
  name: string;
  /** Advocates only. */
  verificationStatus?: VerificationStatus;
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
  /** Only the real backend sends the fields below. */
  slug?: string;
  yearsExperience?: number;
  courts?: string[];
  feeNotes?: string;
  education?: string;
  bio?: string;
  /** Why this advocate matched (only with rank=true). Structured, so each language words it itself. */
  reasons?: MatchReason[];
  /** First free slot in the next 14 days (ISO, IST). Absent when the advocate has no slots open in that time. */
  nextAvailableAt?: string;
  /** Local-only demo import metadata (never sent by the real backend or committed to git). */
  isLocalDemoImport?: boolean;
  photoUrl?: string;
  demoTopics?: string[];
  demoPhone?: string;
  demoAddress?: string;
  demoChamber?: string;
  demoBlock?: string;
  demoPage?: number;
  demoFlags?: string[];
}

/**
 * handles_category (value: category id), speaks_language (value: language tag), same_city, same_state,
 * available_soon, experienced. Render with lib/i18n/reasons.ts.
 */
export interface MatchReason {
  code: 'handles_category' | 'speaks_language' | 'same_city' | 'same_state' | 'available_soon' | 'experienced';
  value?: string;
}

/**
 * Mode, maximum fee and name are always hard filters. In manual search, city, practice area and language
 * also filter. With `rank: true` (an intake handoff from /ask), they only affect score and match reasons.
 * Backend: GET /lawyers?category&lang&city&state&mode&maxFee&query&rank&page. The total count is in the
 * X-Total-Count response header.
 */
export interface LawyerFilters {
  /** Exact city after normalizing case and whitespace in manual search, a preference when ranking. */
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
  /** Overrides the state inferred from the city when ranking. */
  state?: string | null;
  /** 1-based page, 12 per page. Only searchLawyers uses it; listLawyers collects every page. */
  page?: number;
}

export const DIRECTORY_PAGE_SIZE = 12;

export interface AdvocateProfile extends Lawyer {
  email: string;
  phone?: string;
  /** Why the enrollment check failed. Set only when verificationStatus is 'rejected'. */
  rejectionReason?: string | null;
}

export interface ClientProfile {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  language?: string;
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

export interface GoogleOnboarding {
  token: string;
  role: AppRole;
  email: string;
  name: string;
  expiresInSeconds: number;
}

export type GoogleSignInResult =
  | { status: 'signed_in'; session: Session }
  | { status: 'onboarding_required'; onboarding: GoogleOnboarding };

export type GoogleClientSignupData = {
  onboardingToken: string;
  name: string;
  language: string;
};

export type GoogleAdvocateSignupData = Omit<AdvocateSignupData, 'email' | 'password' | 'phone'> & {
  onboardingToken: string;
};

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
  /** Client documents only: the leads (cases) this file is shared with. */
  sharedWith?: string[];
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

export type LeadStatus = 'new' | 'accepted' | 'declined';

export interface ChecklistItem {
  label: string;
  done: boolean;
}

export interface Lead {
  id: string;
  status: LeadStatus;
  /** Case summary fields: absent when the client did not share their AI summary. */
  category?: string;
  urgency?: string;
  language?: string;
  summary?: string;
  factsMissing: string[];
  documentsNeeded: string[];
  recommendedHelp?: string;
  summaryShared: boolean;
  documentChecklist: ChecklistItem[];
  declineReason?: string;
  booking?: { id: string; slotStart: string; slotEnd: string; mode: string; status: string };
  createdAt: string;
  /** Revealed only after the advocate accepts the lead. */
  citizenName?: string;
  citizenPhone?: string;
}

export interface BookingInput {
  lawyerId: string;
  /** ISO timestamp with an offset, one of getSlots(). */
  slotStart: string;
  mode: string;
  citizenName: string;
  citizenPhone: string;
  /** Must be true. */
  consentContact: true;
  consentShareSummary?: boolean;
  consultationId?: string;
  intake?: Record<string, unknown>;
}

export interface BookingCreated {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  mode: string;
  lawyerName: string;
  lawyerSlug: string;
  leadId: string;
  summaryShared: boolean;
  /**
   * Only for a booking made without an account, and only in the response to POST /bookings: the secret that opens
   * /book/confirmed/<id>?t=<token>. The server keeps only its hash and it expires after 7 days.
   */
  confirmationToken?: string;
}

/**
 * GET /bookings/{id}/confirmation: the only fields that endpoint returns. Never the citizen's name, phone, case
 * summary or checklist.
 */
export interface BookingConfirmation {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  mode: string;
  lawyerName: string;
  lawyerSlug: string;
}

/** A client's own booking (GET /me/bookings). */
export interface ClientBooking {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  mode: string;
  advocateName: string;
  advocateSlug: string;
  leadId?: string;
  /** Why the advocate declined, when they gave a reason. */
  declineReason?: string;
  /** The case summary the client chose to share. Absent when no summary was shared. */
  intake?: { summary: string; documentsNeeded: string[]; documentChecklist: ChecklistItem[] };
  createdAt: string;
}

/** A booking on the advocate's calendar. Name and phone appear once the lead is accepted. */
export interface AdvocateBooking {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  mode: string;
  leadId?: string;
  citizenName?: string;
  citizenPhone?: string;
}

/** weekday: 0 = Sunday .. 6 = Saturday. Times are "HH:MM" on the half hour. */
export interface AvailabilityRule {
  weekday: number;
  startTime: string;
  endTime: string;
}

/**
 * Changing enrollmentNumber, barCouncil or enrollmentYear sends the profile back to 'pending' until the enrollment
 * is checked again (the response carries the new verificationStatus).
 */
export type AdvocateProfilePatch = Partial<
  Pick<
    AdvocateProfile,
    'name' | 'city' | 'state' | 'courts' | 'practiceAreas' | 'languages' | 'feeInr' | 'feeNotes' | 'modes' | 'education' | 'bio' |
      'enrollmentNumber' | 'barCouncil' | 'enrollmentYear'
  >
>;

/** One advocate in the admin review list. */
export interface AdminAdvocate {
  id: string;
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  city: string;
  barCouncil: string;
  enrollmentNumber: string;
  enrollmentYear: number;
  practiceAreas: string[];
  languages: string[];
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  createdAt: string;
}

export interface SlotDays {
  days: { date: string; count: number }[];
  /** Slot starts (ISO) of the first day that has any; empty when no day has a free slot. */
  firstSlots: string[];
}

export class ApiError extends Error {
  code: string;
  /** HTTP status when the server answered; undefined for network errors, timeouts and a missing API URL. */
  status?: number;
  constructor(code: string, message: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export interface ApiClient {
  requestOtp(phone: string, role: Role): Promise<{ sent: true }>;
  verifyOtp(phone: string, code: string): Promise<VerifyOtpResult>;
  signUpClient(data: ClientSignupData): Promise<Session>;
  signUpAdvocate(data: AdvocateSignupData): Promise<Session>;
  signInAdvocate(email: string, password: string): Promise<Session>;
  /** Google Identity Services credential (an ID token). Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID and the real backend. */
  signInWithGoogle(idToken: string, role: AppRole): Promise<GoogleSignInResult>;
  completeGoogleClientSignup(data: GoogleClientSignupData): Promise<Session>;
  completeGoogleAdvocateSignup(data: GoogleAdvocateSignupData): Promise<Session>;
  /** Advocates: emails a reset link. Always resolves for any address; rejects only when email is unavailable (503). */
  forgotPassword(email: string): Promise<void>;
  /** Sets a new password from an emailed token and signs out every existing session. Does not sign in. */
  resetPassword(token: string, newPassword: string): Promise<void>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;
  getProfile(): Promise<AdvocateProfile | ClientProfile | null>;
  /** Profile changes: factual fields only. Changing enrollment details sends the profile back to 'pending'. */
  updateProfile(patch: AdvocateProfilePatch): Promise<AdvocateProfile>;
  /** Every matching advocate (the real backend is paged; this collects all pages). */
  listLawyers(filters?: LawyerFilters): Promise<Lawyer[]>;
  /** One page plus the total count (X-Total-Count). */
  searchLawyers(filters?: LawyerFilters): Promise<{ items: Lawyer[]; total: number }>;
  getLawyer(slug: string): Promise<Lawyer>;
  /** Bookable slot starts (ISO) on a day, `YYYY-MM-DD`, up to 14 days ahead. */
  getSlots(lawyerId: string, date: string): Promise<string[]>;
  /**
   * The next 14 days (today first) with how many free slots each has, plus the slots of the first day that has any:
   * one request draws the booking panel's day strip and its first list of times. Backend: GET /lawyers/{id}/slot-days.
   */
  getSlotDays(lawyerId: string): Promise<SlotDays>;
  /** Cities of the listed advocates (for the directory's city filter). Backend: GET /lawyers/cities. */
  listCities(): Promise<string[]>;
  /** Works signed out. A signed-in client's booking is linked to their account. */
  createBooking(input: BookingInput): Promise<BookingCreated>;
  /** The signed-in client's bookings. */
  listMyBookings(): Promise<ClientBooking[]>;
  /** Advocate: leads, newest first. */
  listLeads(status?: LeadStatus): Promise<Lead[]>;
  getLead(id: string): Promise<Lead>;
  acceptLead(id: string): Promise<Lead>;
  declineLead(id: string, reason?: string): Promise<Lead>;
  updateChecklist(id: string, items: ChecklistItem[]): Promise<Lead>;
  /** Advocate: bookings in the week starting on this Monday (default: this week). */
  listWeekBookings(weekStart?: string): Promise<AdvocateBooking[]>;
  completeBooking(id: string): Promise<AdvocateBooking>;
  getAvailability(): Promise<AvailabilityRule[]>;
  /** Replaces the whole weekly schedule. */
  setAvailability(rules: AvailabilityRule[]): Promise<AvailabilityRule[]>;
  /** Admin: advocates for enrollment review. */
  listAdvocatesForReview(status?: VerificationStatus): Promise<AdminAdvocate[]>;
  verifyAdvocate(id: string): Promise<AdminAdvocate>;
  /** The reason is required. */
  rejectAdvocate(id: string, reason: string): Promise<AdminAdvocate>;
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
  /** Client: share a document with one of your leads (the advocate sees it once they accept the lead). */
  shareDocument(id: string, leadId: string): Promise<VaultDocument>;
  unshareDocument(id: string, leadId: string): Promise<VaultDocument>;
  /** Advocate, read-only: client documents shared with an accepted lead. */
  listLeadDocuments(leadId: string): Promise<VaultDocument[]>;
  getLeadDocumentFile(leadId: string, documentId: string): Promise<Blob>;
}
