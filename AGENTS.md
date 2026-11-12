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
- Backups: nightly encrypted pg_dump to Backblaze B2 via GitHub Actions (30-day retention).
- AI pre-consultation: currently Next.js API routes (/api/chat, /api/stt, /api/tts); will move into FastAPI later.
- Do NOT use Replit's database, storage, auth or deployments in any form.

Ownership:
- The landing page "/" is DONE. Do not modify it except where a task explicitly says so.
- /ask, /api/chat|stt|tts, lib/ai/, lib/privacy/, lib/languages.ts, lib/i18n/ask.ts belong to the AI intake feature. Do not modify unless a task says so.

---

## 4. Tech stack

Frontend: Next.js App Router + TypeScript (strict) + Tailwind CSS, zod, lucide-react, date-fns (display times in Asia/Kolkata / IST). No other UI component libraries or state libraries. Server Components by default.

Backend: Python 3.12, FastAPI, Pydantic v2 + pydantic-settings, SQLAlchemy 2.0 async + asyncpg, Alembic, argon2-cffi, PyJWT, httpx (also used for the Upstash REST API), boto3, cryptography, python-multipart, pytest + pytest-asyncio, email-validator.

Ask before adding any package not listed here. Secrets only in environment variables, never in code or git. Keep .env.example files up to date.

---

## 5. Design system (must match the landing page)

Direction: cinematic, restrained, premium; like a serious law institution, not a startup template. NO glassmorphism (except the existing landing hero card), NO sparkle icons, NO gradient blobs, NO emoji in UI, NO generic "AI product" styling.

Colors:
- bg #0A0E16 · surface #111724 · surface-2 #161E2E
- ink #F3EDE2 (primary text) · muted #A39B8C (secondary text)
- gold #C9A46A (accents, active states, primary buttons, focus rings) · gold hover #D4B47E
- hairline rgba(243,237,226,0.12) · urgent #E07A5F · ok #7FB685
- Headline gold gradient: #FFF6E4 → #F3DDB0 → #D9B477 (vertical, background-clip text)

Typography: headings Playfair Display 500; UI/body Geist Sans; eyebrow labels Geist 12–14px uppercase, letter-spacing 0.35em, gold.

Components: cards on surface with a 1px hairline border, radius 12px. Inputs 48px, hairline border, radius 8px, gold focus ring. Primary button: solid gold with navy text (auth pages) or a gold-outline pill (landing style). Avatars: monogram initials only. NEVER real or AI-generated photos of people. Mobile-first (Android Chrome, slow networks).

Auth pages (/login, /signup): a centered card on navy with the court photo very faint at the top, a Client | Advocate segmented toggle, clients use phone + OTP, advocates use email + password (or OTP), and advocate signup has 2 steps (enrollment details, then practice details).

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
- Audio recordings are stored only with explicit consent and deleted after 30 days by our cleanup job (Neon does not enforce lifecycle rules).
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
- Hard filters (they remove advocates): mode, max fee, name query, and category and language when the user picked them in the /discover UI.
- Soft ranking: with `rank=true` (intake handoff from /ask) category and language only affect the score and reasons. City is never a hard filter, at any time: it only adds score.
- Same state: the state is looked up from the city in a fixed table (`backend/app/core/cities.py`, all state capitals and ~900 cities and district headquarters); an unknown city gets no state points. An explicit `state` request parameter overrides the lookup.
- An advocate's `state` is chosen at signup ("State of practice", one of the states their Bar Council covers; it defaults to the principal state) and is editable in the profile.

When the user arrives with a category, language or city, rank verified advocates by:
- Specialisation matches the category: +40
- Speaks the user's language: +25
- Same city: +20 (or same state: +10)
- Has an open slot in the next 7 days: +10
- 5+ years of experience: +5
Sort by score, then the soonest available slot. Return the reasons as a list (shown as chips). No other factors, ever. With no filters, order newest verified first.

---

## 9. REST contract

To be finalised by the backend work: the backend implements the ApiClient interface in src/lib/api/types.ts, plus the endpoints below. Keep this section updated with the final list.

Auth: POST /auth/otp/request · POST /auth/otp/verify · POST /auth/signup/client · POST /auth/signup/advocate · POST /auth/login · POST /auth/google · POST /auth/logout · GET /auth/session
Directory: GET /lawyers (category, lang, city, mode, maxFee, page; verified only) · GET /lawyers/{slug} · GET /lawyers/{id}/slots?date=
Bookings & leads: POST /bookings · GET /me/bookings (client) · GET /leads?status= · GET /leads/{id} · POST /leads/{id}/accept · POST /leads/{id}/decline · PATCH /leads/{id}/checklist · GET /bookings?weekStart= · POST /bookings/{id}/complete
Advocate profile & calendar: GET/PATCH /me/profile · GET/PUT /me/availability · events endpoints as defined in types.ts
Documents (advocates only; other advocates' documents answer 404): POST /documents/upload-url {leadId?, fileName, mimeType, sizeBytes, category?, note?} → {documentId, uploadUrl, method, headers, expiresIn} · browser PUTs the file to uploadUrl · POST /documents/{id}/complete (checks real size and magic bytes, encrypts, files it as vault/<advocateProfileId>/<documentId>) · GET /documents?leadId= (from the database) · GET /documents/{id}/download (decrypted by the API, Cache-Control: no-store) · PATCH /documents/{id} {name?, category?, note?} · DELETE /documents/{id}. Codes: file_type 415, file_too_large 413, vault_full 409, size_mismatch 422, upload_missing 400, document_not_found 404, lead_not_found 404.
Admin: GET /admin/advocates?status=pending · POST /admin/advocates/{id}/verify · POST /admin/advocates/{id}/reject
Internal: POST /internal/cleanup (header X-Cleanup-Secret; removes incoming/ objects and pending documents older than 1 hour)
Health: GET /health (must not touch the database, Redis or storage)

Sessions: an httpOnly, Secure, SameSite=Lax cookie with domain .nyay.link in production. The frontend calls the API with credentials: "include". Errors: {"error": {"code": "...", "message": "..."}}.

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
- Audio: Opus ~16 kbps mono, one object per recording, consent required, delete_after = 30 days.

---

## 12. Working rules for agents

- Work on a feature branch. Never push to main. Never force-push. Commit in small logical steps.
- Don't modify files owned by other features (section 3) unless the task says so.
- Before finishing: frontend `pnpm build` / `npm run build` and lint pass; backend tests pass.
- Update docs (this file, and the README in /backend) when you change contracts or setup.
- Report what you did, test results and any TODOs at the end of each task.