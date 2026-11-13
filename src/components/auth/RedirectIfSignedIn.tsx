'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { homeForRole } from '@/lib/auth/redirect';
import { sessionJustAnnounced, useSession } from '@/lib/auth/use-session';

/**
 * Signed-in visitors to /login or /signup go to their home (client: /account, advocate: /dashboard).
 * The form renders immediately and the shared session is checked in the background (a signed-out answer, or no answer
 * from a slow API, simply leaves the form in place). Redirects at most once.
 *
 * It stays out of the way when the session was just created by signing in on this very screen: the form navigates
 * itself, and a second navigation from here is what made the sign-in box flicker.
 */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = useSession();
  const redirected = useRef(false);
  useEffect(() => {
    if (!session || redirected.current || sessionJustAnnounced()) return;
    redirected.current = true;
    router.replace(homeForRole(session.role));
  }, [session, router]);
  return <>{children}</>;
}
