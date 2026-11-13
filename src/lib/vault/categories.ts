import type { AppRole } from '@/lib/api/types';
import { N } from '@/lib/i18n/translate';

export interface VaultCategory {
  id: string;
  label: string;
}

export const VAULT_CATEGORIES: Record<AppRole, VaultCategory[]> = {
  client: [
    { id: 'identity', label: N('Identity and address proof') },
    { id: 'property', label: N('Property papers') },
    { id: 'agreements', label: N('Agreements and contracts') },
    { id: 'notices', label: N('Notices and court orders') },
    { id: 'receipts', label: N('Receipts and bills') },
    { id: 'evidence', label: N('Photos and messages') },
    { id: 'other', label: N('Other') },
  ],
  advocate: [
    { id: 'pleadings', label: N('Pleadings and petitions') },
    { id: 'orders', label: N('Orders and judgments') },
    { id: 'client_docs', label: N('Client documents') },
    { id: 'agreements', label: N('Drafts and agreements') },
    { id: 'research', label: N('Research and notes') },
    { id: 'templates', label: N('Templates') },
    { id: 'other', label: N('Other') },
  ],
};

export const categoryLabel = (role: AppRole, id: string) =>
  (VAULT_CATEGORIES[role].find((c) => c.id === id) ?? VAULT_CATEGORIES[role].at(-1)!).label;
