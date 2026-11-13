'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { api, SESSION_EVENT, SESSION_KEY, type Session } from '@/lib/api';

/**
 * One session for the whole page, shared by the navbar, the dashboard frame and the route guard.
 *
 * The first component to mount starts one request; the others wait for the same answer instead of asking again.
 * Later mounts (client-side navigation) get the cached session at once and refresh it in the background when it is
 * older than STALE_MS. Sign-in, sign-out and signup refresh it straight away.
 */
const STALE_MS = 30_000;

let current: Session | null | undefined; // undefined = not known yet; null = signed out
let fetchedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

/** getSession() answers null for a 401 (signed out). Any other failure keeps what we had; the status banner
 * explains it and nothing here throws into the page. */
function refresh(): Promise<void> {
  inflight ??= api
    .getSession()
    .then((s) => {
      fetchedAt = Date.now();
      const same = JSON.stringify(s) === JSON.stringify(current);
      current = s;
      if (!same) emit();
    })
    .catch(() => undefined)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

/** undefined = still loading; null = signed out. */
export function useSession(): Session | null | undefined {
  const session = useSyncExternalStore(subscribe, () => current, () => undefined);
  useEffect(() => {
    if (current === undefined || Date.now() - fetchedAt > STALE_MS) void refresh();
    const reload = () => void refresh();
    const onStorage = (e: StorageEvent) => e.key === SESSION_KEY && void refresh();
    window.addEventListener(SESSION_EVENT, reload);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SESSION_EVENT, reload);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return session;
}
