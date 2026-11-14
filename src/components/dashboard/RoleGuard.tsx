'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Role } from '@/lib/api';
import { homeForRole } from '@/lib/auth/redirect';
import { useSession } from '@/lib/auth/use-session';

/**
 * Protects a dashboard area. Signed-out visitors go to /login?role=<role>&next=<path>;
 * visitors signed in with the other role go to their own home.
 */
export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const isLoginAlias = pathname === '/dashboard/login';

  // One redirect per page: redirecting again for the same page is how a sign-in used to loop between here and /login.
  const redirectedFrom = useRef<string | null>(null);

  useEffect(() => {
    if (session === undefined || session?.role === role || isLoginAlias) return;
    if (redirectedFrom.current === pathname) return;
    redirectedFrom.current = pathname;
    if (session) router.replace(homeForRole(session.role));
    else router.replace(`/login?role=${role === 'admin' ? 'client' : role}&next=${encodeURIComponent(pathname || homeForRole(role))}`);
  }, [session, pathname, router, isLoginAlias, role]);

  if (isLoginAlias) return <>{children}</>;

  // Show a calm loading skeleton while checking the session; never flash mock content
  if (session === undefined) {
    return (
      <div className="min-h-[100dvh] bg-paper px-6 py-24 flex items-center justify-center" aria-busy="true">
        <div className="flex flex-col items-center gap-3">
          <svg className="nl-spin h-7 w-7 text-forest" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
          </svg>
          <span className="font-display text-small text-forest">Loading workspace…</span>
        </div>
      </div>
    );
  }

  if (session?.role !== role) {
    return (
      <div className="min-h-[100dvh] bg-paper px-6 py-24" aria-busy="true">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-8 w-56 nl-skeleton rounded bg-raised" />
          <div className="h-40 nl-skeleton rounded-xl bg-raised" />
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
