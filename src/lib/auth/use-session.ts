'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { api, SESSION_EVENT, SESSION_KEY, type Session } from '@/lib/api';

/**
 * One session for the whole page, shared by the navbar, the dashboard frame and the route guard.
 *
 * The first component to mount starts one request; the others wait for the same answer instead of asking again.
 * Later mounts (client-side navigation) get the cached session at once and refresh it in the background when it is
 * older than STALE_MS.
 *
 * Sign-in, signup and sign-out announce the session the API just returned (the event's `detail`). It is stored at
 * once and any session request that was already on its way is discarded: that request left before the cookie
 * existed and would answer "signed out", which used to bounce people between /login and /dashboard.
 */
const STALE_MS = 30_000;

let current: Session | null | undefined; // undefined = not known yet; null = signed out
let fetchedAt = 0;
let inflight: Promise<void> | null = null;
let generation = 0; // bumped whenever the session is set directly, so older in-flight answers are ignored
let setByAnnouncement = false;
let sessionRequestFailed = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

/** getSession() answers null for a 401 (signed out). Any other failure keeps what we had; the status banner
 * explains it and nothing here throws into the page. */
function refresh(): Promise<void> {
  const started = generation;
  inflight ??= api
    .getSession()
    .then((s) => {
      if (started !== generation) return;
      fetchedAt = Date.now();
      setByAnnouncement = false;
      sessionRequestFailed = false;
      current = s;
      emit(); // also when unchanged: a stale "signed out" turns back into a fresh one
    })
    .catch(() => {
      if (started !== generation || sessionRequestFailed) return;
      sessionRequestFailed = true;
      emit();
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function announce(s: Session | null): void {
  generation++;
  inflight = null;
  fetchedAt = Date.now();
  setByAnnouncement = true;
  sessionRequestFailed = false;
  const same = JSON.stringify(s) === JSON.stringify(current);
  current = s;
  if (!same) emit();
}

/** True when the current session was handed over by a sign-in/signup in this tab (rather than found by asking the
 * API). The sign-in screen navigates by itself then, so the "already signed in" redirect must stay out of the way. */
export const sessionJustAnnounced = () => setByAnnouncement;

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

/** A "signed out" answer older than STALE_MS is not trusted to send anyone to /login: it reads as "loading" until
 * the refresh that useSession() starts has answered. (A signed-in answer is only ever shown, never acted on alone.) */
const snapshot = () => (current === null && Date.now() - fetchedAt > STALE_MS ? undefined : current);
// Public UI may recover after a lookup exhausts its retries. Guards still require a real answer.
const publicSnapshot = () => (!current && sessionRequestFailed ? null : snapshot());

let listening = false;
/** Installed once for the whole page, not once per component. */
function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener(SESSION_EVENT, (e) => {
    const detail = (e as CustomEvent<Session | null | undefined>).detail;
    if (detail !== undefined) announce(detail);
    else void refresh();
  });
  window.addEventListener('storage', (e) => e.key === SESSION_KEY && void refresh());
}

/** undefined = still loading; null = signed out. */
export function useSession({ showPublicOnError = false } = {}): Session | null | undefined {
  const session = useSyncExternalStore(subscribe, showPublicOnError ? publicSnapshot : snapshot, () => undefined);
  useEffect(() => {
    listen();
    if (current === undefined || Date.now() - fetchedAt > STALE_MS) void refresh();
  }, []);
  return session;
}
