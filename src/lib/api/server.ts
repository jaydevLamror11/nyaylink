import { cookies } from 'next/headers';
import { API_URL } from './http';
import type { BookingConfirmation, Lawyer } from './types';

/**
 * Server-side lookups for pages that must answer with a real HTTP 404 (notFound()). `unavailable` means the
 * backend could not be reached or failed: the page then renders and the browser retries on its own.
 */
export type Lookup<T> = { kind: 'found'; value: T } | { kind: 'missing' } | { kind: 'unavailable' };

/** How long public, session-free answers may be reused by the server before it asks the API again (seconds). */
const PUBLIC_REVALIDATE_S = 60;

async function lookup<T>(
  path: string,
  forwardSession: boolean,
  extraHeaders: Record<string, string> = {},
  revalidate?: number,
): Promise<Lookup<T>> {
  if (!API_URL) return { kind: 'unavailable' };
  try {
    const headers: Record<string, string> = { accept: 'application/json', ...extraHeaders };
    if (forwardSession) {
      const cookie = (await cookies()).toString();
      if (cookie) headers.cookie = cookie;
    }
    const res = await fetch(`${API_URL}${path}`, revalidate ? { headers, next: { revalidate } } : { headers, cache: 'no-store' });
    if (res.status === 404) return { kind: 'missing' };
    if (!res.ok) return { kind: 'unavailable' };
    return { kind: 'found', value: (await res.json()) as T };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** A verified advocate by slug. The API answers 404 for unknown and for unverified advocates. */
export const fetchLawyer = (slug: string) =>
  lookup<Lawyer>(`/lawyers/${encodeURIComponent(slug)}`, false, {}, PUBLIC_REVALIDATE_S);

/** One page of the public directory plus the total count, cached for PUBLIC_REVALIDATE_S. */
async function directoryPage(page: number): Promise<{ items: Lawyer[]; total: number } | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/lawyers?page=${page}`, { headers: { accept: 'application/json' }, next: { revalidate: PUBLIC_REVALIDATE_S } });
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
  const [first, cities] = await Promise.all([directoryPage(1), lookup<string[]>('/lawyers/cities', false, {}, PUBLIC_REVALIDATE_S)]);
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
