import { SEED_LAWYERS } from './seed';
import { PITCH_CLIENT, PITCH_DEMO_ENABLED, PITCH_LAWYER, pitchRole, pitchStorageKey, setPitchRole } from './pitch-demo';
import { cityKey, cityLabel } from '@/lib/directory/city';
import { MAX_FILE_BYTES, checkFile, quotaFor, typeOf } from '@/lib/vault/files';
import { deleteDoc, getDoc, getFile, listDocs, putDoc, type StoredDoc } from '@/lib/vault/idb';
import {
  ApiError,
  DIRECTORY_PAGE_SIZE,
  type AdminAdvocate,
  type AppRole,
  type AdvocateBooking,
  type AdvocateProfile,
  type AdvocateSignupData,
  type AvailabilityRule,
  type BookingCreated,
  type ChecklistItem,
  type ClientBooking,
  type Lead,
  type ApiClient,
  type CalendarEvent,
  type CalendarEventInput,
  type ClientProfile,
  type ClientSignupData,
  type VaultDocument,
  type Lawyer,
  type LawyerFilters,
  type Role,
  type Session,
} from './types';

export const MOCK_OTP = '123456';
export const SESSION_KEY = 'nyaylink:mock:session';
const CLIENTS_KEY = 'nyaylink:mock:clients';
const ADVOCATES_KEY = 'nyaylink:mock:advocates';
export const SESSION_EVENT = 'nyaylink:session-change';

interface StoredAdvocate extends AdvocateProfile {
  passwordHash: string;
}

/** Pending OTP requests and numbers verified in this tab (memory only). */
const pendingOtp = new Map<string, Role>();
const verifiedPhones = new Set<string>();

const delay = () => new Promise((r) => setTimeout(r, 250 + Math.floor(Math.random() * 150)));
const hasStorage = () => typeof window !== 'undefined' && !!window.localStorage;

function read<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;
  try {
    const role = pitchRole();
    if (role && key === SESSION_KEY) {
      const session: Session = role === 'client'
        ? { role, userId: PITCH_CLIENT.id, name: PITCH_CLIENT.name }
        : { role, userId: PITCH_LAWYER.id, name: PITCH_LAWYER.name, verificationStatus: 'verified' };
      return session as T;
    }
    const raw = window.localStorage.getItem(role ? pitchStorageKey(key) : key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  if (hasStorage()) window.localStorage.setItem(pitchRole() ? pitchStorageKey(key) : key, JSON.stringify(value));
}

function setSession(session: Session | null) {
  if (!hasStorage()) return;
  if (session) write(SESSION_KEY, session);
  else window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** SHA-256 via Web Crypto. Raw passwords are never stored. */
export async function sha256(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
const hashPassword = (email: string, password: string) =>
  sha256(`nyaylink-mock:${email.toLowerCase()}:${password}`);

const id = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function toPublic(a: StoredAdvocate): Lawyer {
  return {
    id: a.id, name: a.name, city: a.city, state: a.state, barCouncil: a.barCouncil,
    enrollmentNumber: a.enrollmentNumber, enrollmentYear: a.enrollmentYear,
    practiceAreas: a.practiceAreas, languages: a.languages, feeInr: a.feeInr,
    modes: a.modes, verificationStatus: a.verificationStatus, createdAt: a.createdAt,
  };
}

/** Mock-only stores for bookings and leads (the demo has no real advocates to receive them). */
interface MockBooking extends ClientBooking {
  advocateId: string;
  clientUserId: string | null;
  citizenName: string;
  citizenPhone: string;
}
interface MockLead extends Lead {
  advocateId: string;
}
const BOOKINGS_KEY = 'nyaylink:mock:bookings';
const LEADS_KEY = 'nyaylink:mock:leads';

export function startPitchDemo(role: AppRole): Session {
  if (!PITCH_DEMO_ENABLED) throw new ApiError('forbidden', 'Demo accounts are disabled.');
  const previousRole = pitchRole();
  setPitchRole(role);
  try {
    const clients = read<ClientProfile[]>(CLIENTS_KEY, []);
    if (!clients.some((client) => client.id === PITCH_CLIENT.id)) write(CLIENTS_KEY, [...clients, PITCH_CLIENT]);
    const advocates = read<StoredAdvocate[]>(ADVOCATES_KEY, []);
    if (!advocates.some((advocate) => advocate.id === PITCH_LAWYER.id)) {
      write(ADVOCATES_KEY, [...advocates, { ...PITCH_LAWYER, passwordHash: '' }]);
    }
  } catch (error) {
    setPitchRole(previousRole);
    throw error;
  }
  const session = currentSession()!;
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: session }));
  return session;
}

