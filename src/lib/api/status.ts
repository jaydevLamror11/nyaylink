'use client';

import { useSyncExternalStore } from 'react';

/**
 * What the browser currently knows about the backend, shown by <ApiStatusBanner />:
 * - waking:      a request failed (timeout or network error) and is being retried automatically
 * - unreachable: a read failed after every retry; reloading the page tries again
 */
export interface ApiStatus {
  waking: boolean;
  unreachable: boolean;
}

let state: ApiStatus = { waking: false, unreachable: false };
const listeners = new Set<() => void>();

export function setApiStatus(patch: Partial<ApiStatus>): void {
  const next = { ...state, ...patch };
  if (next.waking === state.waking && next.unreachable === state.unreachable) return;
  state = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useApiStatus(): ApiStatus {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
