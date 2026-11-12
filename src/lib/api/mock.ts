import { SEED_LAWYERS } from './seed';
import { MAX_FILE_BYTES, MAX_TOTAL_BYTES, checkFile, typeOf } from '@/lib/vault/files';
import { deleteDoc, getDoc, getFile, listDocs, putDoc, type StoredDoc } from '@/lib/vault/idb';
import {
  ApiError,
  type AdvocateProfile,
  type AdvocateSignupData,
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
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  if (hasStorage()) window.localStorage.setItem(key, JSON.stringify(value));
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

const eventsKey = (userId: string) => `nyaylink:mock:events:${userId}`;

function currentUserId(): string {
  const s = read<Session | null>(SESSION_KEY, null);
  if (!s?.userId) throw new ApiError('unauthenticated', 'Please sign in to use the calendar.');
  return s.userId;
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

  async signOut() {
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

  async listLawyers(filters: LawyerFilters = {}) {
    await delay();
    const created = read<StoredAdvocate[]>(ADVOCATES_KEY, []).map(toPublic).reverse();
    const all = [...created, ...SEED_LAWYERS];
    const q = filters.query?.trim().toLowerCase();
    const hard = !filters.rank; // an intake handoff ranks by category and language instead of filtering
    const matches = all.filter((l) => {
      if (filters.maxFeeInr != null && l.feeInr > filters.maxFeeInr) return false;
      if (hard && filters.practiceArea && !l.practiceAreas.includes(filters.practiceArea)) return false;
      if (hard && filters.language && !l.languages.includes(filters.language)) return false;
      if (filters.mode && !l.modes.includes(filters.mode)) return false;
      if (q && !l.name.toLowerCase().includes(q)) return false;
      return true;
    });
    // Same weights as the backend (AGENTS.md section 8); city only ever adds score. Stable sort keeps newest first.
    const city = filters.city?.trim().toLowerCase();
    const score = (l: Lawyer) =>
      (filters.practiceArea && l.practiceAreas.includes(filters.practiceArea) ? 40 : 0) +
      (filters.language && l.languages.includes(filters.language) ? 25 : 0) +
      (city && l.city.trim().toLowerCase() === city ? 20 : 0);
    return matches.map((l, i) => ({ l, i, s: score(l) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.l);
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
    if (used + file.size > MAX_TOTAL_BYTES) throw new ApiError('vault_full', 'Your vault is full. Delete something to add more.');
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
};
