import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RoleGuard } from '@/components/dashboard/RoleGuard';

export const metadata: Metadata = {
  title: 'Your account · NyayLink',
  robots: { index: false },
};

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="client">{children}</RoleGuard>;
}
