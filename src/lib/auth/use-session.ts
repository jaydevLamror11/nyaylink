'use client';

import { useEffect, useState } from 'react';
import { api, SESSION_EVENT, SESSION_KEY, type Session } from '@/lib/api';

/** undefined = still loading; null = signed out. */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const load = () => api.getSession().then((s) => alive && setSession(s));
    load();
    const onStorage = (e: StorageEvent) => e.key === SESSION_KEY && load();
    window.addEventListener(SESSION_EVENT, load);
    window.addEventListener('storage', onStorage);
    return () => {
      alive = false;
      window.removeEventListener(SESSION_EVENT, load);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return session;
}
