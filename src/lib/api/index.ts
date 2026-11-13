import { API_CONFIGURED, API_URL, httpApi } from './http';
import { mockApi } from './mock';
import type { ApiClient } from './types';

export * from './types';
export { SESSION_KEY, SESSION_EVENT } from './mock';

/** NEXT_PUBLIC_USE_MOCKS=true runs on the in-browser mock (UI work only); anything else uses the real backend. */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/** True when documents are stored by the FastAPI backend instead of in the browser. */
export const DOCUMENTS_REMOTE = !USE_MOCKS;

/** The base URL of the backend. When it is unset (and mocks are off) no request is sent: calls fail with `not_configured`. */
export { API_URL };

/** False when the real backend is selected but NEXT_PUBLIC_API_BASE_URL is missing or not an absolute URL. */
export const API_MISCONFIGURED = !USE_MOCKS && !API_CONFIGURED;

/** Google Identity Services client id. The Google button is hidden when it is not set (or on the mock). */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

/** Single entry point for data access: both implementations satisfy ApiClient (see lib/api/types.ts). */
export const api: ApiClient = USE_MOCKS ? mockApi : httpApi;
