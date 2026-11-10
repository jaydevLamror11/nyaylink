import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdvocateGuard } from '@/components/dashboard/AdvocateGuard';

export const metadata: Metadata = {
  title: 'Advocate dashboard · NyayLink',
  robots: { index: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <AdvocateGuard>{children}</AdvocateGuard>;
}
