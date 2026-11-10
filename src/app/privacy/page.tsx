import type { Metadata } from 'next';
import { LegalDocument } from '@/components/legal/LegalDocument';
import { PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_TITLE } from '@/components/legal/privacy';
import { metaText } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return metaText(
    'Privacy Policy · NyayLink',
    'What personal data NyayLink collects, why, who receives it, and how to use your rights or reach the grievance officer.',
  );
}

export default function PrivacyPage() {
  return (
    <LegalDocument
      title={PRIVACY_TITLE}
      intro={PRIVACY_INTRO}
      sections={PRIVACY_SECTIONS}
      other={{ href: '/terms', label: 'Terms of Use' }}
    />
  );
}
