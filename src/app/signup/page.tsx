import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RedirectIfSignedIn } from '@/components/auth/RedirectIfSignedIn';
import { SignupView } from '@/components/auth/SignupView';

export const metadata: Metadata = {
  title: 'Create your account · NyayLink',
  description: 'Create a NyayLink account as a client or an enrolled advocate.',
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#0A0E16]" />}>
      <RedirectIfSignedIn>
        <SignupView />
      </RedirectIfSignedIn>
    </Suspense>
  );
}
