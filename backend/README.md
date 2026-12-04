# NyayLink backend

FastAPI service for https://api.nyay.link. See `../AGENTS.md` for the product rules and the full REST contract (section 9).

## Architecture

```
Browser ── Vercel (Next.js, www.nyay.link)
              │  fetch with cookies, CORS limited to FRONTEND_ORIGIN
              ▼
           Render (this FastAPI app, api.nyay.link, Singapore)
              ├── Neon Postgres        pooled URL for the app, direct URL for Alembic
              ├── Neon Object Storage  private buckets "documents" (encrypted files) and "audio"
              ├── Upstash Redis (REST) rate limits, OTP codes, AI cooldowns and counters (no transcripts)
              ├── Google               ID tokens verified through Google's tokeninfo endpoint
              ├── Groq                 streamed chat and Whisper fallback
              └── Sarvam               optional STT/TTS/chat, organisation training opt-out required

GitHub Actions: daily /internal/cleanup (20:30 UTC), nightly encrypted pg_dump to Backblaze B2 (21:30 UTC),
                weekly copy of the documents bucket to B2 (Sunday 22:00 UTC)
```

Sign-in: clients use phone OTP or Google, advocates use email and password, admins use Google with an email listed in `ADMIN_EMAILS`. Sessions are an httpOnly cookie (`nl_session`), `Secure` outside local development, on `COOKIE_DOMAIN`.

Layout: `app/core` (config, db, redis, storage, crypto, errors, security) · `app/models` · `app/schemas` · `app/api/routes` · `app/services` · `alembic/` · `scripts/` · `tests/`

## Local setup

Python 3.13.

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env        # only if missing; fill DEV values; never commit .env
alembic upgrade head        # needs DATABASE_URL_DIRECT
ENVIRONMENT=development python -m scripts.seed_dev      # optional sample advocates, see "Dev seed"
python -m uvicorn app.main:app --reload --port 8000 --no-access-log
```

Use a throwaway local Postgres for tests and normal local smoke checks. Never run tests against Neon; the DEV Neon branch may be used for one final smoke check only, never production. Settings come from environment variables only. For the frontend, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` and `FRONTEND_ORIGIN=http://localhost:3000`. `/docs` exists only when `ENVIRONMENT=development`.

Without real SMS, set `OTP_DEMO_MODE=true` and `OTP_DEMO_CODE` to a code of your choice for local sign-in; the default code is `123456`.

## AI intake (Stage 3)

`app/services/ai/prompt.txt` is the single system prompt used for chat, extraction retry and evaluation. Chat is SSE over credentialed `fetch`; the browser sends one message and the consultation id. See AGENTS.md section 9 for event shapes and the STT/TTS wire contract. `/ask` keeps live Web Speech and records one Opus clip simultaneously, converts it locally to PCM WAV, then uploads one body. WAV validation measures the actual frames, not an untrusted duration form field. Browser sample-rate constraints alone are not a guarantee of 16 kHz.

Unsaved messages live in one worker's bounded memory for one idle hour; a reaper sweeps every minute. They disappear on restart. Saved messages are rows with a fixed initial 30-day `delete_after`; the existing cleanup job deletes them. Revoking consent removes their rows immediately, while the active session may continue in memory. Audio is never stored. Upstash contains only counters and cooldown metadata with hashed session/IP keys. Keep one worker (the default uvicorn command); session affinity is necessary before scaling workers.

Sarvam limits are reserved before provider calls: 600 seconds STT and 20 TTS sentences per anonymous session per IST day, then free fallbacks. HTTP credit errors (including `insufficient_quota_error` / 429 “Quota Exceeded”) pause all Sarvam services for 24 h. An allow-listed admin can see/reset this in `/admin/ai-status`; a reset never bypasses the training opt-out gate. All callers, including signed-in users, also receive separate anonymous-session and trusted-IP hourly limits (20 chat / 30 STT / 40 TTS).

Sarvam API training must be disabled in the organisation before setting `SARVAM_TRAINING_OPT_OUT_CONFIRMED=true`. Defaults keep STT/TTS feature switches on but the privacy gate off. Synthetic evaluation scripts call adapters directly using invented scenarios, independent of this citizen-data gate. Groq's current retention controls are described in [Your Data](https://console.groq.com/docs/your-data); disable optional data sharing and abuse-monitoring retention in the provider account as appropriate. Do not assert that our no-store policy controls provider or Chrome retention. The proposed public wording is in `../docs/privacy-ai-draft.md` for owner review; it is not published automatically.

