'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, GOOGLE_CLIENT_ID, USE_REAL_AUTH, type AppRole, type GoogleSignInResult, type Session } from '@/lib/api';
import { homeForRole, safeNext } from '@/lib/auth/redirect';
import { useT } from '@/lib/i18n/locale';
import { useErrorText } from '@/lib/i18n/use-error-text';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';
import { OrDivider } from './controls';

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
export function GoogleSignIn({
  role,
  onDone,
  showDivider = true,
}: {
  role: AppRole;
  onDone: (result: GoogleSignInResult) => void;
  showDivider?: boolean;
}) {
  const t = useT();
  const errorText = useErrorText();
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const enabled = USE_REAL_AUTH && GOOGLE_CLIENT_ID !== '';
  const done = useRef(onDone);
  const fail = useRef<(err: unknown) => void>(() => undefined);
  useEffect(() => {
    done.current = onDone;
    fail.current = (err) =>
      setProblem(errorText(err, t('Google sign-in did not work. Please try again.')));
  });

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
            setProblem(null);
            try {
              done.current(await api.signInWithGoogle(credential, role));
            } catch (err) {
              fail.current(err);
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
      {showDivider && <OrDivider />}
      <div ref={box} className="flex min-h-[44px] w-full justify-center" />
      {problem && (
        <Notice tone="danger" role="alert" className="mt-4">
          {problem}
        </Notice>
      )}
    </>
  );
}

export function GoogleRoleMismatchNotice({ session, next }: { session: Session; next: string | null }) {
  const t = useT();
  const target = safeNext(next, homeForRole(session.role));
  const isAdvocate = session.role === 'advocate';
  return (
    <Notice tone="info" role="status" className="mb-5">
      <div className="space-y-3">
        <p>
          {isAdvocate
            ? t('This Google account is registered as an advocate. Your account role stays advocate.')
            : t('This Google account is registered as a client. Your account role stays client.')}
        </p>
        <Link href={target} className={buttonClass({ variant: 'primary', size: 'md' })}>
          {isAdvocate ? t('Continue to advocate dashboard') : t('Continue to client account')}
        </Link>
      </div>
    </Notice>
  );
}