export function watchPitchBookings(kind: 'bookings' | 'leads', reload: () => void): () => void {
  if (!pitchRole()) return () => undefined;
  const key = pitchStorageKey(kind === 'bookings' ? BOOKINGS_KEY : LEADS_KEY);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) reload();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
const availabilityKey = (userId: string) => `nyaylink:mock:availability:${userId}`;
const DEFAULT_RULES: AvailabilityRule[] = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, startTime: '10:00', endTime: '13:00' }));
const PITCH_RULES: AvailabilityRule[] = Array.from({ length: 7 }, (_, weekday) => ({
  weekday, startTime: '09:00', endTime: '21:00',
}));
// Like the real directory, only verified advocates are listed or bookable. Demo sign-ups stay pending.
// When the private local roster import is enabled in dev, it replaces SEED_LAWYERS; otherwise SEED_LAWYERS is the fallback.
let localRosterPromise: Promise<Lawyer[] | null> | null = null;
function loadLocalRoster(): Promise<Lawyer[] | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (!localRosterPromise) {
    localRosterPromise = fetch('/api/local-roster', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as { enabled?: boolean; lawyers?: Lawyer[] };
        return body.enabled && Array.isArray(body.lawyers) && body.lawyers.length > 0 ? body.lawyers : null;
      })
      .catch(() => null);
  }
  return localRosterPromise;
}

async function allLawyers(): Promise<Lawyer[]> {
  const signedUp = read<StoredAdvocate[]>(ADVOCATES_KEY, [])
    .map(toPublic)
    .reverse()
    .filter((l) => l.id !== PITCH_LAWYER.id && l.verificationStatus === 'verified');
  const imported = await loadLocalRoster();
  if (imported) return [...signedUp, ...imported];
  return [...signedUp, ...SEED_LAWYERS.filter((l) => l.verificationStatus === 'verified')];
}

/** Free slot starts of a mock advocate on a day (`YYYY-MM-DD`, IST), from their weekly rules minus bookings and the past. */
function mockSlots(lawyerId: string, date: string): string[] {
  const day = new Date(`${date}T00:00:00+05:30`);
  if (Number.isNaN(day.getTime())) throw new ApiError('validation_error', 'Choose a valid date.');
  const weekday = new Date(day.getTime() + 5.5 * 3600e3).getUTCDay();
  const demo = lawyerId === PITCH_LAWYER.id;
  const defaultRules = demo ? PITCH_RULES : DEFAULT_RULES;
  const rules = read<AvailabilityRule[]>(availabilityKey(lawyerId), defaultRules)
    .filter((r) => r.weekday === weekday || (!demo && r.weekday === day.getUTCDay()));
  const taken = new Set(read<MockBooking[]>(BOOKINGS_KEY, []).filter((b) => b.advocateId === lawyerId && b.status !== 'declined').map((b) => b.slotStart));
  const out: string[] = [];
  for (const r of rules) {
    const [h1, m1] = r.startTime.split(':').map(Number);
    const [h2, m2] = r.endTime.split(':').map(Number);
    for (let m = h1 * 60 + m1; m < h2 * 60 + m2; m += 30) {
      const iso = `${date}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00+05:30`;
      if (!taken.has(iso) && new Date(iso).getTime() > Date.now()) out.push(iso);
    }
  }
  return out;
}

