import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { ConfirmedView } from '@/components/booking/ConfirmedView';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await metaText('Request sent · NyayLink')), robots: { index: false } };
}

export default async function ConfirmedPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  return <ConfirmedView bookingId={bookingId} />;
}
