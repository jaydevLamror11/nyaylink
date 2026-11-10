import { mockApi } from './mock';
import type { ApiClient } from './types';

export * from './types';
export { SESSION_KEY, SESSION_EVENT } from './mock';

/** True when demo affordances (e.g. the OTP hint) should be shown. */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/**
 * Single entry point for data access. Only the mock implementation exists
 * today; an HTTP client implementing ApiClient (see AGENTS.md, planned REST
 * contract) will be selected here when the FastAPI backend lands.
 */
export const api: ApiClient = mockApi;
