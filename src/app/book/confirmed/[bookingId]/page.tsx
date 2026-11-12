import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { metaText } from '@/lib/i18n/server';
import { USE_MOCKS } from '@/lib/api';
import { fetchConfirmation } from '@/lib/api/server';
import { ConfirmedView } from '@/components/booking/ConfirmedView';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await metaText('Request sent · NyayLink')), robots: { index: false } };
}

export default async function ConfirmedPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  // A booking that does not exist, or belongs to another signed-in client, is a real HTTP 404.
  const found = USE_MOCKS ? null : await fetchConfirmation(bookingId);
  if (found?.kind === 'missing') notFound();
  return <ConfirmedView bookingId={bookingId} initial={found?.kind === 'found' ? found.value : undefined} />;
}
