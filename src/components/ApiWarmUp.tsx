'use client';

import { useEffect } from 'react';
import { API_URL, USE_REAL_AUTH } from '@/lib/api';

/**
 * The API host may be asleep or its connection cold. On the first load we quietly send one request to /health
 * (no cookies, answer ignored) so the host is awake and the TLS connection is open by the time the page asks for
 * data. It never touches the status banner: the real requests, and their own timeouts, decide what the visitor sees.
 */
export function ApiWarmUp() {
  useEffect(() => {
    if (!USE_REAL_AUTH || !API_URL) return;
    fetch(`${API_URL}/health`, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', keepalive: true }).catch(() => undefined);
  }, []);
  if (!USE_REAL_AUTH || !API_URL) return null;
  // React hoists these into <head>; the connection is opened while the page is still being parsed.
  return (
    <>
      <link rel="preconnect" href={API_URL} crossOrigin="use-credentials" />
      <link rel="dns-prefetch" href={API_URL} />
    </>
  );
}
