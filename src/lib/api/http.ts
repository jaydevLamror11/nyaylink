import { MAX_FILE_BYTES, checkFile, typeOf } from '@/lib/vault/files';
import { ApiError, type ApiClient, type VaultDocument } from './types';

/**
 * Base URL of the FastAPI backend. When it is unset the app runs entirely on mocks.
 * Only the document vault has an HTTP implementation so far; every other ApiClient method is still mocked.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '');

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { credentials: 'include', ...init });
  } catch {
    throw new ApiError('network_error', 'Could not reach NyayLink. Check your connection and try again.');
  }
  if (!res.ok) {
    let code = 'request_failed';
    let message = 'Something went wrong. Please try again.';
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
      message = body?.error?.message ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(code, message);
  }
  return res;
}

const json = (body: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** PUTs the file straight to the storage URL (never through the API). At most 3 attempts. */
async function putFile(url: string, headers: Record<string, string>, file: File): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { method: 'PUT', headers, body: file, credentials: 'omit' });
      if (res.ok) return;
      if (res.status < 500) break; // a 4xx will not get better by retrying
    } catch {
      /* network error: retry */
    }
  }
  throw new ApiError('upload_failed', 'The file could not be uploaded. Please try again.');
}

export const httpDocuments: Pick<
  ApiClient,
  'listDocuments' | 'addDocument' | 'updateDocument' | 'deleteDocument' | 'getDocumentFile'
> = {
  async listDocuments(filter) {
    const q = filter?.leadId ? `?leadId=${encodeURIComponent(filter.leadId)}` : '';
    return (await (await request(`/documents${q}`)).json()) as VaultDocument[];
  },

  async addDocument(file, meta) {
    const problem = checkFile(file);
    if (problem === 'size') throw new ApiError('file_too_large', `Files can be up to ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
    if (problem) throw new ApiError('file_type', 'This file type is not supported.');

    // 1. Ask for an upload URL (the server checks type, size and quota).
    const slot = (await (
      await request('/documents/upload-url', {
        method: 'POST',
        ...json({ fileName: file.name, mimeType: typeOf(file.name)!.mime, sizeBytes: file.size, category: meta.category, note: meta.note?.trim() || undefined, leadId: meta.leadId }),
      })
    ).json()) as { documentId: string; uploadUrl: string; headers: Record<string, string> };

    // 2. The browser sends the file directly to storage.
    try {
      await putFile(slot.uploadUrl, slot.headers, file);
    } catch (err) {
      await request(`/documents/${slot.documentId}`, { method: 'DELETE' }).catch(() => undefined);
      throw err;
    }

    // 3. The server checks the real bytes, encrypts the file and files it in the vault.
    let doc = (await (await request(`/documents/${slot.documentId}/complete`, { method: 'POST' })).json()) as VaultDocument;
    const name = meta.name?.trim();
    if (name && name !== doc.name) doc = await httpDocuments.updateDocument(doc.id, { name });
    return doc;
  },

  async updateDocument(id, patch) {
    return (await (await request(`/documents/${encodeURIComponent(id)}`, { method: 'PATCH', ...json(patch) })).json()) as VaultDocument;
  },

  async deleteDocument(id) {
    await request(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getDocumentFile(id) {
    return (await request(`/documents/${encodeURIComponent(id)}/download`)).blob();
  },
};
