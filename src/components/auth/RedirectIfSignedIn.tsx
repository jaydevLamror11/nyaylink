'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { homeForRole } from '@/lib/auth/redirect';

/**
 * Signed-in visitors to /login or /signup go to their home (client: /account, advocate: /dashboard).
 * The form renders immediately. The session is checked once in the background: a 401 means "signed out" (the form
 * simply stays), and so does any failure (a slow or unreachable API must never keep people off the sign-in form).
 */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    api
      .getSession()
      .then((s) => {
        if (alive && s) router.replace(homeForRole(s.role));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [router]);
  return <>{children}</>;
}