### Throwaway local database

```bash
brew install postgresql@18
PG_BIN="$(brew --prefix postgresql@18)/bin"
"$PG_BIN/initdb" -D /private/tmp/nyaylink-stage3-pg -A trust
"$PG_BIN/pg_ctl" -D /private/tmp/nyaylink-stage3-pg -l /private/tmp/nyaylink-stage3-pg.log \
  -o '-p 55438 -h 127.0.0.1 -k /private/tmp' start
"$PG_BIN/createdb" -h 127.0.0.1 -p 55438 nyaylink_stage3_test
# From backend/. Explicit process overrides keep backend/.env's Neon URLs unused.
export DATABASE_URL=postgresql://$(whoami)@127.0.0.1:55438/nyaylink_stage3_test
export DATABASE_URL_DIRECT="$DATABASE_URL"
export TEST_DATABASE_URL="$DATABASE_URL"
.venv/bin/alembic upgrade head
.venv/bin/python -m pytest
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers
# Separate terminal, repository root:
npm run dev -- --port 3000
```

The disposable local cluster is not a login service. Stop it with `pg_ctl -D /private/tmp/nyaylink-stage3-pg stop` when finished. Do not copy these trust-auth settings into production.

### Reproducing the evaluations

From the repository root, with backend/.env populated:

```bash
backend/.venv/bin/python scripts/eval_llm.py
# Make a synthetic Hindi/Hinglish WAV, or use an explicitly authorised synthetic sample:
say -v Lekha -r 155 -o /private/tmp/nyaylink-stage3-hinglish.aiff \
  'मेरे मकान मालिक ने rent agreement के बाद भी deposit वापस नहीं किया। मुझे क्या करना चाहिए?'
afconvert -f WAVE -d LEI16@16000 -c 1 /private/tmp/nyaylink-stage3-hinglish.aiff /private/tmp/nyaylink-stage3-hinglish.wav
backend/.venv/bin/python scripts/eval_speech.py --sample /private/tmp/nyaylink-stage3-hinglish.wav
```

Reports: `../docs/llm-eval.md` (36 synthetic candidate runs), `../docs/speech-eval.md` (v3 vs v4 plus Whisper and one TTS sentence). These scripts contact providers and consume their free-tier quotas. Language checks are heuristic and do not certify legal accuracy. No test or evaluation needs a Neon connection.

## Migrations

Alembic, `alembic/versions/`. `DATABASE_URL_DIRECT` (non-pooled) is used for migrations, `DATABASE_URL` (pooled, PgBouncer transaction mode) by the app.

```bash
alembic upgrade head                              # apply
alembic revision --autogenerate -m "what changed" # create; read the file before committing it
python -m scripts.check_db                        # SELECT 1 on both connections
```

On Render the `preDeployCommand` runs `alembic upgrade head && python scripts/setup_storage.py` before every deploy, so a failed migration stops the deploy and the old version keeps serving. `setup_storage` creates the private buckets and applies CORS; it is safe to re-run.

## Dev seed

`ENVIRONMENT=development python -m scripts.seed_dev` inserts fictional verified advocates with availability so the directory has content. It refuses to run unless `ENVIRONMENT` is exactly `development`: fictional advocates must never reach production. Safe to re-run.

## Tests

```bash
export TEST_DATABASE_URL=postgresql+asyncpg://user@127.0.0.1:5544/nyaytest   # a scratch database, migrated with alembic
python -m pytest
```

Unit tests run anywhere. API tests use a fake Redis, fake object storage and a migrated Postgres in `TEST_DATABASE_URL`; without it they are skipped. They disable `.env` loading and truncate `users, consultations CASCADE`, so never point it at real data (Neon included). Frontend: `npx tsc --noEmit`, `npm run lint`, `npm run test:ai`, `npm run test:tz`, `npm run test:cache`, `npm run build`, `bash scripts/check-no-internal-urls.sh`.

## Deploy

