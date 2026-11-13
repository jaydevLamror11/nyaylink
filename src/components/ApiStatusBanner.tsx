'use client';

import { useEffect, useState } from 'react';
import { API_MISCONFIGURED } from '@/lib/api';
import { useApiStatus } from '@/lib/api/status';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';
import { buttonClass } from '@/components/primitives/styles';

const CONFIG_MESSAGE = N('NyayLink cannot reach its server: the API address is not configured for this site.');
const WAKING_MESSAGE = N('The server is waking up. This can take up to a minute. Trying again…');
const UNREACHABLE_MESSAGE = N('We could not reach the server.');
const ERROR_MESSAGE = N('Something went wrong on this page.');

/**
 * App-wide status line at the bottom of every page: API not configured, server waking up (automatic retries
 * running), server unreachable (with "Try again"), and any unhandled error or promise rejection, so a failure
 * is always visible and never a silent blank page. "Try again" reloads the page, which re-runs every load.
 */
export function ApiStatusBanner() {
  const t = useT();
  const { waking, unreachable } = useApiStatus();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onRejection = (e: PromiseRejectionEvent) => {
      // Reasons can carry user data, so only the error type is logged.
      console.error('Unhandled promise rejection:', e.reason instanceof Error ? e.reason.name : typeof e.reason);
      e.preventDefault();
      setFailed(true);
    };
    const onError = (e: ErrorEvent) => {
      // Resource and ResizeObserver noise is not an application error.
      if (!e.error) return;
      console.error('Unhandled error:', e.error instanceof Error ? e.error.name : typeof e.error);
      setFailed(true);
    };
    window.addEventListener('unhandledrejection', onRejection);
    window.addEventListener('error', onError);
    return () => {
      window.removeEventListener('unhandledrejection', onRejection);
      window.removeEventListener('error', onError);
    };
  }, []);

  let message: string | null = null;
  let canRetry = true;
  if (API_MISCONFIGURED) {
    message = CONFIG_MESSAGE;
    canRetry = false;
  } else if (waking) {
    message = WAKING_MESSAGE;
    canRetry = false;
  } else if (failed) {
    message = ERROR_MESSAGE;
  } else if (unreachable) {
    message = UNREACHABLE_MESSAGE;
  }
  if (!message) return null;

  return (
    <div
      role={API_MISCONFIGURED || failed ? 'alert' : 'status'}
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-xl border border-line-strong bg-raised px-4 py-3 text-small text-ink shadow-lg"
    >
      <span>{t(message)}</span>
      <span className="flex items-center gap-2">
        {failed && !API_MISCONFIGURED && !waking && (
          <button type="button" onClick={() => setFailed(false)} className={buttonClass({ variant: 'quiet', size: 'sm' })}>
            {t('Dismiss')}
          </button>
        )}
        {canRetry && (
          <button type="button" onClick={() => window.location.reload()} className={buttonClass({ variant: 'primary', size: 'sm' })}>
            {t('Try again')}
          </button>
        )}
      </span>
    </div>
  );
}
