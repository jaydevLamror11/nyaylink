'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/use-session';

/** /dashboard/* requires an advocate session; otherwise -> /login?role=advocate&next=<path>. */
export function AdvocateGuard({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = session?.role === 'advocate';
  const isLoginAlias = pathname === '/dashboard/login';

  useEffect(() => {
    if (session === undefined || allowed || isLoginAlias) return;
    router.replace(`/login?role=advocate&next=${encodeURIComponent(pathname || '/dashboard')}`);
  }, [session, allowed, pathname, router, isLoginAlias]);

  if (isLoginAlias) return <>{children}</>;
  if (!allowed) {
    return (
      <div className="min-h-[100dvh] bg-[#0A0E16] px-6 py-24" aria-busy="true">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-8 w-56 animate-pulse rounded bg-[#111724]" />
          <div className="h-40 animate-pulse rounded-xl bg-[#111724]" />
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
