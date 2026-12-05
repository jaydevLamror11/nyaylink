import { API_CONFIGURED, API_URL, httpApi } from './http';
import { mockApi } from './mock';
import { pitchRole } from './pitch-demo';
import type { ApiClient } from './types';

export * from './types';
export { SESSION_KEY, SESSION_EVENT } from './mock';

/** NEXT_PUBLIC_USE_MOCKS=true runs on the in-browser mock (UI work only); anything else uses the real backend. */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/**
 * Hybrid mode: keep the mock directory, demo advocate profiles, demo slots, and simulated bookings
 * while routing all auth, session, profile, dashboard, calendar, and document calls to FastAPI.
 */
export const USE_REAL_AUTH_WITH_MOCK_DIRECTORY =
  USE_MOCKS && process.env.NEXT_PUBLIC_USE_REAL_AUTH_WITH_MOCK_DIRECTORY === 'true';

/** True when authentication, sessions, and user data use the FastAPI backend. */
export const USE_REAL_AUTH = !USE_MOCKS || USE_REAL_AUTH_WITH_MOCK_DIRECTORY;

/** True when documents are stored by the FastAPI backend instead of in the browser. */
export const DOCUMENTS_REMOTE = USE_REAL_AUTH;

/** The base URL of the backend. When it is unset (and real auth/backend is active) no request is sent: calls fail with `not_configured`. */
export { API_URL };

/** False when the real backend is selected for auth or full API, but NEXT_PUBLIC_API_BASE_URL is missing or not an absolute URL. */
export const API_MISCONFIGURED = USE_REAL_AUTH && !API_CONFIGURED;

/** Google Identity Services client id. The Google button is hidden when it is not set (or when real auth is off). */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

/** Single entry point for data access: both implementations satisfy ApiClient (see lib/api/types.ts). */
const defaultApi: ApiClient = USE_REAL_AUTH_WITH_MOCK_DIRECTORY
  ? {
      ...httpApi,
      listLawyers: mockApi.listLawyers,
      searchLawyers: mockApi.searchLawyers,
      getLawyer: mockApi.getLawyer,
      getSlots: mockApi.getSlots,
      getSlotDays: mockApi.getSlotDays,
      listCities: mockApi.listCities,
      createBooking: mockApi.createBooking,
    }
  : USE_MOCKS
    ? mockApi
    : httpApi;

/** A demo selection is tab-local. Resolve the API when called so signing in as a demo never changes other tabs. */
export const api: ApiClient = USE_MOCKS
  ? new Proxy(defaultApi, {
      get(target, key) {
        return Reflect.get(pitchRole() ? mockApi : target, key);
      },
    })
  : defaultApi;