**Backend (Render).** Create a Blueprint from `backend/render.yaml` (web service, Singapore, Starter, root directory `backend`, health check `/health`). Credentials use `sync: false`: enter them in the Render dashboard. Non-secret model/feature defaults are in the blueprint. Keep the Sarvam training opt-out gate false until an owner verifies the organisation setting. Add the custom domain `api.nyay.link`. `/health` touches no database, Redis or storage, so a database outage does not restart the service.

**Frontend (Vercel).** Set the Vercel variables below and deploy the `main` branch.

**Startup checks.** With `ENVIRONMENT=production` the app refuses to start, logging which setting is wrong (never its value), when: a required setting is missing; `FRONTEND_ORIGIN` has any entry that is not an https origin (it may be a comma-separated list; see below); `COOKIE_DOMAIN` is unset; `GOOGLE_OAUTH_CLIENT_ID` is unset; `INTERNAL_API_SECRET` is unset; or `OTP_DEMO_MODE` is on and `OTP_DEMO_CODE` is empty or `123456`.

**Several frontend origins.** `FRONTEND_ORIGIN` is one origin or a comma-separated list, for example `https://www.nyay.link,https://nyay.link,https://preview.nyay.link`. Every entry is allowed by CORS (with credentials); the first is the one used in links the API sends. In production each entry must be `https://host[:port]` with no path. The session cookie is shared across subdomains through `COOKIE_DOMAIN` (`.nyay.link`); an origin outside that domain can call the API with CORS but will not receive the cookie.

**Access logs.** The API does not use uvicorn's access log, which records the full request target including the query string (for example `/lawyers?query=...`). `render.yaml` starts uvicorn with `--no-access-log` (and the app silences uvicorn's access logger even if the flag is forgotten). Instead `app/core/accesslog.py` logs one line per request: `GET /lawyers/some-slug 200 12ms`: method, path without the query, status, duration. No headers, bodies or client IPs. When you run uvicorn yourself, add `--no-access-log`.

**Real client IPs.** Rate limits use the Nth entry from the right of `X-Forwarded-For`, N = `TRUSTED_PROXY_COUNT`. Render adds one hop, so the value is `1`. If you put Cloudflare or another proxy in front of Render, check the value (see the launch checklist).

**Requests from the Next.js server.** On Vercel every server-side fetch leaves from a shared address, so the per-IP limit would count all visitors together. The frontend therefore sends `X-Internal-Secret` (the value of `INTERNAL_API_SECRET`) on its server-side fetches. The API compares it in constant time; only when it matches does it trust `X-Client-IP` (the visitor's address, taken from Vercel's `x-real-ip`) and rate-limit that visitor alone. Without a valid secret the header is ignored and the `X-Forwarded-For` rule above applies. A valid secret with no `X-Client-IP` (the server fetching cached public data for nobody in particular) uses a separate bucket of 10x the normal allowance (600 a minute on public routes), counted in the API's memory, not Redis. The secret is never logged.

### Environment variables

Render (backend). Secrets are marked (s).

