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
