'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { parseRole } from '@/lib/auth/redirect';
import type { AppRole } from '@/lib/api';

/** Reads ?role= and ?next=, and switches role without a full reload. */
export function useRoleParam() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const role = parseRole(params.get('role'));
  const next = params.get('next');

  const setRole = useCallback(
    (r: AppRole) => {
      const q = new URLSearchParams(params.toString());
      q.set('role', r);
      router.replace(`${pathname}?${q.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const withParams = useCallback(
    (path: string, r: AppRole = role) => {
      const q = new URLSearchParams();
      q.set('role', r);
      if (next) q.set('next', next);
      return `${path}?${q.toString()}`;
    },
    [next, role],
  );

  return { role, next, setRole, withParams };
}
