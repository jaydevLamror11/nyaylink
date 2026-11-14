import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { metaText } from '@/lib/i18n/server';
import { DesignShowcase } from './showcase';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await metaText('Design foundation · NyayLink')), robots: { index: false, follow: false } };
}

/** No production switch or bypass: this specimen route exists only in the development server. */
export default function DesignPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <DesignShowcase />;
}
