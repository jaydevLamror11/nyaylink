import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { DirectoryView } from '@/components/discover/DirectoryView';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Advocate directory · NyayLink', 'A neutral directory of advocates, filterable by city, practice area, language, consultation mode and fee.')),
  };
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#FAF6EE]" />}>
      <DirectoryView />
    </Suspense>
  );
}
