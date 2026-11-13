import { cookies, headers as requestHeaders } from 'next/headers';
import { API_URL } from './http';
import type { BookingConfirmation, Lawyer } from './types';

/**
 * Server-side lookups for pages that must answer with a real HTTP 404 (notFound()). `unavailable` means the
 * backend could not be reached or failed: the page then renders and the browser retries on its own.
 */
export type Lookup<T> = { kind: 'found'; value: T } | { kind: 'missing' } | { kind: 'unavailable' };

/** How long public, session-free answers may be reused by the server before it asks the API again (seconds). */
/**
 * How long a shared server-side copy of public data may be reused. Short, because an advocate's own saves purge it at
 * once through POST /api/revalidate (tags below); this is only the backstop for changes made elsewhere (an admin
 * verifying someone).
 */
const PUBLIC_REVALIDATE_S = 10;
export const DIRECTORY_TAG = 'directory';
export const lawyerTag = (slug: string) => `lawyer:${slug}`;

/**
 * Headers that tell the API this request comes from our own server (INTERNAL_API_SECRET, server-side only: it must
 * never be a NEXT_PUBLIC_ variable). On Vercel every server-side fetch leaves from the same few addresses, so
 * without this the API's per-IP limit would count all visitors together.
 *
 * `visitor: true` also names the real visitor (X-Client-IP), so the API limits that person alone. Use it only for
 * uncached fetches. A cached fetch is shared by every visitor and its cache key includes the request headers, so
 * naming a visitor there would split the cache per person; those requests go to the API's separate server bucket.
 */
let warnedNoSecret = false;
async function internalHeaders(visitor: boolean): Promise<Record<string, string>> {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && !warnedNoSecret) {
      warnedNoSecret = true;
      console.warn('INTERNAL_API_SECRET is not set: the API will rate-limit all visitors as one address.');
    }
    return {};
  }
  const out: Record<string, string> = { 'x-internal-secret': secret };
  if (visitor) {
    const h = await requestHeaders();
    // Vercel sets both headers to the connecting client and overwrites anything the visitor sent.
    const ip = h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (ip) out['x-client-ip'] = ip;
  }
  return out;
}

async function lookup<T>(
  path: string,
  forwardSession: boolean,
  extraHeaders: Record<string, string> = {},
  revalidate?: number,
  tags?: string[],
): Promise<Lookup<T>> {
  if (!API_URL) return { kind: 'unavailable' };
  // A copy kept in Next's shared data cache is served to every visitor, so it must never be built from one person's
  // cookie. Signed-in lookups are always uncached.
  if (forwardSession && revalidate) throw new Error('A cached server fetch must not carry a session cookie.');
  try {
    const headers: Record<string, string> = { accept: 'application/json', ...extraHeaders, ...(await internalHeaders(!revalidate)) };
    if (forwardSession) {
      const cookie = (await cookies()).toString();
      if (cookie) headers.cookie = cookie;
    }
    const res = await fetch(`${API_URL}${path}`, revalidate ? { headers, next: { revalidate, tags } } : { headers, cache: 'no-store' });
    if (res.status === 404) return { kind: 'missing' };
    if (!res.ok) return { kind: 'unavailable' };
    return { kind: 'found', value: (await res.json()) as T };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** A verified advocate by slug. The API answers 404 for unknown and for unverified advocates. */
export const fetchLawyer = (slug: string) =>
  lookup<Lawyer>(`/lawyers/${encodeURIComponent(slug)}`, false, {}, PUBLIC_REVALIDATE_S, [lawyerTag(slug), DIRECTORY_TAG]);

/** One page of the public directory plus the total count, cached for PUBLIC_REVALIDATE_S. */
async function directoryPage(page: number): Promise<{ items: Lawyer[]; total: number } | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/lawyers?page=${page}`, {
      headers: { accept: 'application/json', ...(await internalHeaders(false)) },
      next: { revalidate: PUBLIC_REVALIDATE_S, tags: [DIRECTORY_TAG] },
    });
    if (!res.ok) return null;
    const items = (await res.json()) as Lawyer[];
    return { items, total: Number(res.headers.get('X-Total-Count') ?? items.length) };
  } catch {
    return null;
  }
}

const DIRECTORY_PAGE_SIZE = 12;
const DIRECTORY_MAX_PAGES = 10;

/**
 * The whole unfiltered directory and its city list, fetched together (and the later pages together), so the
 * page arrives with its content instead of drawing a skeleton and asking again. null: the browser loads it itself.
 */
export async function fetchDirectory(): Promise<{ lawyers: Lawyer[]; cities: string[] } | null> {
  const [first, cities] = await Promise.all([directoryPage(1), lookup<string[]>('/lawyers/cities', false, {}, PUBLIC_REVALIDATE_S, [DIRECTORY_TAG])]);
  if (!first) return null;
  const pages = Math.min(DIRECTORY_MAX_PAGES, Math.ceil(first.total / DIRECTORY_PAGE_SIZE));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => directoryPage(i + 2)));
  if (rest.some((r) => !r)) return null;
  return { lawyers: [...first.items, ...rest.flatMap((r) => r!.items)], cities: cities.kind === 'found' ? cities.value : [] };
}

/**
 * A booking confirmation, as the viewer is allowed to see it: a signed-in client's own booking (their session cookie
 * is forwarded), or a signed-out booking with the confirmation token from the link. The token goes in a header, not
 * in the API URL, so it stays out of access logs.
 */
export const fetchConfirmation = (id: string, token?: string) =>
  lookup<BookingConfirmation>(`/bookings/${encodeURIComponent(id)}/confirmation`, true, token ? { 'x-confirmation-token': token } : {});

/**
 * The slug of the signed-in advocate (from their own session cookie), or null. Never cached: it is per person, and
 * POST /api/revalidate uses it to decide which public pages to purge, so it must come from the API, not the caller.
 */
export async function fetchOwnSlug(): Promise<string | null> {
  const out = await lookup<{ slug?: string }>('/me/profile', true);
  return out.kind === 'found' && out.value.slug ? out.value.slug : null;
}
