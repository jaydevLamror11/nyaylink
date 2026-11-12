# NyayLink backend

FastAPI service for https://api.nyay.link. See `../AGENTS.md` for the product rules and the REST contract.

## Run locally

```bash
pip install -r requirements.txt
cp .env.example .env        # fill in values; never commit .env
python -m uvicorn app.main:app --reload --port 8000
python -m pytest
```

Settings are read from environment variables only (see `.env.example`). With `ENVIRONMENT=production` the app refuses to start if a required setting is missing or `OTP_DEMO_MODE` is on.

## Layout

`app/core` (config, db, redis, storage, errors, security) · `app/models` · `app/schemas` · `app/api/routes` · `app/services` · `alembic/` · `scripts/` · `tests/`

## Database

`DATABASE_URL` is Neon's pooled (PgBouncer, transaction mode) URL, used by the app. Alembic uses `DATABASE_URL_DIRECT` (non-pooled): `alembic upgrade head`. Check both connections with `python -m scripts.check_db`.

## Storage

Neon Object Storage (S3-compatible, path-style). Neon does not enforce bucket lifecycle rules, so expiry is done by the cleanup job. `python -m scripts.setup_storage` creates the private `documents` and `audio` buckets and applies CORS; it is safe to re-run.

## Routing

In production routes live at the root (`/health`, `/lawyers`, ...). Set `API_ROOT_PATH=/v1` to serve everything under a prefix, for example behind the Replit preview proxy.

## Errors

Every error is `{"error": {"code": "...", "message": "..."}}`. Messages never contain request values.

## Auth

Sessions are a JWT (HS256, `JWT_SECRET`) in an httpOnly, SameSite=Lax cookie `nl_session` (7 days). `Secure` is on everywhere except development over plain http; the domain is `COOKIE_DOMAIN`. Routes: `/auth/otp/request`, `/auth/otp/verify`, `/auth/signup/client`, `/auth/signup/advocate`, `/auth/login` (advocates), `/auth/password/forgot` and `/auth/password/reset` (advocates), `/auth/google` (verifies audience, issuer, expiry and `email_verified`; never re-links an email tied to another Google account; with the advocate tab selected an unknown email is 404 `advocate_signup_required`), `/auth/logout`, `/auth/session`. OTP codes are HMAC-hashed in Upstash (5 min TTL, 5 requests per hour per phone, 5 verify attempts per code). Sign-in routes allow 10 requests per minute per IP, and OTP routes 30 per hour per IP (they reveal whether a number belongs to an advocate). The client IP is the Nth entry from the right of `X-Forwarded-For`, N = `TRUSTED_PROXY_COUNT` (default 1); anything further left is client-supplied and ignored. Admin accounts exist only through Google sign-in: an email in `ADMIN_EMAILS` gets `role='admin'` (an advocate with that email is not promoted), and `require_admin` checks both the role and the allow-list. Password reset links are hashed in the database, single-use and valid for 30 minutes; a reset (and a password change) bumps `users.session_version`, which revokes every earlier session cookie (the `sv` claim). Email is not wired up: in development the link is logged by `uvicorn.error`; in production `/auth/password/forgot` answers 503 `email_unavailable` until an `EmailProvider` is added in `services/email.py`. Real SMS is not wired up: set `OTP_DEMO_MODE=true` for demo codes, otherwise `/auth/otp/request` returns 503 (`services/sms.py`).

## Tests

`python -m pytest`. Unit tests run anywhere. API tests use a fake Redis and need a migrated Postgres in `TEST_DATABASE_URL` (a scratch database, never Neon production); without it they are skipped. They truncate `users CASCADE` when done.
