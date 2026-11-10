'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { homeForRole } from '@/lib/auth/redirect';

/**
 * Signed-in visitors to /login or /signup go to their home (client: /account, advocate: /dashboard).
 * Checked once on arrival so a fresh sign-in on this page can still honour ?next.
 */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    api.getSession().then((s) => {
      if (!alive) return;
      if (s) router.replace(homeForRole(s.role));
      else setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [router]);
  if (!ready) return <div className="min-h-[100dvh] bg-[#FAF6EE]" aria-busy="true" />;
  return <>{children}</>;
}