| Variable | Value |
|---|---|
| `ENVIRONMENT` | `production` |
| `FRONTEND_ORIGIN` | `https://www.nyay.link` |
| `COOKIE_DOMAIN` | `.nyay.link` |
| `API_ROOT_PATH` | empty |
| `TRUSTED_PROXY_COUNT` | `1` |
| `DATABASE_URL` (s) | Neon pooled URL, production branch |
| `DATABASE_URL_DIRECT` (s) | Neon direct URL, production branch |
| `JWT_SECRET` (s) | long random string |
| `FILE_ENCRYPTION_KEY` (s) | random 32+ bytes, e.g. `openssl rand -base64 32` |
| `CLEANUP_SECRET` (s) | long random string, same as the GitHub secret |
| `INTERNAL_API_SECRET` (s) | `openssl rand -hex 32`; the same value as on Vercel |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (s) | Upstash database |
| `STORAGE_ENDPOINT_URL`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY_ID` (s), `STORAGE_SECRET_ACCESS_KEY` (s) | Neon Object Storage, production branch |
| `STORAGE_BUCKET_DOCUMENTS`, `STORAGE_BUCKET_AUDIO` | `documents`, `audio` |
| `GOOGLE_OAUTH_CLIENT_ID` | Google OAuth web client id (required in production) |
| `ADMIN_EMAILS` | comma-separated admin emails (Google accounts) |
| `OTP_DEMO_MODE` | `false`, or `true` with a secret `OTP_DEMO_CODE` until real SMS exists |
| `OTP_DEMO_CODE` (s) | only when demo mode is on; not `123456` |
| `PYTHON_VERSION` | `3.13.5` (already in `render.yaml`) |
| `GROQ_API_KEY` (s) | chat and Whisper; missing key skips Groq |
| `GROQ_LLM_MODELS` | `openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b`, in fallback order |
| `GROQ_STT_MODEL` | `whisper-large-v3` |
| `SARVAM_API_KEY` (s) | STT/TTS and optional chat; missing key skips Sarvam |
| `SARVAM_STT_ENABLED`, `SARVAM_TTS_ENABLED`, `SARVAM_LLM_ENABLED` | `true`, `true`, `false` respectively |
| `SARVAM_TRAINING_OPT_OUT_CONFIRMED` | `false` until Organisation > General > Model training is off; separately review Workspace > Data retention for Sarvam API; all citizen Sarvam calls are gated on this |
| `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_LLM_MODEL` | `saaras:v4`, `bulbul:v3`, `sarvam-105b` (or `sarvam-105b-conversations`) |
| `AI_REPLY_TOKENS`, `AI_CONTEXT_CHARS` | `2048`, `16000`; bounded output and conservative UTF-8 byte context budget |

Vercel (frontend). `NEXT_PUBLIC_*` values reach the browser only where the code reads them literally (`process.env.NEXT_PUBLIC_API_BASE_URL`); never read them as `process.env[name]` or by destructuring `process.env`.

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://api.nyay.link`. Set it for both Production and Preview. It is inlined into the browser bundle at build time, so changing it needs a new build (redeploy without the build cache), and a production build without it fails on purpose |
| `NEXT_PUBLIC_USE_MOCKS` | `false` (anything other than `true` uses the real API) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | same Google client id as `GOOGLE_OAUTH_CLIENT_ID` |
| `INTERNAL_API_SECRET` (s) | the same value as on Render. Server-side only: never give it a `NEXT_PUBLIC_` prefix. Without it the site still works, but all visitors share one rate-limit bucket |

GitHub Actions secrets (repository settings).

| Secret | Used by | Value |
|---|---|---|
| `CLEANUP_SECRET` | cleanup | same as on Render |
| `DATABASE_URL_DIRECT_PROD` | db-backup | Neon direct URL of the production branch |
| `BACKUP_PASSPHRASE` | db-backup | long random passphrase; store a copy in a password manager |
| `B2_ENDPOINT` | db-backup, storage-backup | e.g. `s3.us-west-004.backblazeb2.com` |
| `B2_KEY_ID`, `B2_APP_KEY` | db-backup, storage-backup | Backblaze application key limited to the backup bucket |
| `B2_BUCKET` | db-backup, storage-backup | backup bucket name |
| `NEON_STORAGE_ENDPOINT_PROD` | storage-backup | Neon Object Storage endpoint of the production branch (with or without `https://`) |
| `NEON_STORAGE_KEY_ID_PROD`, `NEON_STORAGE_SECRET_PROD` | storage-backup | access key for the production branch's `documents` bucket (read-only is enough) |
| `NEON_STORAGE_REGION_PROD` | storage-backup | optional; set only if Neon rejects the default region name `auto` |

## Backups and restoring one

`db-backup.yml` writes `nyaylink-YYYY-MM-DD.sql.gz.gpg` to B2 every night: a plain-SQL `pg_dump --no-owner`, gzipped, encrypted with GPG (AES-256, symmetric, `BACKUP_PASSPHRASE`). Set a B2 lifecycle rule to keep 30 days. **The dump holds the database only.** The uploaded documents are backed up separately (next section).

To restore, always into a new empty database first, never over production:

1. In Neon, create a new branch or project database for the restore and copy its direct connection string (`RESTORE_URL`, `postgresql://...?sslmode=require`).
2. Download the dump (AWS CLI with the B2 key; `B2_ENDPOINT` is the host only):
   ```bash
   export AWS_ACCESS_KEY_ID=<B2_KEY_ID> AWS_SECRET_ACCESS_KEY=<B2_APP_KEY> AWS_DEFAULT_REGION=<region in the endpoint name>
   aws s3 ls s3://<B2_BUCKET>/ --endpoint-url https://<B2_ENDPOINT>
   aws s3 cp s3://<B2_BUCKET>/nyaylink-2026-01-31.sql.gz.gpg . --endpoint-url https://<B2_ENDPOINT>
   ```
