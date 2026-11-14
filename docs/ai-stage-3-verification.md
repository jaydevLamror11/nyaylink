# AI Stage 3 verification

14 November 2026. Work is on `ai-stage-3`; no production deployment or Neon mutation was performed.

## Automated checks

- Backend: **301 passed**, run from `backend/` with Python 3.13.14 and PostgreSQL 18.6 on `127.0.0.1:55438`. `DATABASE_URL`, `DATABASE_URL_DIRECT` and `TEST_DATABASE_URL` were all explicitly overridden to the throwaway `nyaylink_stage3_test` database. No Neon database was used. Tests disable `.env` loading and use fake AI providers, Redis and object storage.
- New AI coverage includes fallback, Retry-After, exponential cooldown, stickiness, shared 24-hour Sarvam exhaustion/reset, daily voice caps, intake delimiter boundaries and one extraction retry, reply word limits, consent/no-store/revocation, anonymous ownership, saved account association, retention, booking summary consent, all three hourly limits, PII minimisation, and absence of case text in logs/Redis.
- Frontend: `npx tsc --noEmit`, `npm run test:ai`, `npm run test:tz`, `npm run test:cache`, production `npm run build`, and `scripts/check-no-internal-urls.sh` passed.
- Lint: **0 errors, 38 warnings**. The current warning inventory is in `LINT-TODO.md`. The backend suite has existing legacy-stub OpenAPI duplicate-operation warnings and a Starlette/httpx deprecation warning; no new package was added to suppress them.
- Frontend SSE tests exercise all byte split positions, Indic UTF-8, CRLF framing, truncated streams, malformed JSON, cancellation and intake validation.
- Both local secret files remain ignored/untracked with owner-only permissions. A value-based scan against configured secret values found no matches in tracked files or evaluation documents. No secret values were printed.

## Real provider and local browser checks

The local frontend ran with `npm run dev` on port 3000; uvicorn ran on port 8000, using local Postgres rather than Neon. A synthetic Hindi tenancy question produced a streamed Hindi reply and a validated intake card. “Find a matching advocate” opened `/discover?category=tenancy&lang=hi-IN&rank=true`. The disposable database has no seeded advocates, so the directory correctly displayed its empty state.

`llm-eval.md` records 12 synthetic legal questions across Hindi, English, Tamil and Hinglish for each of three Groq models. GPT-OSS 120B and Qwen each produced 12/12 valid raw intakes; GPT-OSS 20B produced 1/12 (11 completed, one completion-length failure). Mean candidate latencies were 1.79s, 1.26s and 1.30s respectively. Default order is now 120B → Qwen → 20B. The report includes language/legal wording defects and does not treat JSON validity as legal correctness.

`speech-eval.md` records a synthetic 7-second Hindi/Hinglish sample: Sarvam v3 and v4 returned the same words (1.62s versus 0.54s). Both normalised English words into Devanagari, inflating the literal WER to 17.6%; Groq Whisper preserved the reference spelling (0% literal WER, 0.56s). One Hindi Bulbul v3 sentence succeeded; a second current-contract check also confirmed `text` plus `language_code`. No citizen data was used for these direct adapter evaluations. Temporary synthetic audio artifacts are outside the repository.

## Owner review / rollout

- Sarvam citizen traffic remains paused by `SARVAM_TRAINING_OPT_OUT_CONFIRMED=false` until the organisation owner verifies **Settings → Organisation → General → Model training** is off. Workspace data retention is a separate setting. The key alone is not proof of an opt-out. Groq STT and browser synthesis continue to work as fallbacks.
- Review `privacy-ai-draft.md`; the live Privacy Policy was not changed.
- Apply migration `0009` and deploy the FastAPI endpoints before deploying this frontend. The PR does not deploy either service.
- Keep one backend worker for unsaved process-memory sessions, or add session affinity before scaling. Unsaved conversations intentionally disappear on worker restart.
- Qualified legal and native-language review is still needed for generated answer quality. The 180-word visible cap and two-question intake cap apply in production; the evaluation keeps raw model answers for inspection.

Final localhost voice endpoint smoke: `/ai/stt` returned 200 with the synthetic recording via Groq fallback, and `/ai/tts` returned 204 while the Sarvam citizen-data gate remained off. Transcript values were not printed.
