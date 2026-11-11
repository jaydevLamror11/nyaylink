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

## Routing

In production routes live at the root (`/health`, `/lawyers`, ...). Set `API_ROOT_PATH=/v1` to serve everything under a prefix, for example behind the Replit preview proxy.

## Errors

Every error is `{"error": {"code": "...", "message": "..."}}`. Messages never contain request values.
