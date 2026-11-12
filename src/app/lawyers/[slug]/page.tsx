import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { LawyerProfileView } from '@/components/booking/LawyerProfileView';

export async function generateMetadata(): Promise<Metadata> {
  return metaText('Advocate profile · NyayLink', 'Enrollment details, practice areas and a way to request a consultation.');
}

export default async function LawyerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LawyerProfileView slug={slug} />;
}
