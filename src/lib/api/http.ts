import { MAX_FILE_BYTES, checkFile, typeOf } from '@/lib/vault/files';
import {
  ApiError,
  type AdminAdvocate,
  type AdvocateBooking,
  type AdvocateProfile,
  type ApiClient,
  type AvailabilityRule,
  type BookingCreated,
  type CalendarEvent,
  type ClientBooking,
  type ClientProfile,
  type Lawyer,
  type Lead,
  type Role,
  type Session,
  type VaultDocument,
  type VerifyOtpResult,
} from './types';

/**
 * Base URL of the FastAPI backend, including any path prefix (e.g. https://host/api-root in the Replit preview).
 * Every ApiClient method is implemented here against the REST contract in AGENTS.md section 9.
 * The session is an httpOnly cookie, so every call uses credentials: "include".
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '');

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { credentials: 'include', ...init });
  } catch {
    throw new ApiError('network_error', 'Could not reach NyayLink. Check your connection and try again.');
  }
  if (!res.ok) {
    let code = 'request_failed';
    let message = 'Something went wrong. Please try again.';
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
      message = body?.error?.message ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(code, message);
  }
  return res;
}

/** Fired after sign-in / sign-out so useSession() re-reads the session. Same name as the mock's. */
const SESSION_EVENT = 'nyaylink:session-change';
const sessionChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_EVENT));
};

const get = async <T>(path: string): Promise<T> => (await request(path)).json() as Promise<T>;
const send = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const res = await request(path, { method, ...(body === undefined ? {} : json(body)) });
  return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>);
};
const seg = encodeURIComponent;

function query(params: Record<string, string | number | boolean | null | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== '' && v !== false) q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
}

function json(body: unknown): RequestInit {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

/** PUTs the file straight to the storage URL (never through the API). At most 3 attempts. */
async function putFile(url: string, headers: Record<string, string>, file: File): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { method: 'PUT', headers, body: file, credentials: 'omit' });
      if (res.ok) return;
      if (res.status < 500) break; // a 4xx will not get better by retrying
    } catch {
      /* network error: retry */
    }
  }
  throw new ApiError('upload_failed', 'The file could not be uploaded. Please try again.');
}

export const httpDocuments: Pick<
  ApiClient,
  | 'listDocuments' | 'addDocument' | 'updateDocument' | 'deleteDocument' | 'getDocumentFile'
  | 'shareDocument' | 'unshareDocument' | 'listLeadDocuments' | 'getLeadDocumentFile'
