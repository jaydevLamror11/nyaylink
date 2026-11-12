"""Verify a Google ID token server-side using Google's tokeninfo endpoint (no extra package needed)."""
import time
from dataclasses import dataclass

import httpx

from app.core.errors import AppError

TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


@dataclass
class GoogleIdentity:
    sub: str
    email: str
    name: str


async def verify_id_token(id_token: str, client_id: str) -> GoogleIdentity:
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.get(TOKENINFO_URL, params={"id_token": id_token})
    except httpx.HTTPError:
        raise AppError(502, "google_unavailable", "Could not reach Google. Please try again.") from None
    invalid = AppError(401, "invalid_google_token", "Google sign-in could not be verified.")
    if r.status_code != 200:
        raise invalid
    try:
        d = r.json()
        expires = int(d.get("exp", 0))
    except (ValueError, TypeError, AttributeError):
        raise invalid from None
    # tokeninfo has already checked the signature. We check who the token is for (our client id), who issued it,
    # that it has not expired, and that Google has verified the email address.
    if (
        d.get("aud") != client_id
        or d.get("iss") not in _ISSUERS
        or str(d.get("email_verified")).lower() != "true"
        or expires <= time.time()
        or not d.get("sub")
        or not d.get("email")
    ):
        raise invalid
    return GoogleIdentity(sub=d["sub"], email=d["email"].lower(), name=d.get("name") or d["email"].split("@")[0])