/** The lawyer with `nextAvailableAt` filled in from their next 14 days (like the real API). */
function withNextAvailable(l: Lawyer): Lawyer {
  const today = new Date(Date.now() + 5.5 * 3600e3);
  for (let i = 0; i < 14; i++) {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i)).toISOString().slice(0, 10);
    const first = mockSlots(l.id, date)[0];
    if (first) return { ...l, nextAvailableAt: first };
  }
  return l;
}

const eventsKey = (userId: string) => `nyaylink:mock:events:${userId}`;

function currentUserId(): string {
  const s = read<Session | null>(SESSION_KEY, null);
  if (!s?.userId) throw new ApiError('unauthenticated', 'Please sign in to use the calendar.');
  return s.userId;
}

const currentSession = () => read<Session | null>(SESSION_KEY, null);
function requireRole(role: 'advocate' | 'client'): Session {
  const s = currentSession();
  if (!s) throw new ApiError('unauthenticated', 'Please sign in to continue.');
  if (s.role !== role) throw new ApiError('forbidden', 'This is not available for your account.');
  return s;
}
function ownLead(leadId: string): { lead: MockLead; all: MockLead[] } {
  const s = requireRole('advocate');
  const all = read<MockLead[]>(LEADS_KEY, []);
  const lead = all.find((l) => l.id === leadId && l.advocateId === s.userId);
  if (!lead) throw new ApiError('not_found', 'Lead not found.');
  return { lead, all };
}
function patchBooking(bookingId: string | undefined, change: (b: MockBooking) => MockBooking) {
  if (!bookingId) return;
  write(BOOKINGS_KEY, read<MockBooking[]>(BOOKINGS_KEY, []).map((b) => (b.id === bookingId ? change(b) : b)));
}
function saveLead(next: MockLead, all: MockLead[]): Lead {
  write(LEADS_KEY, all.map((l) => (l.id === next.id ? next : l)));
  const { advocateId: _a, ...lead } = next;
  return lead;
}

const toDocument = ({ userId: _userId, ...doc }: StoredDoc): VaultDocument => doc;

async function ownDoc(docId: string): Promise<StoredDoc> {
  const doc = await getDoc(docId);
  if (!doc || doc.userId !== currentUserId()) throw new ApiError('document_not_found', 'This document no longer exists.');
  return doc;
}