> = {
  async listDocuments(filter) {
    const q = filter?.leadId ? `?leadId=${encodeURIComponent(filter.leadId)}` : '';
    return (await (await request(`/documents${q}`)).json()) as VaultDocument[];
  },

  async addDocument(file, meta) {
    const problem = checkFile(file);
    if (problem === 'size') throw new ApiError('file_too_large', `Files can be up to ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
    if (problem) throw new ApiError('file_type', 'This file type is not supported.');

    // 1. Ask for an upload URL (the server checks type, size and quota).
    const slot = (await (
      await request('/documents/upload-url', {
        method: 'POST',
        ...json({ fileName: file.name, mimeType: typeOf(file.name)!.mime, sizeBytes: file.size, category: meta.category, note: meta.note?.trim() || undefined, leadId: meta.leadId }),
      })
    ).json()) as { documentId: string; uploadUrl: string; headers: Record<string, string> };

    // 2. The browser sends the file directly to storage.
    try {
      await putFile(slot.uploadUrl, slot.headers, file);
    } catch (err) {
      await request(`/documents/${slot.documentId}`, { method: 'DELETE' }).catch(() => undefined);
      throw err;
    }

    // 3. The server checks the real bytes, encrypts the file and files it in the vault.
    let doc = (await (await request(`/documents/${slot.documentId}/complete`, { method: 'POST' })).json()) as VaultDocument;
    const name = meta.name?.trim();
    if (name && name !== doc.name) doc = await httpDocuments.updateDocument(doc.id, { name });
    return doc;
  },

  async updateDocument(id, patch) {
    return (await (await request(`/documents/${encodeURIComponent(id)}`, { method: 'PATCH', ...json(patch) })).json()) as VaultDocument;
  },

  async deleteDocument(id) {
    await request(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getDocumentFile(id) {
    return (await request(`/documents/${encodeURIComponent(id)}/download`)).blob();
  },

  async shareDocument(id, leadId) {
    return send<VaultDocument>('POST', `/documents/${seg(id)}/share`, { leadId });
  },

  async unshareDocument(id, leadId) {
    return send<VaultDocument>('DELETE', `/documents/${seg(id)}/share/${seg(leadId)}`);
  },

  async listLeadDocuments(leadId) {
    return get<VaultDocument[]>(`/leads/${seg(leadId)}/documents`);
  },

  async getLeadDocumentFile(leadId, documentId) {
    return (await request(`/leads/${seg(leadId)}/documents/${seg(documentId)}/download`)).blob();
  },
};

/** The role each phone number asked for a code as (the verify call needs it). */
const otpRole = new Map<string, 'client' | 'advocate'>();

const PAGE_SIZE = 12;
const MAX_PAGES = 10;

function lawyerQuery(f: Parameters<ApiClient['searchLawyers']>[0] = {}, page = 1): string {
  return query({
    practiceArea: f.practiceArea, language: f.language, city: f.city, state: f.state, mode: f.mode,
    maxFeeInr: f.maxFeeInr, query: f.query, rank: f.rank, page: page > 1 ? page : undefined,
  });
}

async function searchLawyers(filters?: Parameters<ApiClient['searchLawyers']>[0]) {
  const res = await request(`/lawyers${lawyerQuery(filters, filters?.page ?? 1)}`);
  const items = (await res.json()) as Lawyer[];
  const total = Number(res.headers.get('X-Total-Count') ?? items.length);
  return { items, total: Number.isFinite(total) ? total : items.length };
}

export const httpApi: ApiClient = {
  // ---- auth ----
  async requestOtp(phone: string, role: Role) {
    const r = role === 'advocate' ? 'advocate' : 'client';
    const out = await send<{ sent: true }>('POST', '/auth/otp/request', { phone, role: r });
    otpRole.set(phone, r);
    return out;
  },

  async verifyOtp(phone, code) {
    const out = await send<VerifyOtpResult>('POST', '/auth/otp/verify', { phone, code, role: otpRole.get(phone) ?? 'client' });
    if (out.session) sessionChanged();
    return out;
  },

  async signUpClient(data) {
    const session = await send<Session>('POST', '/auth/signup/client', data);
    sessionChanged();
    return session;
  },

  async signUpAdvocate(data) {
    const session = await send<Session>('POST', '/auth/signup/advocate', { ...data, declaration: true });
    sessionChanged();
    return session;
  },

  async signInAdvocate(email, password) {
    const session = await send<Session>('POST', '/auth/login', { email, password });
    sessionChanged();
    return session;
  },

  async signInWithGoogle(idToken, role) {
    const session = await send<Session>('POST', '/auth/google', { idToken, role });
    sessionChanged();
    return session;
  },

  async forgotPassword(email) {
    await send<void>('POST', '/auth/password/forgot', { email });
  },

  async resetPassword(token, newPassword) {
    await send<void>('POST', '/auth/password/reset', { token, newPassword });
  },

  async signOut() {
    await send<void>('POST', '/auth/logout');
    sessionChanged();
  },

  async getSession() {
    try {
      return await get<Session>('/auth/session');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'unauthenticated') return null;
      throw err;
    }
  },

  async getProfile() {
    try {
      return await get<AdvocateProfile | ClientProfile>('/me/profile');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'unauthenticated') return null;
      throw err;
    }
  },

  async updateProfile(patch) {
    return send<AdvocateProfile>('PATCH', '/me/profile', patch);
  },

  // ---- directory ----
  searchLawyers,

  async listLawyers(filters) {
    const first = await searchLawyers({ ...filters, page: 1 });
    const out = [...first.items];
    const pages = Math.min(MAX_PAGES, Math.ceil(first.total / PAGE_SIZE));
    for (let p = 2; p <= pages; p++) out.push(...(await searchLawyers({ ...filters, page: p })).items);
    return out;
  },

  async getLawyer(slug) {
    return get<Lawyer>(`/lawyers/${seg(slug)}`);
  },

  async getSlots(lawyerId, date) {
    return (await get<{ date: string; slots: string[] }>(`/lawyers/${seg(lawyerId)}/slots${query({ date })}`)).slots;
  },

  // ---- bookings ----
  async createBooking(input) {
    return send<BookingCreated>('POST', '/bookings', input);
  },

  async listMyBookings() {
    return get<ClientBooking[]>('/me/bookings');
  },

  // ---- leads (advocate) ----
  async listLeads(status) {
    return get<Lead[]>(`/leads${query({ status })}`);
  },
  async getLead(id) {
    return get<Lead>(`/leads/${seg(id)}`);
  },
  async acceptLead(id) {
    return send<Lead>('POST', `/leads/${seg(id)}/accept`);
  },
  async declineLead(id, reason) {
    return send<Lead>('POST', `/leads/${seg(id)}/decline`, { reason: reason?.trim() || undefined });
  },
  async updateChecklist(id, items) {
    return send<Lead>('PATCH', `/leads/${seg(id)}/checklist`, { items });
  },

  async listWeekBookings(weekStart) {
    return get<AdvocateBooking[]>(`/bookings${query({ weekStart })}`);
  },
  async completeBooking(id) {
    return send<AdvocateBooking>('POST', `/bookings/${seg(id)}/complete`);
  },

  async getAvailability() {
    return (await get<{ rules: AvailabilityRule[] }>('/me/availability')).rules;
  },
  async setAvailability(rules) {
    return (await send<{ rules: AvailabilityRule[] }>('PUT', '/me/availability', { rules })).rules;
  },

  // ---- calendar ----
  async listEvents() {
    return get<CalendarEvent[]>('/me/events');
  },
  async createEvent(input) {
    return send<CalendarEvent>('POST', '/me/events', input);
  },
  async createEvents(inputs) {
    return send<CalendarEvent[]>('POST', '/me/events/bulk', inputs);
  },
  async updateEvent(id, patch) {
    return send<CalendarEvent>('PATCH', `/me/events/${seg(id)}`, patch);
  },
  async deleteEvent(id) {
    await send<void>('DELETE', `/me/events/${seg(id)}`);
  },

  // ---- admin ----
  async listAdvocatesForReview(status) {
    return get<AdminAdvocate[]>(`/admin/advocates${query({ status })}`);
  },
  async verifyAdvocate(id) {
    return send<AdminAdvocate>('POST', `/admin/advocates/${seg(id)}/verify`);
  },
  async rejectAdvocate(id, reason) {
    return send<AdminAdvocate>('POST', `/admin/advocates/${seg(id)}/reject`, { reason });
  },

  // ---- documents ----
  ...httpDocuments,
};
