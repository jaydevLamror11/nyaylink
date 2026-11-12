import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import { ForgotPasswordView } from '@/components/auth/ForgotPasswordView';

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await metaText('Reset password · NyayLink')), robots: { index: false }, referrer: 'no-referrer' };
}

export default function Page() {
  return <ForgotPasswordView />;
}