export const mockApi: ApiClient = {
  async requestOtp(phone, role) {
    await delay();
    if (role === 'advocate' && !read<StoredAdvocate[]>(ADVOCATES_KEY, []).some((a) => a.phone === phone)) {
      throw new ApiError('advocate_not_found', 'No advocate account found for this number.');
    }
    pendingOtp.set(phone, role);
    return { sent: true };
  },

  async verifyOtp(phone, code) {
    await delay();
    const role = pendingOtp.get(phone);
    if (!role) throw new ApiError('otp_not_requested', 'Please request a new code.');
    if (code !== MOCK_OTP) throw new ApiError('otp_invalid', 'That code is not correct. Please check and try again.');
    pendingOtp.delete(phone);
    verifiedPhones.add(phone);

    if (role === 'advocate') {
      const adv = read<StoredAdvocate[]>(ADVOCATES_KEY, []).find((a) => a.phone === phone);
      if (!adv) throw new ApiError('advocate_not_found', 'No advocate account found for this number.');
      const session: Session = { role: 'advocate', userId: adv.id, name: adv.name };
      setSession(session);
      return { verified: true, session };
    }
    const client = read<ClientProfile[]>(CLIENTS_KEY, []).find((c) => c.phone === phone);
    if (!client) return { verified: true, session: null };
    const session: Session = { role: 'client', userId: client.id, name: client.name };
    setSession(session);
    return { verified: true, session };
  },

  async signUpClient(data: ClientSignupData) {
    await delay();
    if (!verifiedPhones.has(data.phone)) throw new ApiError('phone_unverified', 'Please verify your mobile number first.');
    const clients = read<ClientProfile[]>(CLIENTS_KEY, []);
    let client = clients.find((c) => c.phone === data.phone);
    if (!client) {
      client = { id: id('cl'), name: data.name.trim(), phone: data.phone, language: data.language, createdAt: new Date().toISOString() };
      write(CLIENTS_KEY, [...clients, client]);
    }
    const session: Session = { role: 'client', userId: client.id, name: client.name };
    setSession(session);
    return session;
  },

  async signUpAdvocate(data: AdvocateSignupData) {
    await delay();
    await new Promise((r) => setTimeout(r, 500)); // enrollment "check"
    const advocates = read<StoredAdvocate[]>(ADVOCATES_KEY, []);
    const email = data.email.trim().toLowerCase();
    if (advocates.some((a) => a.email === email)) {
      throw new ApiError('email_taken', 'An advocate account already exists for this email. Please sign in.');
    }
    if (advocates.some((a) => a.phone === data.phone)) {
      throw new ApiError('phone_taken', 'An advocate account already exists for this mobile number.');
    }
    const adv: StoredAdvocate = {
      id: id('adv'),
      name: data.name.trim(),
      email,
      phone: data.phone,
      city: data.city.trim(),
      state: data.state,
      barCouncil: data.barCouncil,
      enrollmentNumber: data.enrollmentNumber.trim().toUpperCase(),
      enrollmentYear: data.enrollmentYear,
      practiceAreas: data.practiceAreas,
      languages: data.languages,
      feeInr: data.feeInr,
      modes: data.modes,
      verificationStatus: 'pending',
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(email, data.password),
    };
    write(ADVOCATES_KEY, [...advocates, adv]);
    const session: Session = { role: 'advocate', userId: adv.id, name: adv.name };
    setSession(session);
    return session;
  },

  async signInAdvocate(email, password) {
    await delay();
    const e = email.trim().toLowerCase();
    const adv = read<StoredAdvocate[]>(ADVOCATES_KEY, []).find((a) => a.email === e);
    if (!adv) throw new ApiError('advocate_not_found', 'No advocate account found for this email.');
    if ((await hashPassword(e, password)) !== adv.passwordHash) {
      throw new ApiError('invalid_credentials', 'That password is not correct.');
    }
    const session: Session = { role: 'advocate', userId: adv.id, name: adv.name };
    setSession(session);
    return session;
  },

  async signInWithGoogle() {
    throw new ApiError('google_not_configured', 'Google sign-in is not available in demo mode.');
  },
  async completeGoogleClientSignup() {
    throw new ApiError('google_not_configured', 'Google sign-in is not available in demo mode.');
  },
  async completeGoogleAdvocateSignup() {
    throw new ApiError('google_not_configured', 'Google sign-in is not available in demo mode.');
  },

  async forgotPassword() {
    await delay();
    throw new ApiError('email_unavailable', "Password reset by email isn't available in demo mode.");
  },

  async resetPassword() {
    await delay();
    throw new ApiError('invalid_token', 'This reset link is invalid or has expired. Please request a new one.');
  },

  async signOut() {
    if (pitchRole()) {
      setPitchRole(null);
      window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: null }));
      return;
    }
    await delay();
    setSession(null);
  },

  async getSession() {
    const s = read<Session | null>(SESSION_KEY, null);
    if (!s || (s.role !== 'client' && s.role !== 'advocate') || !s.userId) return null;
    return s;
  },

  async getProfile() {
    const s = await mockApi.getSession();
    if (!s) return null;
    if (s.role === 'advocate') {
      // Mock only: the mock gives an advocate's profile id and user id the same value. The real backend does not.
      const adv = read<StoredAdvocate[]>(ADVOCATES_KEY, []).find((a) => a.id === s.userId);
      if (!adv) return null;
      const { passwordHash, ...profile } = adv;
      return profile;
    }
    return read<ClientProfile[]>(CLIENTS_KEY, []).find((c) => c.id === s.userId) ?? null;
  },

  async updateProfile(patch) {
    const s = requireRole('advocate');
    const all = read<StoredAdvocate[]>(ADVOCATES_KEY, []);
    const adv = all.find((a) => a.id === s.userId);
    if (!adv) throw new ApiError('not_found', 'Advocate profile not found.');
    const identityChanged =
      (patch.enrollmentNumber !== undefined && patch.enrollmentNumber.trim().toUpperCase() !== adv.enrollmentNumber) ||
      (patch.barCouncil !== undefined && patch.barCouncil !== adv.barCouncil) ||
      (patch.enrollmentYear !== undefined && patch.enrollmentYear !== adv.enrollmentYear);
    const next: StoredAdvocate = {
      ...adv,
      ...patch,
      ...(patch.enrollmentNumber !== undefined ? { enrollmentNumber: patch.enrollmentNumber.trim().toUpperCase() } : {}),
      ...(identityChanged ? { verificationStatus: 'pending' as const } : {}),
    };
    write(ADVOCATES_KEY, all.map((a) => (a.id === adv.id ? next : a)));
    const { passwordHash: _p, ...profile } = next;
    return profile;
  },

  async searchLawyers(filters) {
    const items = await mockApi.listLawyers(filters);
    const start = ((filters?.page ?? 1) - 1) * DIRECTORY_PAGE_SIZE;
    return { items: items.slice(start, start + DIRECTORY_PAGE_SIZE), total: items.length };
  },

  async getLawyer(slug) {
    if (slug === PITCH_LAWYER.id && pitchRole()) return withNextAvailable(PITCH_LAWYER);
    const found = (await allLawyers()).find((l) => l.id === slug || (l.slug && l.slug === slug) || (l.name && l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug));
    if (!found) throw new ApiError('not_found', 'Advocate not found.');
    return withNextAvailable(found);
  },

  async getSlots(lawyerId, date) {
    await delay();
    return mockSlots(lawyerId, date);
  },

  async getSlotDays(lawyerId) {
    await delay();
    const today = new Date(Date.now() + 5.5 * 3600e3);
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
      const date = d.toISOString().slice(0, 10);
      return { date, slots: mockSlots(lawyerId, date) };
    });
    return { days: days.map((d) => ({ date: d.date, count: d.slots.length })), firstSlots: days.find((d) => d.slots.length)?.slots ?? [] };
  },

  async listCities() {
    const byKey = new Map<string, string>();
    for (const lawyer of await allLawyers()) {
      const key = cityKey(lawyer.city);
      if (key && !byKey.has(key)) byKey.set(key, cityLabel(lawyer.city));
    }
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'en'));
  },

  async createBooking(input) {
    await delay();
    const demo = pitchRole();
    if (demo && (demo !== 'client' || input.lawyerId !== PITCH_LAWYER.id)) {
      throw new ApiError('forbidden', 'The demo client can only book the demo lawyer.');
    }
    const lawyer = demo ? PITCH_LAWYER : (await allLawyers()).find((l) => l.id === input.lawyerId);
    if (!lawyer) throw new ApiError('not_found', 'Advocate not found.');
    const bookings = read<MockBooking[]>(BOOKINGS_KEY, []);
    if (bookings.some((b) => b.advocateId === lawyer.id && b.slotStart === input.slotStart && b.status !== 'declined')) {
      throw new ApiError('slot_taken', 'That time was just booked. Please choose another.');
    }
    if (demo && !mockSlots(lawyer.id, input.slotStart.slice(0, 10)).includes(input.slotStart)) {
      throw new ApiError('slot_taken', 'That time is no longer available. Please choose another.');
    }
    const end = new Date(new Date(input.slotStart).getTime() + 30 * 60000).toISOString();
    const leadId = id('lead');
    const shared = input.consentShareSummary && input.intake ? input.intake : null;
    const docs = shared && Array.isArray(shared.documents_needed) ? (shared.documents_needed as string[]) : [];
    const summary = shared ? String(shared.summary_en ?? '') : '';
    const booking: MockBooking = {
      id: id('bk'), status: 'requested', slotStart: input.slotStart, slotEnd: end, mode: input.mode,
      advocateName: lawyer.name, advocateSlug: lawyer.id, leadId, createdAt: new Date().toISOString(),
      advocateId: lawyer.id, clientUserId: currentSession()?.role === 'client' ? currentSession()!.userId : null,
      citizenName: demo ? PITCH_CLIENT.name : input.citizenName, citizenPhone: demo ? '' : input.citizenPhone,
      ...(shared ? { intake: { summary, documentsNeeded: docs, documentChecklist: docs.map((label) => ({ label, done: false })) } } : {}),
    };
    const lead: MockLead = {
      id: leadId, advocateId: lawyer.id, status: 'new', factsMissing: [], documentsNeeded: docs,
      summaryShared: !!shared, documentChecklist: docs.map((label) => ({ label, done: false })),
      ...(shared ? { summary, category: String(shared.category ?? ''), urgency: String(shared.urgency ?? ''), language: String(shared.language ?? '') } : {}),
      booking: { id: booking.id, slotStart: booking.slotStart, slotEnd: end, mode: input.mode, status: 'requested' },
      createdAt: booking.createdAt,
    };
    write(BOOKINGS_KEY, [...bookings, booking]);
    write(LEADS_KEY, [...read<MockLead[]>(LEADS_KEY, []), lead]);
    const out: BookingCreated = {
      id: booking.id, status: booking.status, slotStart: booking.slotStart, slotEnd: end, mode: booking.mode,
      lawyerName: lawyer.name, lawyerSlug: lawyer.id, leadId, summaryShared: lead.summaryShared,
    };
    return out;
  },

  async listMyBookings() {
    const s = requireRole('client');
    return read<MockBooking[]>(BOOKINGS_KEY, [])
      .filter((b) => b.clientUserId === s.userId)
      .map(({ advocateId: _a, clientUserId: _c, citizenName: _n, citizenPhone: _p, ...b }) => b);
  },

  async listLeads(status) {
    const s = requireRole('advocate');
    return read<MockLead[]>(LEADS_KEY, [])
      .filter((l) => l.advocateId === s.userId && (!status || l.status === status))
      .map(({ advocateId: _a, ...l }) => l)
      .reverse();
  },
  async getLead(leadId) {
    const { advocateId: _a, ...lead } = ownLead(leadId).lead;
    return lead;
  },
  async acceptLead(leadId) {
    const { lead, all } = ownLead(leadId);
    const booking = read<MockBooking[]>(BOOKINGS_KEY, []).find((b) => b.id === lead.booking?.id);
    patchBooking(lead.booking?.id, (b) => ({ ...b, status: 'confirmed' }));
    return saveLead({
      ...lead, status: 'accepted', citizenName: booking?.citizenName, citizenPhone: booking?.citizenPhone,
      booking: lead.booking && { ...lead.booking, status: 'confirmed' },
    }, all);
  },
  async declineLead(leadId, reason) {
    const { lead, all } = ownLead(leadId);
    patchBooking(lead.booking?.id, (b) => ({ ...b, status: 'declined', declineReason: reason?.trim() || undefined }));
    return saveLead({
      ...lead, status: 'declined', declineReason: reason?.trim() || undefined,
      booking: lead.booking && { ...lead.booking, status: 'declined' },
    }, all);
  },
  async updateChecklist(leadId, items: ChecklistItem[]) {
    const { lead, all } = ownLead(leadId);
    patchBooking(lead.booking?.id, (b) => (b.intake ? { ...b, intake: { ...b.intake, documentChecklist: items } } : b));
    return saveLead({ ...lead, documentChecklist: items }, all);
  },

  async listWeekBookings(weekStart) {
    const s = requireRole('advocate');
    const lo = weekStart ? new Date(`${weekStart}T00:00:00+05:30`).getTime() : 0;
    return read<MockBooking[]>(BOOKINGS_KEY, [])
      .filter((b) => b.advocateId === s.userId && b.status !== 'declined' && (!weekStart || (new Date(b.slotStart).getTime() >= lo && new Date(b.slotStart).getTime() < lo + 7 * 864e5)))
      .map<AdvocateBooking>((b) => ({ id: b.id, status: b.status, slotStart: b.slotStart, slotEnd: b.slotEnd, mode: b.mode, leadId: b.leadId, ...(b.status === 'confirmed' || b.status === 'completed' ? { citizenName: b.citizenName, citizenPhone: b.citizenPhone } : {}) }));
  },
  async completeBooking(bookingId) {
    const s = requireRole('advocate');
    const all = read<MockBooking[]>(BOOKINGS_KEY, []);
    const b = all.find((x) => x.id === bookingId && x.advocateId === s.userId);
    if (!b) throw new ApiError('not_found', 'Booking not found.');
    if (b.status !== 'confirmed') throw new ApiError('invalid_state', 'Only confirmed bookings can be completed.');
    if (new Date(b.slotEnd).getTime() > Date.now()) throw new ApiError('slot_not_passed', 'This consultation has not taken place yet.');
    write(BOOKINGS_KEY, all.map((x) => (x.id === b.id ? { ...x, status: 'completed' } : x)));
    return { id: b.id, status: 'completed', slotStart: b.slotStart, slotEnd: b.slotEnd, mode: b.mode, leadId: b.leadId };
  },

  async getAvailability() {
    const { userId } = requireRole('advocate');
    return read<AvailabilityRule[]>(availabilityKey(userId), userId === PITCH_LAWYER.id ? PITCH_RULES : DEFAULT_RULES);
  },
  async setAvailability(rules) {
    write(availabilityKey(requireRole('advocate').userId), rules);
    return rules;
  },

  // The demo has no admin accounts.
  async listAdvocatesForReview(): Promise<AdminAdvocate[]> {
    throw new ApiError('forbidden', 'Admin screens need the real backend.');
  },
  async verifyAdvocate(): Promise<AdminAdvocate> {
    throw new ApiError('forbidden', 'Admin screens need the real backend.');
  },
  async rejectAdvocate(): Promise<AdminAdvocate> {
    throw new ApiError('forbidden', 'Admin screens need the real backend.');
  },

  async listLawyers(filters: LawyerFilters = {}) {
    await delay();
    const all = await allLawyers();
    const q = filters.query?.trim().toLowerCase();
    const hard = !filters.rank;
    const city = cityKey(filters.city ?? '');
    const matches = all.filter((l) => {
      if (filters.maxFeeInr != null && l.feeInr > filters.maxFeeInr) return false;
      if (hard && filters.practiceArea && !l.practiceAreas.includes(filters.practiceArea)) return false;
      if (hard && filters.language && !l.languages.includes(filters.language)) return false;
      if (hard && city && cityKey(l.city) !== city) return false;
      if (filters.mode && !l.modes.includes(filters.mode)) return false;
      if (q && !l.name.toLowerCase().includes(q)) return false;
      return true;
    });
    const score = (l: Lawyer) => hard ? 0 :
      (filters.practiceArea && l.practiceAreas.includes(filters.practiceArea) ? 40 : 0) +
      (filters.language && l.languages.includes(filters.language) ? 25 : 0) +
      (city && cityKey(l.city) === city ? 20 : 0);
    return matches.map((l) => ({ l, s: score(l) }))
      .sort((a, b) => b.s - a.s || Date.parse(b.l.createdAt) - Date.parse(a.l.createdAt))
      .map(({ l }) => withNextAvailable(l));
  },
  async listEvents() {
    return read<CalendarEvent[]>(eventsKey(currentUserId()), []);
  },

  async createEvent(input: CalendarEventInput) {
    const key = eventsKey(currentUserId());
    const event: CalendarEvent = { ...input, id: id('ev'), createdAt: new Date().toISOString() };
    write(key, [...read<CalendarEvent[]>(key, []), event]);
    return event;
  },

  async createEvents(inputs: CalendarEventInput[]) {
    const key = eventsKey(currentUserId());
    const created = inputs.map<CalendarEvent>((i) => ({ ...i, id: id('ev'), createdAt: new Date().toISOString() }));
    write(key, [...read<CalendarEvent[]>(key, []), ...created]);
    return created;
  },

  async updateEvent(eventId, patch) {
    const key = eventsKey(currentUserId());
    const all = read<CalendarEvent[]>(key, []);
    const current = all.find((e) => e.id === eventId);
    if (!current) throw new ApiError('event_not_found', 'This event no longer exists.');
    const updated = { ...current, ...patch };
    write(key, all.map((e) => (e.id === eventId ? updated : e)));
    return updated;
  },

  async deleteEvent(eventId) {
    const key = eventsKey(currentUserId());
    write(key, read<CalendarEvent[]>(key, []).filter((e) => e.id !== eventId));
  },
  async listDocuments() {
    return (await listDocs(currentUserId())).map(toDocument);
  },

  async addDocument(file, meta) {
    const userId = currentUserId();
    const problem = checkFile(file);
    if (problem === 'size') throw new ApiError('file_too_large', `Files can be up to ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
    if (problem) throw new ApiError('file_type', 'This file type is not supported.');
    const used = (await listDocs(userId)).reduce((sum, d) => sum + d.size, 0);
    if (used + file.size > quotaFor(currentSession()?.role === 'client' ? 'client' : 'advocate')) throw new ApiError('vault_full', 'Your vault is full. Delete something to add more.');
    const now = new Date().toISOString();
    const doc: StoredDoc = {
      id: id('doc'),
      userId,
      name: (meta.name ?? file.name).trim().slice(0, 120) || file.name,
      category: meta.category,
      note: meta.note?.trim().slice(0, 300) || undefined,
      size: file.size,
      mimeType: typeOf(file.name)!.mime,
      addedAt: now,
      updatedAt: now,
    };
    await putDoc(doc, file);
    return toDocument(doc);
  },

  async updateDocument(docId, patch) {
    const doc = await ownDoc(docId);
    const next: StoredDoc = {
      ...doc,
      name: patch.name !== undefined ? patch.name.trim().slice(0, 120) || doc.name : doc.name,
      category: patch.category ?? doc.category,
      note: patch.note !== undefined ? patch.note.trim().slice(0, 300) || undefined : doc.note,
      updatedAt: new Date().toISOString(),
    };
    await putDoc(next);
    return toDocument(next);
  },

  async deleteDocument(docId) {
    await ownDoc(docId);
    await deleteDoc(docId);
  },

  async getDocumentFile(docId) {
    const doc = await ownDoc(docId);
    const blob = await getFile(docId);
    if (!blob) throw new ApiError('document_not_found', 'This document no longer exists.');
    return new Blob([blob], { type: doc.mimeType });
  },

  async shareDocument(docId, leadId) {
    const doc = await ownDoc(docId);
    const next: StoredDoc = { ...doc, sharedWith: [...new Set([...(doc.sharedWith ?? []), leadId])] };
    await putDoc(next);
    return toDocument(next);
  },

  async unshareDocument(docId, leadId) {
    const doc = await ownDoc(docId);
    const next: StoredDoc = { ...doc, sharedWith: (doc.sharedWith ?? []).filter((l) => l !== leadId) };
    await putDoc(next);
    return toDocument(next);
  },

  // Documents live in the client's own browser in demo mode, so an advocate can never read them.
  async listLeadDocuments() {
    return [];
  },
  async getLeadDocumentFile() {
    throw new ApiError('document_not_found', 'Document not found.');
  },
};
