import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { USE_MOCKS } from '@/lib/api';
import { fetchDirectory } from '@/lib/api/server';
import { DirectoryView } from '@/components/discover/DirectoryView';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Advocate directory · NyayLink', 'A neutral directory of advocates, filterable by city, practice area, language, consultation mode and fee.')),
  };
}

export default async function DiscoverPage() {
  // The unfiltered list is the same for everyone: fetch it here (cached for a minute). Filtered views, and the demo
  // mock (which lives in the browser), load from the browser as before.
  const initial = USE_MOCKS ? null : await fetchDirectory();
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-paper" />}>
      <DirectoryView initial={initial ?? undefined} />
    </Suspense>
  );
}
