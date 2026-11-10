import type { Metadata } from 'next';
import { NotFoundView } from '@/components/NotFoundView';
import { metaText } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return metaText('Page not found · NyayLink', 'This page does not exist.');
}

export default function NotFound() {
  return <NotFoundView />;
}
