import { MAX_FILE_BYTES, checkFile, typeOf } from '@/lib/vault/files';
import { setApiStatus } from './status';
import {
  ApiError,
  DIRECTORY_PAGE_SIZE,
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
  type SlotDays,
  type VaultDocument,
  type VerifyOtpResult,
} from './types';

/**
 * Base URL of the FastAPI backend, including any path prefix (e.g. https://host/api-root in the Replit preview).
 * Every ApiClient method is implemented here against the REST contract in AGENTS.md section 9.
 * The session is an httpOnly cookie, so every call uses credentials: "include".
 *
 * Next.js replaces NEXT_PUBLIC_* only where the code spells out `process.env.NEXT_PUBLIC_NAME` literally, at build
 * time. Never read these through process.env[name], a destructured process.env or a config object: in the browser
 * they would be undefined, and every request would go to the page's own origin.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

/** True when the backend URL is an absolute http(s) URL. Without it no request is ever sent (relative URLs would hit the frontend itself). */
export const API_CONFIGURED = /^https?:\/\/[^/\s]+/i.test(API_URL);

/** A read gives up after this long, then is tried again. */
export const REQUEST_TIMEOUT_MS = 10_000;
/** A write waits longer: on a sleeping free-tier server the first request can take 30+ seconds, and it is not retried. */
export const WRITE_TIMEOUT_MS = 30_000;
/** A write still pending after this long turns on the "waking up" banner. */
const WRITE_WAKING_AFTER_MS = 6_000;
/** Total attempts for a read (GET/HEAD): the first try plus two retries. */
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1_000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A 502/503/504 without the API's own JSON error body comes from a proxy in front of a sleeping or restarting server. */
async function isTransientStatus(res: Response): Promise<boolean> {
  if (![502, 503, 504].includes(res.status)) return false;
  try {
    return !(await res.clone().json())?.error?.code;
  } catch {
    return true;
  }
}

/**
 * The browser may keep a copy only of the public directory (GET /lawyers, /lawyers/cities, /lawyers/{slug}), and then
 * only as long as the API's own Cache-Control allows. Everything else (the session, every signed-in route, bookable
 * times) is never stored by the browser or anything between it and the API.
 */
function cachePolicy(path: string, init: RequestInit): RequestCache {
  const method = (init.method ?? 'GET').toUpperCase();
  const route = path.split('?')[0];
  const publicDirectory = method === 'GET' && /^\/lawyers(\/[^/]+)?$/.test(route);
  return publicDirectory ? 'default' : 'no-store';
}

/**
 * One attempt with a timeout. The timer covers the wait for the response headers; a file body that is
 * already streaming is not cut off.
 */
