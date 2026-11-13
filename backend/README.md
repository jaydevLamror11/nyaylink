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
              ├── Upstash Redis (REST) rate limits and OTP codes, called over httpx
              └── Google               ID tokens verified through Google's tokeninfo endpoint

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
cp .env.example .env        # fill in values; never commit .env
alembic upgrade head        # needs DATABASE_URL_DIRECT
ENVIRONMENT=development python -m scripts.seed_dev      # optional sample advocates, see "Dev seed"
python -m uvicorn app.main:app --reload --port 8000 --no-access-log
```

Use a Neon `dev` branch (or a local Postgres) for development, never the production branch. Settings come from environment variables only. For the frontend, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` and `FRONTEND_ORIGIN=http://localhost:3000`. `/docs` exists only when `ENVIRONMENT=development`.

Without real SMS, set `OTP_DEMO_MODE=true` and `OTP_DEMO_CODE` to a code of your choice for local sign-in; the default code is `123456`.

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

Unit tests run anywhere. API tests use a fake Redis, fake object storage and a migrated Postgres in `TEST_DATABASE_URL`; without it they are skipped. They truncate `users CASCADE`, so never point it at real data (Neon included). Frontend: `npx tsc --noEmit`, `npx eslint .`, `npm run test:tz`, `npm run build`.

## Deploy

**Backend (Render).** Create a Blueprint from `backend/render.yaml` (web service, Singapore, Starter, root directory `backend`, health check `/health`). Every variable except `PYTHON_VERSION` is `sync: false`: enter it in the Render dashboard. Add the custom domain `api.nyay.link`. `/health` touches no database, Redis or storage, so a database outage does not restart the service.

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

Vercel (frontend). `NEXT_PUBLIC_*` values reach the browser only where the code reads them literally (`process.env.NEXT_PUBLIC_API_BASE_URL`); never read them as `process.env[name]` or by destructuring `process.env`.

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://api.nyay.link`. Set it for both Production and Preview. It is inlined into the browser bundle at build time, so changing it needs a new build (redeploy without the build cache), and a production build without it fails on purpose |
| `NEXT_PUBLIC_USE_MOCKS` | `false` (anything other than `true` uses the real API) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | same Google client id as `GOOGLE_OAUTH_CLIENT_ID` |
| `INTERNAL_API_SECRET` (s) | the same value as on Render. Server-side only: never give it a `NEXT_PUBLIC_` prefix. Without it the site still works, but all visitors share one rate-limit bucket |
| `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | AI providers (any left empty is skipped) |
| `SARVAM_API_KEY`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | speech providers |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | optional, for the AI routes' cooldowns |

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
