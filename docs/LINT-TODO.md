# Lint TODO

Current Stage 3 snapshot: **0 errors and 38 warnings**. The remaining warnings include existing React effect patterns and unrelated application code. Regenerate with `npx eslint . --format json`. Do not fix unrelated warnings as part of AI work.

## By rule

| Rule | Count |
| --- | ---: |
| `react-hooks/set-state-in-effect` | 16 |
| `@typescript-eslint/no-unused-vars` | 13 |
| `react-hooks/refs` | 6 |
| `@next/next/no-location-assign-relative-destination` | 2 |
| `@next/next/no-img-element` | 1 |

## By file

### `src/app/admin/ai-status/page.tsx` (1)

- Line 21: `react-hooks/set-state-in-effect`.

### `src/app/ask/page.tsx` (3)

- Line 121: `react-hooks/set-state-in-effect`.
- Line 134: `react-hooks/set-state-in-effect`.
- Line 160: `react-hooks/set-state-in-effect`.

### `src/components/admin/AdminReview.tsx` (2)

- Line 26: `react-hooks/set-state-in-effect`.
- Line 33: `@next/next/no-location-assign-relative-destination`.

### `src/components/ask/TranscriptReview.tsx` (1)

- Line 31: `react-hooks/set-state-in-effect`.

### `src/components/auth/AdvocateSignup.tsx` (2)

- Line 60: `react-hooks/refs`.
- Line 66: `react-hooks/refs`.

### `src/components/auth/ResetPasswordView.tsx` (1)

- Line 27: `react-hooks/set-state-in-effect`.

### `src/components/auth/use-auth-form.ts` (1)

- Line 25: `react-hooks/refs`.

### `src/components/booking/BookingPanel.tsx` (2)

- Line 57: `react-hooks/set-state-in-effect`.
- Line 114: `react-hooks/set-state-in-effect`.

### `src/components/booking/LawyerProfileView.tsx` (1)

- Line 32: `react-hooks/set-state-in-effect`.

### `src/components/calendar/EventDialog.tsx` (1)

- Line 4: `@typescript-eslint/no-unused-vars`.

### `src/components/dashboard/DashboardFrame.tsx` (1)

- Line 69: `@next/next/no-location-assign-relative-destination`.

### `src/components/dashboard/LeadsPanel.tsx` (2)

- Line 29: `react-hooks/set-state-in-effect`.
- Line 36: `react-hooks/set-state-in-effect`.

### `src/components/dashboard/MyCases.tsx` (1)

- Line 37: `react-hooks/set-state-in-effect`.

### `src/components/discover/DirectoryView.tsx` (3)

- Line 52: `react-hooks/refs`.
- Line 52: `react-hooks/refs`.
- Line 52: `react-hooks/refs`.

### `src/components/vault/PreviewDialog.tsx` (1)

- Line 45: `@next/next/no-img-element`.

### `src/components/vault/VaultWorkspace.tsx` (2)

- Line 11: `@typescript-eslint/no-unused-vars`.
- Line 21: `@typescript-eslint/no-unused-vars`.

### `src/lib/api/mock.ts` (10)

- Line 159: `@typescript-eslint/no-unused-vars`.
- Line 163: `@typescript-eslint/no-unused-vars`.
- Line 297: `@typescript-eslint/no-unused-vars`.
- Line 319: `@typescript-eslint/no-unused-vars`.
- Line 396: `@typescript-eslint/no-unused-vars`.
- Line 396: `@typescript-eslint/no-unused-vars`.
- Line 396: `@typescript-eslint/no-unused-vars`.
- Line 396: `@typescript-eslint/no-unused-vars`.
- Line 403: `@typescript-eslint/no-unused-vars`.
- Line 407: `@typescript-eslint/no-unused-vars`.

### `src/lib/calendar/use-events.ts` (1)

- Line 18: `react-hooks/set-state-in-effect`.

### `src/lib/i18n/locale.tsx` (1)

- Line 68: `react-hooks/set-state-in-effect`.

### `src/lib/vault/use-documents.ts` (1)

- Line 18: `react-hooks/set-state-in-effect`.