async function attempt(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_URL}${path}`, { credentials: 'include', cache: cachePolicy(path, init), ...init, signal: controller.signal });
  } catch {
    if (controller.signal.aborted) throw new ApiError('timeout', 'The server is taking too long to respond. It may be waking up.');
    throw new ApiError('network_error', 'Could not reach NyayLink. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * All API traffic goes through here. Reads (GET/HEAD) are retried automatically up to 3 attempts in total when the
 * server times out, cannot be reached, or a proxy answers 502/503/504; <ApiStatusBanner /> says "waking up" meanwhile.
 * Writes are tried once: repeating a POST that may already have been processed could book twice or burn an OTP, so
 * the visitor presses the form's own button again.
 */
async function request(path: string, init: RequestInit = {}): Promise<Response> {
  if (!API_CONFIGURED) {
    throw new ApiError('not_configured', 'The NyayLink API is not configured (NEXT_PUBLIC_API_BASE_URL is missing).');
  }
  const method = (init.method ?? 'GET').toUpperCase();
  const read = method === 'GET' || method === 'HEAD';
  const attempts = read ? MAX_ATTEMPTS : 1;
  const timeoutMs = read ? REQUEST_TIMEOUT_MS : WRITE_TIMEOUT_MS;
  // A write has no retries, so say "waking up" while it is slow instead of when it has already failed.
  const wakingTimer = read ? undefined : setTimeout(() => setApiStatus({ waking: true }), WRITE_WAKING_AFTER_MS);
  let res: Response | undefined;
  let failure: ApiError | undefined;

  for (let n = 1; n <= attempts; n++) {
    failure = undefined;
    try {
      res = await attempt(path, init, timeoutMs);
      if (read && n < attempts && (await isTransientStatus(res))) {
        failure = new ApiError('network_error', 'Could not reach NyayLink. Check your connection and try again.', res.status);
      }
    } catch (err) {
      failure = err as ApiError;
    }
    if (!failure) break;
    if (n < attempts) {
      setApiStatus({ waking: true });
      await sleep(RETRY_DELAY_MS * n);
    }
  }

  clearTimeout(wakingTimer);
  setApiStatus({ waking: false });
  if (failure || !res) {
    if (read) setApiStatus({ unreachable: true });
    throw failure ?? new ApiError('network_error', 'Could not reach NyayLink. Check your connection and try again.');
  }
  setApiStatus({ unreachable: false });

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
    throw new ApiError(code, message, res.status);
  }
  return res;
}

/** Fired after sign-in / sign-out so useSession() re-reads the session. Same name as the mock's. */
const SESSION_EVENT = 'nyaylink:session-change';
/**
 * `session` is what the API just answered (a Session after sign-in or signup, null after sign-out). It travels with
 * the event so useSession() switches to it immediately instead of re-asking and possibly reading a stale answer.
 */
const sessionChanged = (session: Session | null) => {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<Session | null>(SESSION_EVENT, { detail: session }));
};

/**
 * After an advocate's profile or hours change, ask the frontend server to drop its shared copies of their public
 * pages so clients see the change within seconds. Best effort and not awaited: the save itself is already confirmed.
 */
function purgePublicPages(): void {
  if (typeof window === 'undefined') return;
  void fetch('/api/revalidate', { method: 'POST', credentials: 'include', cache: 'no-store' }).catch(() => undefined);
}

const get = async <T>(path: string): Promise<T> => (await request(path)).json() as Promise<T>;
const send = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const res = await request(path, { method, ...(body === undefined ? {} : json(body)) });
  return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>);
};
const seg = encodeURIComponent;

/** A 401 means "not signed in": an answer, not an error. */
const isSignedOut = (err: unknown) => err instanceof ApiError && (err.status === 401 || err.code === 'unauthenticated');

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
    if (out.session) sessionChanged(out.session);
    return out;
  },

  async signUpClient(data) {
    const session = await send<Session>('POST', '/auth/signup/client', data);
    sessionChanged(session);
    return session;
  },

  async signUpAdvocate(data) {
    const session = await send<Session>('POST', '/auth/signup/advocate', { ...data, declaration: true });
    sessionChanged(session);
    return session;
  },

  async signInAdvocate(email, password) {
    const session = await send<Session>('POST', '/auth/login', { email, password });
    sessionChanged(session);
    return session;
  },

  async signInWithGoogle(idToken, role) {
    const out = await send<
      | { status: 'onboarding_required'; onboarding: import('./types').GoogleOnboarding }
      | ({ status?: 'signed_in' } & Session)
    >('POST', '/auth/google', { idToken, role });
    if (out.status === 'onboarding_required') {
      return { status: 'onboarding_required', onboarding: out.onboarding };
    }
    const session: Session = {
      role: out.role,
      userId: out.userId,
      name: out.name,
      ...(out.verificationStatus ? { verificationStatus: out.verificationStatus } : {}),
    };
    sessionChanged(session);
    return { status: 'signed_in', session };
  },

  async completeGoogleClientSignup(data) {
    const session = await send<Session>('POST', '/auth/google/complete/client', data);
    sessionChanged(session);
    return session;
  },

  async completeGoogleAdvocateSignup(data) {
    const session = await send<Session>('POST', '/auth/google/complete/advocate', { ...data, declaration: true });
    sessionChanged(session);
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
    sessionChanged(null);
  },

  async getSession() {
    try {
      return await get<Session>('/auth/session');
    } catch (err) {
      if (isSignedOut(err)) return null;
      throw err;
    }
  },

  async getProfile() {
    try {
      return await get<AdvocateProfile | ClientProfile>('/me/profile');
    } catch (err) {
      if (isSignedOut(err)) return null;
      throw err;
    }
  },

  async updateProfile(patch) {
    const out = await send<AdvocateProfile>('PATCH', '/me/profile', patch);
    purgePublicPages();
    return out;
  },

  // ---- directory ----
  searchLawyers,

  async listLawyers(filters) {
    const first = await searchLawyers({ ...filters, page: 1 });
    const out = [...first.items];
    const pages = Math.min(MAX_PAGES, Math.ceil(first.total / DIRECTORY_PAGE_SIZE));
    // Pages after the first are independent of each other: ask for them together, not one after another.
    const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => searchLawyers({ ...filters, page: i + 2 })));
    for (const r of rest) out.push(...r.items);
    return out;
  },

  async getLawyer(slug) {
    return get<Lawyer>(`/lawyers/${seg(slug)}`);
  },

  async getSlotDays(lawyerId) {
    return get<SlotDays>(`/lawyers/${seg(lawyerId)}/slot-days`);
  },

  async listCities() {
    return get<string[]>('/lawyers/cities');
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
    const out = (await send<{ rules: AvailabilityRule[] }>('PUT', '/me/availability', { rules })).rules;
    purgePublicPages();
    return out;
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
