import type { Metadata } from 'next';
import { AdminReview } from '@/components/admin/AdminReview';
import { RoleGuard } from '@/components/dashboard/RoleGuard';

export const metadata: Metadata = { title: 'Advocate review · NyayLink', robots: { index: false } };

export default function AdminPage() {
  return (
    <RoleGuard role="admin">
      <AdminReview />
    </RoleGuard>
  );
}
