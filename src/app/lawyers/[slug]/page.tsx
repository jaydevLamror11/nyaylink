import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { metaText } from '@/lib/i18n/server';
import { USE_MOCKS } from '@/lib/api';
import { fetchLawyer } from '@/lib/api/server';
import { LawyerProfileView } from '@/components/booking/LawyerProfileView';

export async function generateMetadata(): Promise<Metadata> {
  return metaText('Advocate profile · NyayLink', 'Enrollment details, practice areas and a way to request a consultation.');
}

export default async function LawyerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Unknown and unverified advocates get a real HTTP 404. The demo mock lives in the browser, so it skips this.
  const found = USE_MOCKS ? null : await fetchLawyer(slug);
  if (found?.kind === 'missing') notFound();
  return <LawyerProfileView slug={slug} initial={found?.kind === 'found' ? found.value : undefined} />;
}
