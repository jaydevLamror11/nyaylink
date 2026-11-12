# Lint TODO

`npm run lint` reports **0 errors and 62 warnings** in 23 files. The warnings are left as they are on purpose; this list is the backlog. Most come from the stricter React Compiler rules in `eslint-config-next` 16, which `eslint.config.mjs` downgrades to warnings.

Regenerate the numbers with `npx eslint . -f json`. Do not fix these as part of unrelated work.

## By rule

| Rule | Count | What to do |
|---|---:|---|
| `@typescript-eslint/no-unused-vars` | 19 | Unused import, variable or parameter. Delete it (or prefix an intentionally unused argument with `_`). |
| `react-hooks/set-state-in-effect` | 16 | `setState` called synchronously inside an effect. Derive the value during render, or move the state change into an event handler or the async callback. |
| `@typescript-eslint/no-explicit-any` | 10 | `any` type. Replace with a real type or `unknown` plus a narrowing check. |
| `react-hooks/refs` | 5 | A ref is read or written during render. Move the access into an effect or an event handler. |
| `unused eslint-disable directive` | 4 | An `eslint-disable` comment that no longer suppresses anything. Remove the comment. |
| `@next/next/no-location-assign-relative-destination` | 2 | `window.location.assign` with a relative path. Use `router.push`, or prefix the app base path. |
| `react-hooks/immutability` | 2 | A value is mutated after it was used in render. Copy it instead of mutating. |
| `react-hooks/exhaustive-deps` | 2 | Missing or extra hook dependency. Add it, or restructure so the effect does not need it. |
| `react-hooks/preserve-manual-memoization` | 1 | The React Compiler cannot keep this `useMemo`/`useCallback`; its dependencies do not match what the code reads. |
| `@next/next/no-img-element` | 1 | Plain `<img>`. Use `next/image` unless the source is a data URL or blob. |

## By file

### `src/app/admin/ai-status/page.tsx` (2)
- line 45: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 53: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/app/ask/page.tsx` (5)
- line 3: `@typescript-eslint/no-unused-vars`: 'useCallback' is defined but never used.
- line 71: `@typescript-eslint/no-unused-vars`: 'latestIntake' is assigned a value but never used.
- line 85: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 98: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 124: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/admin/AdminReview.tsx` (2)
- line 25: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 32: `@next/next/no-location-assign-relative-destination`: Do not use `window.location.assign()` to navigate to internal Next.js pages. Use `redirect()` in the render phase, or `useRouter().push()...

### `src/components/ask/ChatThread.tsx` (2)
- line 43: `@typescript-eslint/no-unused-vars`: 'currentSentenceIndex' is assigned a value but never used.
- line 60: `react-hooks/immutability`: Error: Cannot access variable before it is declared

### `src/components/ask/TranscriptReview.tsx` (1)
- line 31: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/ask/VoiceInput.tsx` (12)
- line 32: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 48: `react-hooks/immutability`: Error: Cannot access variable before it is declared
- line 50: `react-hooks/exhaustive-deps`: React Hook useEffect has a missing dependency: 'stopAllMedia'. Either include it or remove the dependency array.
- line 52: `react-hooks/preserve-manual-memoization`: Compilation Skipped: Existing memoization could not be preserved
- line 106: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 181: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 206: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 206: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 219: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 234: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 327: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 329: `react-hooks/exhaustive-deps`: React Hook useEffect has missing dependencies: 'isRecording' and 'startRecording'. Either include them or remove the dependency array.

### `src/components/auth/AdvocateSignup.tsx` (2)
- line 60: `react-hooks/refs`: Error: Cannot access refs during render
- line 66: `react-hooks/refs`: Error: Cannot access refs during render

### `src/components/auth/ResetPasswordView.tsx` (1)
- line 27: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/auth/use-auth-form.ts` (1)
- line 25: `react-hooks/refs`: Error: Cannot access refs during render

### `src/components/booking/BookingPanel.tsx` (3)
- line 52: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 210: `react-hooks/refs`: Error: Cannot access refs during render
- line 210: `react-hooks/refs`: Error: Cannot access refs during render

### `src/components/booking/LawyerProfileView.tsx` (1)
- line 32: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/calendar/EventDialog.tsx` (1)
- line 4: `@typescript-eslint/no-unused-vars`: 'X' is defined but never used.

### `src/components/dashboard/DashboardFrame.tsx` (1)
- line 69: `@next/next/no-location-assign-relative-destination`: Do not use `window.location.assign()` to navigate to internal Next.js pages. Use `redirect()` in the render phase, or `useRouter().push()...

### `src/components/dashboard/LeadsPanel.tsx` (2)
- line 29: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders
- line 36: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/dashboard/MyCases.tsx` (1)
- line 33: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/components/vault/PreviewDialog.tsx` (1)
- line 45: `@next/next/no-img-element`: Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to a...

### `src/components/vault/VaultWorkspace.tsx` (2)
- line 10: `@typescript-eslint/no-unused-vars`: 'categoryLabel' is defined but never used.
- line 19: `@typescript-eslint/no-unused-vars`: 'Skeleton' is defined but never used.

### `src/lib/ai/storage.ts` (4)
- line 18: `unused eslint-disable directive`: Unused eslint-disable directive (no problems were reported from 'no-var').
- line 20: `unused eslint-disable directive`: Unused eslint-disable directive (no problems were reported from 'no-var').
- line 22: `unused eslint-disable directive`: Unused eslint-disable directive (no problems were reported from 'no-var').
- line 24: `unused eslint-disable directive`: Unused eslint-disable directive (no problems were reported from 'no-var').

### `src/lib/api/mock.ts` (10)
- line 130: `@typescript-eslint/no-unused-vars`: '_a' is assigned a value but never used.
- line 134: `@typescript-eslint/no-unused-vars`: '_userId' is defined but never used.
- line 268: `@typescript-eslint/no-unused-vars`: 'passwordHash' is assigned a value but never used.
- line 290: `@typescript-eslint/no-unused-vars`: '_p' is assigned a value but never used.
- line 363: `@typescript-eslint/no-unused-vars`: '_a' is defined but never used.
- line 363: `@typescript-eslint/no-unused-vars`: '_c' is defined but never used.
- line 363: `@typescript-eslint/no-unused-vars`: '_n' is defined but never used.
- line 363: `@typescript-eslint/no-unused-vars`: '_p' is defined but never used.
- line 370: `@typescript-eslint/no-unused-vars`: '_a' is defined but never used.
- line 374: `@typescript-eslint/no-unused-vars`: '_a' is assigned a value but never used.

### `src/lib/calendar/use-events.ts` (1)
- line 18: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/lib/i18n/locale.tsx` (1)
- line 68: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `src/lib/vault/use-documents.ts` (1)
- line 18: `react-hooks/set-state-in-effect`: Error: Calling setState synchronously within an effect can trigger cascading renders

### `test/ai-verification.ts` (5)
- line 2: `@typescript-eslint/no-unused-vars`: 'SUPPORTED_LANGUAGES' is defined but never used.
- line 3: `@typescript-eslint/no-unused-vars`: 'redactMessages' is defined but never used.
- line 7: `@typescript-eslint/no-unused-vars`: 'recordProviderUsage' is defined but never used.
- line 93: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
- line 132: `@typescript-eslint/no-explicit-any`: Unexpected any. Specify a different type.
