import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DirectoryView } from '@/components/discover/DirectoryView';

export const metadata: Metadata = {
  title: 'Advocate directory · NyayLink',
  description: 'A neutral directory of advocates, filterable by practice area, language and consultation mode.',
};

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#0A0E16]" />}>
      <DirectoryView />
    </Suspense>
  );
}
