<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# NyayLink: Project Context for AI Agents

Read this entire file before writing any code. It is the source of truth. Follow it strictly.
If this file and src/lib/api/types.ts disagree about the API, types.ts wins for existing features; update this file to match.

---

## 1. What NyayLink is

NyayLink (https://www.nyay.link) is India's legal access platform. It helps ordinary people, including rural and non-English-speaking citizens, understand their legal problem, get plain-language guidance, and reach the right verified advocate. It also gives advocates a simple digital workspace.

THIS IS A REAL PRODUCT WITH REAL USERS (citizens and practising advocates), not a demo. Treat all data as sensitive legal information.

Problems we solve:
- Citizens: can't find the right lawyer, fear exploitation, opaque fees, legal jargon, don't know whether they need a lawyer, free legal aid, the police or a government office.
- Advocates: paper-based workflows, hard-to-manage enquiries, cannot advertise (Bar Council rules).

Three verticals:
1. Citizen AI intake: describe a problem by voice or text in an Indian language → rights explained simply, document checklist, next steps, the right kind of help.
2. Advocate directory: a neutral, transparent directory of verified advocates with indicative fees and relevance-based matching.
3. Advocate workspace: leads, calendar, document vault.

Guiding principle: technology should improve access to justice without compromising professional ethics, confidentiality, or the role of qualified lawyers.

Business model: advocates pay only for SOFTWARE (practice management tools). Never for leads, ranking, visibility or exposure.

---

## 2. Core user journey

A citizen opens /ask, describes a problem by voice in Hindi → the AI explains their rights simply, lists documents and recommends the type of help → "Find a matching lawyer" → /discover pre-filtered → a factual advocate profile with an indicative fee → requests a consultation slot, explicitly consenting to share their contact details (and, optionally, their case summary) → the advocate sees a structured lead in /dashboard, accepts it (only then is the citizen's identity revealed), and manages the booking and documents.

Not built yet (roadmap): payments, real SMS OTP, video calls, reviews/complaints, SME plans, lawyer SaaS billing, a custom-trained AI model.

---

## 3. Architecture

- Frontend: Next.js (App Router) at the repo root, deployed on Vercel at https://www.nyay.link.
- Backend: FastAPI in /backend, deployed on Render (Starter instance, Singapore) at https://api.nyay.link.
- Database: Neon Postgres (Singapore). Branches: "production" (live) and "dev" (development). Pooled URL for the app, direct URL for migrations.
- File storage: Neon Object Storage (S3-compatible, path-style, per-branch endpoint). Buckets: "documents" (advocate vault) and "audio" (consultation recordings). Must stay provider-agnostic (may move to Cloudflare R2).
- Cache / OTP / rate limits: Upstash Redis (Singapore), REST API.
- Backups: nightly encrypted pg_dump to Backblaze B2 via GitHub Actions (30-day retention), plus a weekly copy of the (already encrypted) documents bucket under the `documents/` prefix.
- AI pre-consultation: FastAPI `/ai/chat` (SSE), `/ai/stt`, `/ai/tts`, backed by `backend/app/services/ai/`. The browser uses `src/lib/api/ai.ts`; the former Next.js AI routes and provider adapters have been removed. Provider keys live only in the backend.
- Do NOT use Replit's database, storage, auth or deployments in any form.

Ownership:
- The landing page "/" is DONE. Do not modify it except where a task explicitly says so.
- /ask, backend /ai routes and services, lib/ai/, lib/languages.ts, lib/i18n/ask.ts belong to the AI intake feature. Do not modify unless a task says so. Stage 3 explicitly includes these files.

---

## 4. Tech stack

Frontend: Next.js App Router + TypeScript (strict) + Tailwind CSS, zod, lucide-react, date-fns (display times in Asia/Kolkata / IST). No other UI component libraries or state libraries. Server Components by default.

Backend: Python 3.13 (pinned on Render by `PYTHON_VERSION`), FastAPI, Pydantic v2 + pydantic-settings, SQLAlchemy 2.0 async + asyncpg, Alembic, argon2-cffi, PyJWT, httpx (also used for the Upstash REST API), boto3, cryptography, python-multipart, pytest + pytest-asyncio, email-validator.

Ask before adding any package not listed here. Secrets only in environment variables, never in code or git. Keep .env.example files up to date.

---

## 5. Design system

Direction: cinematic, restrained, premium; like a serious law institution, not a startup template. NO glassmorphism (except the existing landing hero card), NO sparkle icons, NO gradient blobs, NO emoji in UI, NO generic "AI product" styling.

**Two themes, one accent.** The values live as RGB channels in `src/app/globals.css` and are exposed as Tailwind names in `tailwind.config.ts`. Use the names in components, never raw hex.

Paper theme (the default; every page except the landing hero):
- paper #FAF6EE (page) · sunk #F4EEE2 / sunk-deep #EBE3D2 (fields, bands) · raised #FFFDF8 (cards, dialogs)
- ink #1F1A12 · ink-soft #3B3429 · muted #6A6154 · hairlines are ink at 8 / 14 / 24 % (`line-soft`, `line`, `line-strong`)
- bronze #8F6A2A (fills, borders, icons) · bronze-deep #7A5820 (accent text, AA on paper) · on-accent #FFFDF8 (text on bronze)
- danger #B4452B / danger-deep #A33F27 · success #2F7A55 · warning #9A5B10

Night theme (dark surfaces only: the landing hero, the navbar while it sits over the hero, the hero card):
- night #141210 · night-deep #0E0C0A · cream #F3EDE2 (text) · stone #A39B8C (secondary text)
- gold #C9A46A (accents, active states) · gold-bright #D4B47E (hover) · gold-soft #E9CFA0 (focus ring, `[data-surface='dark']`)
- Headline gold gradient: #FFF6E4 → #F3DDB0 → #D9B477 (vertical, background-clip text)

Gold (night) and bronze (paper) are the same accent adjusted for the background: gold on dark, bronze on light. Do not use gold tokens on paper or bronze on night.

Which pages use which:
- Night: the landing page `/` hero and its navbar, the landing's Article 39A band and "Have a question" panel, the site footer (`SiteFooter`, on every page that uses it) and the overlay on the auth corridor photo. Night bands use `.nl-colonnade` (pillar hairlines) and `.gold-text`. Everything else is paper.
- Redesign motifs (`globals.css`): `.nl-eyebrow` (mono docket label, `on-night` for dark), the seal rule drawn above every `h1.font-display.text-h1/.text-h2`, a fixed paper grain on `body::after`, `.nl-marquee` ticker, `.nl-draw` link underline and `.nl-numeral` outline numerals. Buttons are pills (`rounded-full`). All motion collapses under reduced-motion.
- Paper: the rest of the landing page, the auth pages (/login, /signup, /forgot-password, /reset-password), /ask, /discover, /lawyers/[slug], /book, /account, /dashboard, /admin, /my-cases, /privacy and /terms.
- Status for the owner: the original brief called for dark navy auth pages (#0A0E16 / #111724 in `src/tokens/index.ts`). The code never shipped them, and the owner decided to keep the auth pages light. The unused navy token file (`src/tokens/index.ts`) has been removed.

Typography: headings Playfair Display 500 (`font-display`); UI/body Geist Sans; eyebrow labels 12px uppercase, wide letter-spacing, in the theme's accent.

Components: cards on `raised` with a 1px `line` border, radius `panel` (12px) or `sheet` (20px) for dialogs. Inputs 44px+, border `field`, radius `control` (8px), focus ring in `--focus`. Primary button: solid bronze with `on-accent` text on paper; a gold outline on night. Avatars: monogram initials only. NEVER real or AI-generated photos of people. Mobile-first (Android Chrome, slow networks).

Auth pages (/login, /signup): a centered card on paper with the court photo very faint at the top, a Client | Advocate segmented toggle, clients use phone + OTP, advocates use email + password (or OTP), and advocate signup has 2 steps (enrollment details, then practice details).

---

## 6. Legal, ethics and privacy rules (non-negotiable)

Bar Council of India Rules (Rule 36: no advertising or solicitation by advocates):
- NyayLink is a neutral directory. NO "sponsored", "featured", "top-rated", paid boosting, ads or paid placement.
- Ranking is only by relevance to the user's need (section 8). Always show why an advocate matched.
- Profiles state facts only: name, enrollment, Bar Council, experience, courts, practice areas, languages, consultation modes, indicative fee, education. No promotional claims, win rates or testimonials.
- Fees are always labelled "Indicative", with a note that the final fee is agreed with the advocate.

Verification:
- New advocates start as verification_status = "pending" and are NOT shown publicly until an admin verifies them (enrollment certificate / Bar ID checked against the State Bar Council roll).
- Badge text for verified advocates: "Enrollment verified". Never "Verified by Bar Council" or anything implying Bar Council endorsement.
- Fictional seed advocates exist ONLY in development. Never in production.
- The advocate dashboard says "Your profile is under review. We verify your enrollment details before you appear in the directory." while the status is pending, and "Your profile couldn't be verified: <reason>. Update your details or contact support." when it is rejected.

Privacy (India's DPDP Act 2023 + DPDP Rules 2025):
- Citizens can use /ask without an account (anonymity is a core promise).
- Booking consent is two separate checkboxes on the booking form:
  1. Required, `consentContact` (the old name `consentShared` is still accepted): "Share my name and phone number with this advocate so they can arrange the consultation." Without it POST /bookings returns 422 and nothing is created.
  2. Optional, `consentShareSummary`: "Also share my case summary from NyayLink AI." It is ticked by default only when an intake exists. The intake is stored on the lead only when this is true.
- Every booking creates a lead (the request the advocate accepts or declines). A lead without a shared summary has no category, urgency, language or summary.
- Advocates see only the case summary (if shared) until they accept a lead; the citizen's name and phone are revealed only after acceptance.
- AI intake audio is NEVER stored, including when conversation saving is enabled. The existing audio-bucket cleanup handles legacy records only. Transcripts are saved only with the explicit, default-off “Save this conversation to my case” choice; saved records have `delete_after` 30 days after initial saving. Revoking saving deletes persisted turns immediately.
- Files are encrypted at the application level (per-file AES-256-GCM key wrapped with FILE_ENCRYPTION_KEY). Buckets are private. The browser may only PUT a new file to a short-lived presigned URL under incoming/; encrypted objects are never given out by URL, they are decrypted and streamed by the API.
- Never log request bodies, case text, transcripts, phone numbers or emails.
- Text sent to AI providers that may train on data is passed through PII redaction first.

Required notices:
- Footer on citizen-facing pages: "General information, not legal advice. NyayLink does not endorse any advocate."
- Emergencies → 112. Free legal aid → NALSA helpline 15100 / District Legal Services Authority.

---

## 7. Data contract: AI intake summary (produced by /ask)

Validate with zod (frontend) and Pydantic (backend) as IntakeSchema:

{
  "category": "property" | "family" | "criminal" | "consumer" | "labour" | "cyber" | "business" | "tenancy" | "documents" | "other",
  "urgency": "low" | "medium" | "high" | "emergency",
  "summary_en": string,
  "facts_missing": string[],
  "documents_needed": string[],
  "recommended_help": "lawyer" | "legal_aid" | "police" | "govt_department" | "information_only",
  "lawyer_specialisation": string | null,
  "language": string,          // e.g. "hi-IN"
  "city": string | null
}

Handoff /ask → /discover: /ask saves the intake to sessionStorage key "nyaylink:intake" and navigates to /discover?category=<category>&lang=<language>&city=<city>&rank=true. The `rank=true` flag tells the directory to rank by these values instead of filtering by them (section 8).

Supported languages: en-IN, hi-IN, bn-IN, ta-IN, te-IN, mr-IN, gu-IN, kn-IN, ml-IN, pa-IN, or-IN, ur-IN (ur is RTL). Always show language names in native script.

---

## 8. Matching (directory ranking)

Filters versus ranking:
- Mode, maximum fee and name are always hard filters. In a manual search, practice area, language and city also filter the verified directory before counting and pagination. City matches exactly after normalizing case and whitespace. Order manual results newest first.
- With `rank=true` (intake handoff from /ask), practice area, language and city are preferences that affect the score and reasons. Other cities remain eligible. Label city as a preference in this view.
- Same state: the state is looked up from the city in a fixed table (`backend/app/core/cities.py`, all state capitals and ~900 cities and district headquarters); an unknown city gets no state points. An explicit `state` request parameter overrides the lookup.
- An advocate's `state` is chosen at signup ("State of practice", one of the states their Bar Council covers; it defaults to the principal state) and is editable in the profile.

When `rank=true` and the request supplies a ranking preference, rank verified advocates by:
- Specialisation matches the category: +40
- Speaks the user's language: +25
- Same city: +20 (or same state: +10)
- Has an open slot in the next 7 days: +10
- 5+ years of experience: +5
Sort by score, then the soonest available slot. Return the reasons as a list of structured objects `{code, value?}` (never display text); the frontend renders them as chips through i18n (`lib/i18n/reasons.ts`, English and Hindi). Codes: `handles_category` (value = category id), `speaks_language` (value = language code), `same_city`, `same_state`, `available_soon`, `experienced`. No other factors, ever. With no filters, order newest verified first.

---

## 9. REST contract

Final for everything that exists. The frontend implements it in `src/lib/api/http.ts` (real backend) and `src/lib/api/mock.ts` (`NEXT_PUBLIC_USE_MOCKS=true`); both satisfy the `ApiClient` interface in `src/lib/api/types.ts`, which wins over this file on any conflict. JSON uses camelCase. Errors: `{"error": {"code": "...", "message": "..."}}` (validation failures use code `validation_error`, 422). Timestamps are ISO-8601 with an IST offset. Anything marked "planned (501)" answers `501 not_implemented`.

**Sessions.** An httpOnly, Secure, SameSite=Lax cookie `nl_session` (domain .nyay.link in production). The frontend always calls with `credentials: "include"`. Roles: `client`, `advocate`, `admin` (admin accounts come from Google sign-in with an email in ADMIN_EMAILS). Anything the caller may not see answers 404, not 403, so ids cannot be probed.

**Auth** (10 requests/min per IP; session and logout have a looser limit)
- `POST /auth/otp/request {phone, role}` → `{sent: true}`. Role `advocate` needs an existing advocate account (404 `advocate_not_found`).
- `POST /auth/otp/verify {phone, code, role?, fullName?, preferredLanguage?}` → `{verified: true, session}`. `session` is null when the number has no account yet; the number is then marked verified for `signup/client`. Sets the cookie when there is a session.
- `POST /auth/signup/client {name, phone, language}` → 201 session (needs a verified number, else 403 `phone_unverified`).
- `POST /auth/signup/advocate {name, phone, email, password, barCouncil, enrollmentNumber, enrollmentYear, city, state?, practiceAreas, languages, feeInr, modes, declaration: true}` → 201 session with `verificationStatus: "pending"`. `state` is the state of practice and defaults from the Bar Council.
- `POST /auth/login {email, password}` (advocates) → session. 10 attempts per email per 15 minutes.
- `POST /auth/password/forgot {email}` (advocates) → `{sent: true}` whatever the address (never says whether an account exists; 3 per email per hour, silently nothing sent beyond that). 503 `email_unavailable` in production until an email provider is wired up (`services/email.py`); in development the link `FRONTEND_ORIGIN/reset-password?token=…` is written to the server log. `POST /auth/password/reset {token, password}` → `{reset: true}`; the token works once for 30 minutes (400 `invalid_token`), and a reset signs the account out everywhere (`session_version`) without signing it in.
- `POST /auth/google {idToken, role?}` → session (501 `google_not_configured` until GOOGLE_OAUTH_CLIENT_ID is set). The server checks the ID token's audience (our client id), issuer, expiry and `email_verified=true`. A new email creates a client account (or admin, when the email is in ADMIN_EMAILS); an email that already belongs to an advocate signs in to that advocate account; an email already linked to a different Google account is refused (401 `invalid_google_token`, never re-linked). With `role: "advocate"` an unknown email gets 404 `advocate_signup_required`: advocates must sign up with enrollment details first.
- `POST /auth/logout` → 204. `GET /auth/session` → session, or 401.
- Session = `{role, userId, name, verificationStatus?}`. `verificationStatus` (pending | verified | rejected) is set for advocates only.

**Error codes.** Every error is `{code, message}`. The frontend maps common codes to translated text (`lib/i18n/errors.ts`, English and Hindi) and falls back to the server `message` for any other code. `validation_error` is not mapped because its message names the fields. Add new user-facing codes to that table and to `lib/i18n/hi/errors.ts`.

**Time.** The calendar shows every booking and event by its Asia/Kolkata date and time, whatever the browser's timezone (`lib/calendar/dates.ts`: "wall" dates carry IST in their UTC fields). `npm run test:tz` runs the checks under UTC, America/New_York, Pacific/Auckland and Asia/Kolkata.

**Directory** (public; verified advocates only)
- `GET /lawyers?category|practiceArea&lang|language&city&state&mode&maxFee|maxFeeInr&query&rank&page` → Lawyer[]; total after hard filters in the `X-Total-Count` header; 12 per page. Mode, maximum fee and name always filter. In a manual search, city, category and language filter, with newest first ordering. With `rank=true`, city, category and language only score, and `state` can override the state inferred from city. Ranked items may carry `reasons`.
- `GET /lawyers/{slug}` → Lawyer (404 for unknown and for unverified advocates). The page `/lawyers/[slug]` fetches this on the server and calls `notFound()`, so an unknown slug returns a real HTTP 404; `/book/confirmed/[id]` does the same with the confirmation endpoint (the viewer's cookie is forwarded). If the backend is unreachable the page still renders and the browser retries. `GET /lawyers/{id}/slots?date=YYYY-MM-DD` → `{date, slots: [ISO]}` (id = advocate profile id; at most 30 days ahead).

**Bookings and leads**
- `POST /bookings {lawyerId, slotStart, mode, citizenName, citizenPhone, consentContact: true, consentShareSummary?, intake?}` → 201 `{id, status, slotStart, slotEnd, mode, lawyerName, lawyerSlug, leadId, summaryShared, confirmationToken?}`. Works signed out; when signed in as a client the booking is linked to them. `consentShared` is accepted as the old name of `consentContact`. The AI summary is attached to the lead only with `consentShareSummary`. `confirmationToken` is returned only for a booking made without a client account, only in this response: a random secret (the server stores its SHA-256 and a 7-day expiry). The frontend sends the visitor to `/book/confirmed/<id>?t=<token>`.
- `GET /bookings/{id}/confirmation` (header `X-Confirmation-Token` for signed-out bookings) → `{id, status, slotStart, slotEnd, mode, lawyerName, lawyerSlug}` and nothing else, whoever asks: never the citizen's name, phone, case summary or checklist. A booking made while signed in is visible to that client alone (no token needed, 404 for anyone else). A booking made signed out needs its valid, unexpired token; with none, a wrong one or an expired one the answer is 404, and so is a malformed or unknown id. The token is a header, not a query parameter, so it stays out of access logs. The page's "documents to gather" list comes only from the booking device's sessionStorage.
- `GET /me/bookings` (client) → bookings with `leadId`, advocate name/slug and the client's own intake summary and checklist.
- Advocate: `GET /leads?status=` · `GET /leads/{id}` · `POST /leads/{id}/accept` · `POST /leads/{id}/decline {reason?}` · `PATCH /leads/{id}/checklist {items: [{label, done}]}` → Lead. The citizen's name and phone appear only after accept.
- Advocate calendar: `GET /bookings?weekStart=YYYY-MM-DD` (a Monday) · `POST /bookings/{id}/complete`.

**Advocate profile, availability, events**
- `GET /me/profile` (advocate: AdvocateProfile; client: ClientProfile) · `PATCH /me/profile` (factual fields; changing enrollment details sets the status back to pending).
- `GET /me/availability` · `PUT /me/availability {rules: [{weekday 0=Sunday, startTime, endTime}]}` (replaces the schedule).
- `GET /me/events` · `POST /me/events` · `POST /me/events/bulk` · `PATCH /me/events/{id}` · `DELETE /me/events/{id}` (shapes as CalendarEvent / CalendarEventInput).

**Documents** (advocate and client vaults; admins have none). Quota: advocate 200 MB, client 50 MB. Types PDF, JPG, PNG, DOCX, 10 MB each. Files are encrypted by the API (AES-256-GCM, per-file key) and stored as `vault/<advocateProfileId or userId>/<documentId>`.
- `POST /documents/upload-url {fileName, mimeType, sizeBytes, category?, note?, leadId?}` → 201 `{documentId, uploadUrl, method, headers, expiresIn}`. `leadId` (advocates only) files the document under one of their leads. The browser PUTs the file to `uploadUrl`.
- `POST /documents/{id}/complete` (checks real size and magic bytes, encrypts) → Document. `GET /documents?leadId=` · `GET /documents/{id}/download` (decrypted by the API, `Cache-Control: no-store`) · `PATCH /documents/{id} {name?, category?, note?}` · `DELETE /documents/{id}` → 204.
- Categories: advocate `pleadings orders client_docs agreements research templates other`; client `identity property agreements notices receipts evidence other` (422 for the wrong role's).
- Document = `{id, name, category, note?, size, mimeType, leadId?, sharedWith?, addedAt, updatedAt}`; `sharedWith` (client documents only) lists lead ids.
- A client's documents are private. Sharing, clients only: `POST /documents/{id}/share {leadId}` · `DELETE /documents/{id}/share/{leadId}` → Document. The lead must come from the client's own booking.
- Advocate, read-only: `GET /leads/{leadId}/documents` and `GET /leads/{leadId}/documents/{documentId}/download`. Works only when the lead is theirs, they have accepted it, and the client has shared that document with it (the client's note and category are not shown). Otherwise 404. Unsharing revokes access at once. Advocates can never list, change or delete a client's files.
- Codes: file_type 415, file_too_large 413, vault_full 409, size_mismatch 422, upload_missing 400, document_not_found 404, lead_not_found 404, storage_unavailable 502.

**Admin** (role admin) · `GET /admin/advocates?status=` · `POST /admin/advocates/{id}/verify` · `POST /admin/advocates/{id}/reject {reason}` (reason required) → AdminAdvocate (name, email, phone, city, barCouncil, enrollmentNumber, enrollmentYear, practiceAreas, languages, verificationStatus, rejectionReason?).

**AI intake** (implemented in FastAPI; direct credentialed browser requests through `lib/api/ai.ts`)
- `GET /ai/availability` → `{chat, voice}` and an httpOnly `anonymous_session` session cookie. The cookie is signed with JWT_SECRET, Secure outside local development, SameSite=Lax. Never expose it to JavaScript.
- `POST /ai/chat {language, message, consultationId?, saveConversation?: false}` → SSE events `meta {consultationId}`, `token {text}`, `intake {intake: IntakeSchema|null}`, `done {consultationId, saved, deleteAfter}`. A stream failure produces `error {code, message}`. Only visible reply tokens stream; `<<<INTAKE>>>` and JSON are withheld. Invalid intake gets one extraction retry using the identical system prompt. The browser sends only the newest message; the server supplies the last six history messages, capped by AI_CONTEXT_CHARS (also enforced as UTF-8 bytes for conservative context sizing).
- `POST /ai/stt?language=<BCP47>`: one raw `audio/wav` body, mono PCM16 at 16 kHz, actual duration 0.1–60 s, at most 1,924,096 bytes. The browser records one Opus clip alongside Web Speech, converts it locally to this canonical WAV, then sends it once after Stop. No multipart disk spooling or stored audio. Sarvam STT → Groq Whisper (explicit language) → browser transcript on failure; review/edit is mandatory before chat.
- `POST /ai/tts {language, text}`: one sentence, 1–300 characters → `audio/wav`, or 204 for browser speechSynthesis. Only a Listen click starts playback, one sentence ahead is prefetched.
- `GET /ai/consultations` (client) → up to 50 owned, unexpired saved summaries. `GET /ai/consultations/{id}` → owned turns/intake/saving status. `PATCH /ai/consultations/{id}/consent {saveConversation}` saves or immediately revokes persistence. `DELETE /ai/consultations/{id}` deletes the saved record and in-memory copy. Foreign/expired consultations return 404.
- Unsaved content is bounded process memory only, expires after one idle hour (swept every minute), and is lost on restart. Deploy one worker; multi-worker deployments need session affinity. No conversation text goes into Redis. Saved content uses the existing cleanup job and stays owned by its signed-in user (or the signed anonymous session until associated with a user).
- `POST /bookings` additionally accepts `consultationId`. Only with `consentShareSummary=true` does it read the owned server intake, attach it to the lead, and link any saved consultation. Existing callers may still submit `intake`. Sharing a summary does not save the transcript.
- `GET /admin/ai-status` (real admin role AND current email allow-list, including development) → providers/models, enabled status, cooldown seconds, today's request counts (IST), shared Sarvam-exhausted flag, training-opt-out status. `POST /admin/ai-status/reset-sarvam` clears all Sarvam cooldowns and the exhaustion flag, never the privacy gate.
- Limits apply independently to signed anonymous session and trusted client IP: chat 20/hour, STT 30/hour, TTS 40/hour. Chat input 1–4,000 characters; reply tokens capped. Daily Sarvam reservations per anonymous session: STT 600 seconds, TTS 20 sentences. Beyond the daily cap use fallbacks. No cost/budget tracking.
- Models live in backend configuration: ordered `GROQ_LLM_MODELS`; `SARVAM_STT_MODEL=saaras:v4`; `SARVAM_TTS_MODEL=bulbul:v3`; optional `SARVAM_LLM_MODEL=sarvam-105b`, disabled by default. Sarvam requires both its feature flag and `SARVAM_TRAINING_OPT_OUT_CONFIRMED=true` after the organisation owner disables training. Missing keys skip providers. See the evaluation reports for measured selection evidence.
- Provider cooldowns use Retry-After or 60 s doubling to 15 min in Upstash. Sarvam credit exhaustion sets a shared 24 h cooldown. A consultation keeps its model until failure; never splice different models after output starts. Attempt logs contain provider, model, status and latency only.
- Legacy `/consultations` URLs retain their 501 stub for compatibility; new clients use `/ai/consultations`.

**Internal** · `POST /internal/cleanup` (header `X-Cleanup-Secret`, 403 without it, 503 if `CLEANUP_SECRET` is unset). Idempotent; answers counts only: `{pendingRowsDeleted, orphanObjectsDeleted, consultationsDeleted, consultationAudioDeleted, passwordResetTokensDeleted, confirmationTokensCleared}`. It removes stale `incoming/` uploads and their pending rows (older than 1 hour), orphan `incoming/` objects, consultations past `delete_after` with their audio (a consultation whose audio cannot be deleted is kept and retried), expired password-reset tokens, and the hash of expired booking confirmation tokens. Run daily by `.github/workflows/cleanup.yml`. · `GET /health` (touches no database, Redis or storage; used by Render).

---

## 10. Data layer (frontend)

All data access goes through lib/api (src/lib/api). Pages never fetch directly.
- NEXT_PUBLIC_USE_MOCKS=true → the mock implementation (localStorage, for UI work only).
- NEXT_PUBLIC_USE_MOCKS=false → the HTTP implementation calling NEXT_PUBLIC_API_BASE_URL with credentials: "include".
Both implementations must satisfy the same ApiClient interface.

---

## 11. Storage rules (cost and correctness)

- One file per upload (never store audio as many small chunks).
- List files from the database, never by listing the bucket.
- Cap retries at 3.
- Per-advocate vault quota: 200 MB (storage_used_bytes / storage_quota_bytes).
- Allowed vault file types: PDF, JPG, PNG, DOCX; max 10 MB. Never lossy-compress legal documents; images may be converted to WebP.
- AI audio: record Opus ~16 kbps mono in browser memory, upload one canonical 16 kHz WAV, never create an object. Transcript saving consent never authorises audio storage.

---

## 12. Backend (architecture and operations)

Architecture: Vercel (Next.js, https://www.nyay.link) → Render (FastAPI, https://api.nyay.link, Singapore) → Neon Postgres (pooled URL for the app, direct URL for Alembic) and Neon Object Storage (S3, private buckets `documents` and `audio`), with Upstash Redis (REST, over httpx) for rate limits and OTP codes. Sign-in is phone OTP (clients), email and password (advocates), or Google (clients, and admins from `ADMIN_EMAILS`). Nightly encrypted `pg_dump` backups and a weekly `rclone copy` of the documents bucket (ciphertext) go to Backblaze B2 from GitHub Actions; another workflow runs the daily cleanup.

Where things are: `backend/README.md` has local setup, migrations, the dev seed, tests, deploy to Render, restoring a backup step by step, rotating `FILE_ENCRYPTION_KEY`, and the production launch checklist. `backend/render.yaml` is the Render blueprint, `.github/workflows/cleanup.yml`, `db-backup.yml` and `storage-backup.yml` are the scheduled jobs.

Production safety (the API refuses to start when `ENVIRONMENT=production` and any of these is wrong; the log names the setting, never its value): a required setting is missing, any `FRONTEND_ORIGIN` entry is not https (it may be a comma-separated list; all are allowed by CORS), `COOKIE_DOMAIN` is unset, `GOOGLE_OAUTH_CLIENT_ID` is unset, or `OTP_DEMO_MODE` is on with an empty or the public default (`123456`) `OTP_DEMO_CODE`. `/docs` and `/openapi.json` exist only in development. Access logs are one line per request (method, path without the query, status, duration); uvicorn runs with `--no-access-log`. The dev seed refuses to run unless `ENVIRONMENT=development` is set explicitly.

Environment variables: the lists for Render, Vercel and GitHub Actions are in `backend/README.md` ("Environment variables").

---

## 13. Working rules for agents

- Work on a feature branch. Never push to main. Never force-push. Commit in small logical steps.
- Don't modify files owned by other features (section 3) unless the task says so.
- Before finishing: frontend `pnpm build` / `npm run build` and lint pass; backend tests pass.
- Update docs (this file, and the README in /backend) when you change contracts or setup.
- Report what you did, test results and any TODOs at the end of each task.
