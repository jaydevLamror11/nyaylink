'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type VaultDocument, type VaultDocumentMeta } from '@/lib/api';

export function useDocuments() {
  const [docs, setDocs] = useState<VaultDocument[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    api
      .listDocuments()
      .then(setDocs)
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  const add = useCallback(async (file: File, meta: VaultDocumentMeta) => {
    const created = await api.addDocument(file, meta);
    setDocs((prev) => [...(prev ?? []), created]);
    return created;
  }, []);

  const update = useCallback(async (id: string, patch: Partial<VaultDocumentMeta>) => {
    const updated = await api.updateDocument(id, patch);
    setDocs((prev) => (prev ?? []).map((d) => (d.id === id ? updated : d)));
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteDocument(id);
    setDocs((prev) => (prev ?? []).filter((d) => d.id !== id));
  }, []);

  return { docs, error, reload: load, add, update, remove };
}
