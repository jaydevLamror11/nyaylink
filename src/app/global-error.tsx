'use client';

import { useEffect } from 'react';

/** Used when the root layout itself fails, so it cannot rely on the app's fonts, locale or styles. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Global error:', error.name, error.digest ?? '');
  }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#FAF6EE', color: '#1b1b1b', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 28, fontWeight: 500, margin: 0 }}>Something went wrong</h1>
          <p style={{ maxWidth: 420, marginTop: 16, color: '#555' }}>NyayLink could not load. Please try again.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 28, height: 44, padding: '0 22px', border: 0, borderRadius: 8, background: '#8a5a1f', color: '#fff', fontSize: 15, cursor: 'pointer' }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
