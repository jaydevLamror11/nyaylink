'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, GOOGLE_CLIENT_ID, USE_MOCKS, type AppRole, type Session } from '@/lib/api';
import { OrDivider } from './controls';
import { toast } from './toast';

interface Gis {
  accounts: {
    id: {
      initialize(opts: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: string }): void;
      renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
    };
  };
}

const SRC = 'https://accounts.google.com/gsi/client';
let loading: Promise<Gis> | null = null;

function loadGis(): Promise<Gis> {
  const w = window as unknown as { google?: Gis };
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  loading ??= new Promise<Gis>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = () => (w.google?.accounts?.id ? resolve(w.google) : reject(new Error('gis')));
    s.onerror = () => {
      loading = null;
      reject(new Error('gis'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * "Continue with Google" through Google Identity Services. The ID token goes to POST /auth/google, which verifies
 * it. Renders nothing when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set (or on the mock), divider included.
 */
export function GoogleSignIn({ role, onDone }: { role: AppRole; onDone: (session: Session) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const enabled = !USE_MOCKS && GOOGLE_CLIENT_ID !== '';
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadGis()
      .then((gis) => {
        if (!alive || !box.current) return;
        gis.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            if (!credential) return;
            try {
              done.current(await api.signInWithGoogle(credential, role));
            } catch (err) {
              toast(err instanceof ApiError ? err.message : 'Google sign-in did not work. Please try again.');
            }
          },
        });
        gis.accounts.id.renderButton(box.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', width: box.current.offsetWidth || 320 });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [enabled, role]);

  if (!enabled || failed) return null;
  return (
    <>
      <OrDivider />
      <div ref={box} className="flex min-h-[44px] w-full justify-center" />
    </>
  );
}