3. Decrypt (type the passphrase when asked, so it stays out of shell history):
   ```bash
   gpg --decrypt nyaylink-2026-01-31.sql.gz.gpg | gunzip > restore.sql
   ```
4. Load it with a `psql` of the same major version as Neon (18) or newer:
   ```bash
   psql "$RESTORE_URL" -v ON_ERROR_STOP=1 -f restore.sql
   ```
5. Check it: `psql "$RESTORE_URL" -c "select count(*) from users"` and `... -c "select version_num from alembic_version"` (should be the head revision). Then `DATABASE_URL_DIRECT=<RESTORE_URL as postgresql+asyncpg://...?ssl=require> python -m scripts.check_db`.
6. To go live on the restored database, set `DATABASE_URL` and `DATABASE_URL_DIRECT` on Render to the restored database and redeploy; check `/health` and sign in. Keep the old database until you are sure.
7. Delete `restore.sql` (it is plaintext personal data).

Do a test restore into a scratch Neon branch before launch and every quarter.

## Documents backup

`storage-backup.yml` runs every Sunday at 22:00 UTC (and from the Actions tab) and copies the production `documents` bucket (Neon Object Storage) to the B2 bucket under the `documents/` prefix with `rclone copy`. The files are already encrypted by the API, so the backup holds ciphertext only; it is useless without both `FILE_ENCRYPTION_KEY` and the wrapped keys in the database. Object names are `vault/<owner id>/<document id>` (no file names). The job logs counts and bytes only, and fails if the backup holds fewer objects than the source.

- **It never deletes.** The job uses `rclone copy`, never `sync`, so a mistake cannot remove backups. Documents deleted by users therefore stay in the backup as unreadable ciphertext (their keys disappear from the database, and old database backups expire). Do not turn the job into `sync`.
- **B2 lifecycle.** Keep a 30-day rule for the database dumps (`nyaylink-*` files) only. Do not set an age-based expiry on the `documents/` prefix: files are copied once and not re-uploaded, so an age rule would delete the backup of every document older than the limit.
- **Secrets.** `NEON_STORAGE_ENDPOINT_PROD`, `NEON_STORAGE_KEY_ID_PROD`, `NEON_STORAGE_SECRET_PROD` (plus the existing `B2_*`). Use a read-only key for the Neon side, and a B2 application key limited to the backup bucket. The remotes are configured through environment variables, so no config file is written. The workflow installs rclone from Ubuntu's package archive.
- **Restoring files.** Restore the database first (above), then copy the objects back into an empty `documents` bucket of the restored Neon branch:
  ```bash
  rclone copy b2:<B2_BUCKET>/documents neon:documents --transfers 4     # remotes configured like the workflow, or with rclone config
  ```
  The object keys must be unchanged: `documents.object_key` in the database points at them, and each file is bound to its document id and decrypts only with its own wrapped key and the same `FILE_ENCRYPTION_KEY` (or the rotated one, if you rotated after the backup: restore the matching database dump).
- Include it in the pre-launch test restore: restore one document and open it.

## Rotating FILE_ENCRYPTION_KEY

Each file has its own random key; that key is stored wrapped with a master key derived from `FILE_ENCRYPTION_KEY`. Rotation re-wraps those small keys in the database; the encrypted objects in the bucket are untouched. `scripts/rotate_file_key.py` does it in one transaction and prints counts only.

1. Back up the database first (run the backup workflow and wait for it to go green).
2. Generate the new key: `openssl rand -base64 32`. Keep the old one until the end.
3. Dry run (changes nothing; confirms every key unwraps with the old key):
   ```bash
   cd backend
   export DATABASE_URL_DIRECT=<production direct URL>
   OLD_FILE_ENCRYPTION_KEY=<old> NEW_FILE_ENCRYPTION_KEY=<new> python -m scripts.rotate_file_key
   ```
4. Suspend the Render service so nothing uploads or downloads files during the swap, then apply:
   ```bash
   OLD_FILE_ENCRYPTION_KEY=<old> NEW_FILE_ENCRYPTION_KEY=<new> python -m scripts.rotate_file_key --apply
   ```
