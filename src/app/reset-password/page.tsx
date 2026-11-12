import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { ResetPasswordView } from '@/components/auth/ResetPasswordView';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await metaText('Choose a new password · NyayLink')), robots: { index: false }, referrer: 'no-referrer' };
}

export default function Page() {
  return <ResetPasswordView />;
}
