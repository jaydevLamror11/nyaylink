import type { Metadata } from 'next';
import { metaText } from '@/lib/i18n/server';
import type { ReactNode } from 'react';
import { RoleGuard } from '@/components/dashboard/RoleGuard';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText('Advocate dashboard · NyayLink')),
    robots: { index: false },
  };
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="advocate">{children}</RoleGuard>;
}
