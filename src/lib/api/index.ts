import { API_URL, httpDocuments } from './http';
import { mockApi } from './mock';
import type { ApiClient } from './types';

export * from './types';
export { SESSION_KEY, SESSION_EVENT } from './mock';

/** True when demo affordances (e.g. the OTP hint) should be shown. */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/** True when documents are stored by the FastAPI backend (NEXT_PUBLIC_API_BASE_URL is set) instead of in the browser. */
export const DOCUMENTS_REMOTE = API_URL !== '' && !USE_MOCKS;

/**
 * Single entry point for data access. Everything is mocked except the document vault, which uses the
 * FastAPI backend when NEXT_PUBLIC_API_BASE_URL is set (see lib/api/http.ts).
 */
export const api: ApiClient = DOCUMENTS_REMOTE ? { ...mockApi, ...httpDocuments } : mockApi;
