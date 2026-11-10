# Changelog

## Unreleased — Auth (frontend mock)

- Added `/login` and `/signup` for clients and advocates (`?role=client|advocate`, optional `?next=`; role toggle updates the URL without reload).
- `/dashboard/login` redirects to `/login?role=advocate`. Signed-in visitors to `/login` / `/signup` go to `/ask` (client) or `/dashboard` (advocate).
- `/dashboard/*` is guarded client-side for advocate sessions; unknown subpaths render a guarded not-found.
- Client: mobile OTP login and signup (name, mobile, native-script language, terms). Advocate: email/password or mobile OTP login; two-step signup (enrollment, then practice and account).
- Shared `AuthShell`, controls, accessible 6-box OTP (paste, autofill, backspace, arrows, 30s resend countdown).
- zod validation in `src/lib/validation/auth.ts` on blur and submit; strings in `src/lib/i18n/auth.ts`.
- `src/lib/api`: `ApiClient` interface + mock (OTP `123456`, 600–900ms latency, session in `localStorage["nyaylink:mock:session"]`, SHA-256 password hashes via Web Crypto, explicit field mapping so plaintext/confirm passwords are never stored).
- `/discover` now reads `api.listLawyers` with filters; new advocates appear labelled "Demo sign-up · enrollment auto-approved, not verified"; seed profiles labelled as samples. Booking is a clearly-labelled demo that sends nothing.
- `/dashboard` overview: listing preview, one-time submission banner, sign out, links to directory and home.
- Landing navbar: "Get Started" now links to `/signup` (no "Log in" link existed on the landing navbar).
- Retained the existing Next.js app and AI provider routing. Unconfigured AI/voice providers now return explicit unavailable messages, not misleading overload responses.
- Verification: production build passed; lint passed with one pre-existing custom-font warning. Desktop login and 375px advocate signup rendered successfully. Signed-in dashboard and interactive auth flows were not browser-tested.
