import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { RedirectIfSignedIn } from '@/components/auth/RedirectIfSignedIn';
import { LoginView } from '@/components/auth/LoginView';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Sign in · NyayLink', 'Sign in to NyayLink as a client or an advocate.')),
    robots: { index: false },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#FAF6EE]" />}>
      <RedirectIfSignedIn>
        <LoginView />
      </RedirectIfSignedIn>
    </Suspense>
  );
}
