import { cookies } from 'next/headers';
import { API_URL } from './http';
import type { BookingCreated, Lawyer } from './types';

/**
 * Server-side lookups for pages that must answer with a real HTTP 404 (notFound()). `unavailable` means the
 * backend could not be reached or failed: the page then renders and the browser retries on its own.
 */
export type Lookup<T> = { kind: 'found'; value: T } | { kind: 'missing' } | { kind: 'unavailable' };

async function lookup<T>(path: string, forwardSession: boolean): Promise<Lookup<T>> {
  if (!API_URL) return { kind: 'unavailable' };
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (forwardSession) {
      const cookie = (await cookies()).toString();
      if (cookie) headers.cookie = cookie;
    }
    const res = await fetch(`${API_URL}${path}`, { headers, cache: 'no-store' });
    if (res.status === 404) return { kind: 'missing' };
    if (!res.ok) return { kind: 'unavailable' };
    return { kind: 'found', value: (await res.json()) as T };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** A verified advocate by slug. The API answers 404 for unknown and for unverified advocates. */
export const fetchLawyer = (slug: string) => lookup<Lawyer>(`/lawyers/${encodeURIComponent(slug)}`, false);

/** A booking confirmation, as the viewer (their session cookie is forwarded) is allowed to see it. */
export const fetchConfirmation = (id: string) => lookup<BookingCreated>(`/bookings/${encodeURIComponent(id)}/confirmation`, true);
