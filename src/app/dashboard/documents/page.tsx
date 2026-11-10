import { DashboardFrame } from '@/components/dashboard/DashboardFrame';
import { VaultWorkspace } from '@/components/vault/VaultWorkspace';

export default function AdvocateDocumentsPage() {
  return (
    <DashboardFrame role="advocate">
      <VaultWorkspace role="advocate" />
    </DashboardFrame>
  );
}
