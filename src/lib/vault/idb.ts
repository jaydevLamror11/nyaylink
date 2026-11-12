import { ApiError } from '@/lib/api/types';

/**
 * Browser-side store for the demo document vault. Files do not fit in localStorage, so they live in
 * IndexedDB: one store for the details of each document, one for the file itself.
 */
const DB_NAME = 'nyaylink-vault';
const META = 'docs';
const FILES = 'files';

export interface StoredDoc {
  id: string;
  userId: string;
  name: string;
  category: string;
  note?: string;
  size: number;
  mimeType: string;
  sharedWith?: string[];
  addedAt: string;
  updatedAt: string;
}

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new ApiError('vault_unavailable', 'This browser cannot store documents.'));
  }
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore(META, { keyPath: 'id' }).createIndex('userId', 'userId');
      db.createObjectStore(FILES);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new ApiError('vault_unavailable', 'This browser cannot store documents.'));
    req.onblocked = () => reject(new ApiError('vault_unavailable', 'This browser cannot store documents.'));
  }).catch((e) => {
    opening = null;
    throw e;
  });
  return opening;
}

const asApiError = (err: unknown) =>
  err instanceof ApiError
    ? err
    : (err as DOMException)?.name === 'QuotaExceededError'
      ? new ApiError('vault_full', 'This browser has no room left to store documents.')
      : new ApiError('vault_unavailable', 'The document could not be saved in this browser.');

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(asApiError(tx.error));
    tx.onabort = () => reject(asApiError(tx.error));
  });
}

const request = <T,>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(asApiError(req.error));
  });

export async function listDocs(userId: string): Promise<StoredDoc[]> {
  const db = await open();
  const index = db.transaction(META).objectStore(META).index('userId');
  return request<StoredDoc[]>(index.getAll(userId));
}

export async function getDoc(id: string): Promise<StoredDoc | undefined> {
  const db = await open();
  return request<StoredDoc | undefined>(db.transaction(META).objectStore(META).get(id));
}

export async function putDoc(doc: StoredDoc, file?: Blob): Promise<void> {
  const db = await open();
  const tx = db.transaction(file ? [META, FILES] : [META], 'readwrite');
  const finished = done(tx);
  tx.objectStore(META).put(doc);
  if (file) tx.objectStore(FILES).put(file, doc.id);
  await finished;
}

export async function deleteDoc(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction([META, FILES], 'readwrite');
  const finished = done(tx);
  tx.objectStore(META).delete(id);
  tx.objectStore(FILES).delete(id);
  await finished;
}

export async function getFile(id: string): Promise<Blob | undefined> {
  const db = await open();
  return request<Blob | undefined>(db.transaction(FILES).objectStore(FILES).get(id));
}
