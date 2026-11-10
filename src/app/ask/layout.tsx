import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { metaText } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return metaText(
    'Ask a legal question · NyayLink',
    'Describe your situation by voice or text in Hindi, English or ten other Indian languages. General information, not legal advice. No account needed.',
  );
}

export default function AskLayout({ children }: { children: ReactNode }) {
  return children;
}
