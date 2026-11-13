'use client';

import { useEffect } from 'react';
import { buttonClass } from '@/components/primitives/styles';
import { useT } from '@/lib/i18n/locale';

/** Last line of defence for any page: a render error shows this instead of a blank screen. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error('Page error:', error.name, error.digest ?? '');
  }, [error]);
  return (
    <main id="main-content" className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper px-gutter py-section-sm text-center">
      <h1 className="font-display text-h1 font-medium text-ink">{t('Something went wrong')}</h1>
      <p className="mt-4 max-w-md text-lead text-muted">{t('The page could not be shown. Your information is safe. Please try again.')}</p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className={buttonClass({ variant: 'primary', size: 'md' })}>
          {t('Try again')}
        </button>
        {/* A plain link on purpose: it works even when the app's router state is what broke. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonClass({ variant: 'secondary', size: 'md' })}>
          {t('Back to home')}
        </a>
      </div>
    </main>
  );
}
