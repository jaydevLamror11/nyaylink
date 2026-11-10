import { api, type VaultDocument } from '@/lib/api';
import { downloadName } from '@/lib/vault/files';

/** Saves a vault document to the device using its current name. */
export async function downloadDocument(doc: VaultDocument): Promise<void> {
  const blob = await api.getDocumentFile(doc.id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = downloadName(doc.name, doc.mimeType);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
