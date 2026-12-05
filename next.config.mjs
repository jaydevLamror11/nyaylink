import { PHASE_PRODUCTION_BUILD } from 'next/constants.js';
import bundleAnalyzer from '@next/bundle-analyzer';

// `ANALYZE=true npm run build -- --webpack` writes the bundle reports to .next/analyze.
const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });

/**
 * A production build must know where the API is. NEXT_PUBLIC_API_BASE_URL is inlined into the browser bundle at
 * build time, so a build made without it would ship a site whose requests go nowhere (or to its own origin).
 * Fail the build instead. NEXT_PUBLIC_USE_MOCKS=true (UI work on the in-browser mock) is exempt.
 * On Vercel the value must be https; a local `next build` may point at http://localhost.
 */
function checkApiBaseUrl() {
  if (
    process.env.NEXT_PUBLIC_USE_MOCKS === 'true' &&
    process.env.NEXT_PUBLIC_USE_REAL_AUTH_WITH_MOCK_DIRECTORY !== 'true'
  ) {
    return;
  }
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').trim();
  const fail = (why) => {
    throw new Error(
      `NEXT_PUBLIC_API_BASE_URL ${why}. Set it to the API origin, for example https://api.nyay.link, in the environment of this build ` +
        '(on Vercel: Project Settings, Environment Variables, for the Production and Preview environments, then redeploy). ' +
        'NEXT_PUBLIC_USE_MOCKS=true skips this check.',
    );
  };
  if (!raw) fail('is not set');
  let url;
  try {
    url = new URL(raw);
  } catch {
    fail('is not a valid absolute URL');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local && !process.env.VERCEL)) {
    fail('must be an https:// URL');
  }
}

/** @type {(phase: string) => import('next').NextConfig} */
export default function config(phase) {
  if (phase === PHASE_PRODUCTION_BUILD) checkApiBaseUrl();
  return withBundleAnalyzer({
    reactStrictMode: true,
    images: { formats: ['image/avif', 'image/webp'], minimumCacheTTL: 60 * 60 * 24 * 30 },
    outputFileTracingIncludes: {
      '/api/local-roster': ['./.local-roster/roster.json'],
      '/api/local-roster/portrait/[file]': ['./.local-roster/portraits/*'],
    },
  });
}
