import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import type { ReactNode } from 'react';
import { RoleGuard } from '@/components/dashboard/RoleGuard';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Your account · NyayLink')),
    robots: { index: false },
  };
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="client">{children}</RoleGuard>;
}
