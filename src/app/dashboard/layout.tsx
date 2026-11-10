import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RoleGuard } from '@/components/dashboard/RoleGuard';

export const metadata: Metadata = {
  title: 'Advocate dashboard · NyayLink',
  robots: { index: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="advocate">{children}</RoleGuard>;
}
