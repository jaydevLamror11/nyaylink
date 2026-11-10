import type { Metadata } from 'next';
import { LegalDocument } from '@/components/legal/LegalDocument';
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_TITLE } from '@/components/legal/terms';
import { metaText } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return metaText(
    'Terms of Use · NyayLink',
    'The terms for using NyayLink: what it is and is not, accounts, the advocate directory and acceptable use.',
  );
}

export default function TermsPage() {
  return (
    <LegalDocument
      title={TERMS_TITLE}
      intro={TERMS_INTRO}
      sections={TERMS_SECTIONS}
      other={{ href: '/privacy', label: 'Privacy Policy' }}
    />
  );
}
