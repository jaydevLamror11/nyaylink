import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { metaText } from '@/lib/i18n/server';
import { USE_MOCKS } from '@/lib/api';
import { fetchConfirmation } from '@/lib/api/server';
import { ConfirmedView } from '@/components/booking/ConfirmedView';

export async function generateMetadata(): Promise<Metadata> {
  // The link carries a secret (?t=): keep it out of Referer headers and search indexes.
  return { ...(await metaText('Request sent · NyayLink')), robots: { index: false }, referrer: 'no-referrer' };
}

export default async function ConfirmedPage({
  params, searchParams,
}: { params: Promise<{ bookingId: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const { bookingId } = await params;
  const { t } = await searchParams;
  const token = typeof t === 'string' && t.length > 0 && t.length <= 200 ? t : undefined;
  // Without a valid token (or the signed-in owner's cookie) the API answers 404, and so does this page.
  const found = USE_MOCKS ? null : await fetchConfirmation(bookingId, token);
  if (found?.kind === 'missing') notFound();
  return <ConfirmedView bookingId={bookingId} initial={found?.kind === 'found' ? found.value : undefined} />;
}
