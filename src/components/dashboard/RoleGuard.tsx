'use client';

import { useEffect, type ReactNode } from 'react';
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
  const allowed = session?.role === role;
  const isLoginAlias = pathname === '/dashboard/login';

  useEffect(() => {
    if (session === undefined || allowed || isLoginAlias) return;
    if (session) router.replace(homeForRole(session.role));
    else router.replace(`/login?role=${role === 'admin' ? 'client' : role}&next=${encodeURIComponent(pathname || homeForRole(role))}`);
  }, [session, allowed, pathname, router, isLoginAlias, role]);

  if (isLoginAlias) return <>{children}</>;
  if (!allowed) {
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
