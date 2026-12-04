import { DashboardHome } from '@/components/dashboard/DashboardHome';

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ requests?: string | string[]; lead?: string | string[] }>;
}) {
  const { requests, lead } = await searchParams;
  // Calendar links open the full list so they can still highlight an accepted request.
  const focusedLeadId = typeof lead === 'string' ? lead : undefined;
  return <DashboardHome pendingOnly={requests === 'pending' && !focusedLeadId} focusedLeadId={focusedLeadId} />;
}
