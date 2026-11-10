import { DashboardFrame } from '@/components/dashboard/DashboardFrame';
import { VaultWorkspace } from '@/components/vault/VaultWorkspace';

export default function ClientDocumentsPage() {
  return (
    <DashboardFrame role="client">
      <VaultWorkspace role="client" />
    </DashboardFrame>
  );
}
