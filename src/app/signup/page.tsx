import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { RedirectIfSignedIn } from '@/components/auth/RedirectIfSignedIn';
import { SignupView } from '@/components/auth/SignupView';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Create your account · NyayLink', 'Create a NyayLink account as a client or an enrolled advocate.')),
    robots: { index: false },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#FAF6EE]" />}>
      <RedirectIfSignedIn>
        <SignupView />
      </RedirectIfSignedIn>
    </Suspense>
  );
}