5. Set `FILE_ENCRYPTION_KEY` on Render to the new value and resume or redeploy. From step 4 until now the API would still hold the old key and could not open files, which is why it is suspended.
6. Open one document as its owner and as an advocate with access to confirm. Then destroy the old key.

The script exits 1 and changes nothing if any key fails to unwrap.

## Operations

`POST /internal/cleanup` (header `X-Cleanup-Secret`) is called daily by `.github/workflows/cleanup.yml` (also runnable by hand from the Actions tab). It deletes stale incoming uploads, consultations past their retention with their audio, expired password-reset tokens and expired booking confirmation tokens. It is idempotent and returns counts only.

## Errors, auth and routing notes

Every error is `{"error": {"code": "...", "message": "..."}}`; messages never contain request values. Auth routes: `/auth/otp/request|verify`, `/auth/signup/client|advocate`, `/auth/login` (advocates), `/auth/password/forgot|reset`, `/auth/google`, `/auth/logout`, `/auth/session`. OTP codes are HMAC-hashed in Upstash (5 min TTL, 5 requests per hour per phone, 5 verify attempts per code). Auth routes allow 10 requests per minute per IP and OTP routes 30 per hour per IP; public directory and booking routes have their own per-IP limits. `/auth/google` verifies audience, issuer, expiry and `email_verified`, and never re-links an email tied to another Google account. Admin accounts exist only through Google sign-in with an email in `ADMIN_EMAILS`. Password reset links are hashed, single-use, valid 30 minutes; a reset bumps `users.session_version`, which revokes older sessions. Email is not wired up (`services/email.py`): in development the reset link is logged, in production `/auth/password/forgot` answers 503 until a provider is added. Real SMS is not wired up (`services/sms.py`): use `OTP_DEMO_MODE`.

Routes live at the root in production. `API_ROOT_PATH=/v1` serves everything under a prefix, for example behind the Replit preview proxy.

The public `/lawyers` list contains only verified advocates. Manual searches filter by exact city after case and whitespace normalization, alongside category, language, consultation mode, name, and maximum fee. They sort newest first. With `rank=true`, city, category, and language become ranking preferences while mode, name, and fee still filter. `X-Total-Count` is calculated after filtering, before pagination.

Anonymous bookings get a confirmation token (random, only its hash stored, valid 7 days) returned once from `POST /bookings`. `GET /bookings/{id}/confirmation` needs it in the `X-Confirmation-Token` header (a header, so it stays out of access logs) unless the caller is the signed-in client who made the booking; otherwise 404.

## Production launch checklist

- [ ] `ENVIRONMENT=production` and every Render variable above is set; the service starts (the startup checks pass) and `/health` is green.
- [ ] Demo OTP is off, or on with a secret `OTP_DEMO_CODE` that only invited testers know. Real SMS is still to do.
- [ ] Google sign-in tested with a real Google account on https://www.nyay.link (client sign-in, admin sign-in, advocate tab with an unknown email). The OAuth client lists `https://www.nyay.link` as an authorised JavaScript origin.
- [ ] `ADMIN_EMAILS` contains the real admin Google account; sign in and verify a test advocate from `/admin`.
- [ ] `TRUSTED_PROXY_COUNT` verified: send a request with a forged `X-Forwarded-For` and confirm rate limiting still keys on your real IP. It must be `1` behind Render alone; add one per extra proxy (for example Cloudflare).
- [ ] Backups verified by a test restore into a scratch Neon branch (steps above), and a B2 lifecycle rule keeps 30 days.
- [ ] The documents backup workflow ran from "Run workflow" and is green (B2 has a `documents/` prefix with objects), and one restored document opened.
- [ ] The cleanup workflow ran from "Run workflow" and is green; `CLEANUP_SECRET` matches Render.
- [ ] The production database holds no seed data (the seed refuses outside development, but check `select count(*) from users`).
- [ ] 2FA is on for every provider account: GitHub, Render, Vercel, Neon, Upstash, Backblaze, Google Cloud, the domain registrar.
- [ ] Vercel variables set (`NEXT_PUBLIC_USE_MOCKS=false`); a booking made on the live site reaches an advocate.

Known gaps: email (password reset) and SMS (OTP) providers are not wired up; the Python 3.13.5 pin has not been run on Render yet; the storage-backup workflow has not run against the real buckets yet.
