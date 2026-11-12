import hashlib
import logging
import re

import pytest
from sqlalchemy import select, update

from app.api.routes import auth as auth_routes
from app.core.config import Settings
from app.models import PasswordResetToken
from tests.helpers import PASSWORD, make_advocate, sign_in_advocate

NEW_PASSWORD = "Brandnew456"


async def request_link(client, caplog, email):
    caplog.clear()
    with caplog.at_level(logging.WARNING, logger="uvicorn.error"):
        r = await client.post("/auth/password/forgot", json={"email": email})
    assert r.status_code == 200 and r.json() == {"sent": True}
    links = re.findall(r"token=([\w-]+)", caplog.text)
    return links[-1] if links else None


async def test_forgot_always_200_and_only_advocates_get_a_link(client, sm, caplog):
    _, _, email = await make_advocate(sm)
    assert await request_link(client, caplog, email) is not None
    assert await request_link(client, caplog, "nobody@example.com") is None


async def test_token_is_stored_hashed_with_30_minute_expiry(client, sm, caplog):
    _, _, email = await make_advocate(sm)
    token = await request_link(client, caplog, email)
    async with sm() as s:
        row = (await s.execute(select(PasswordResetToken))).scalar_one()
        assert row.token_hash == hashlib.sha256(token.encode()).hexdigest() and token not in row.token_hash
        assert 29 * 60 < (row.expires_at - row.created_at).total_seconds() <= 30 * 60 + 1


async def test_reset_sets_password_revokes_sessions_and_is_single_use(client, new_client, sm, caplog):
    _, _, email = await make_advocate(sm)
    old = await new_client()
    await sign_in_advocate(old, email)
    assert (await old.get("/auth/session")).status_code == 200

    token = await request_link(client, caplog, email)
    r = await client.post("/auth/password/reset", json={"token": token, "newPassword": NEW_PASSWORD})
    assert r.status_code == 200

    assert (await old.get("/auth/session")).status_code == 401  # existing session revoked
    assert (await client.post("/auth/login", json={"email": email, "password": PASSWORD})).status_code == 401
    assert (await client.post("/auth/login", json={"email": email, "password": NEW_PASSWORD})).status_code == 200
    assert (await client.get("/auth/session")).status_code == 200  # sessions issued after the reset work

    again = await client.post("/auth/password/reset", json={"token": token, "newPassword": "Another789"})
    assert again.status_code == 400 and again.json()["error"]["code"] == "invalid_token"


async def test_expired_unknown_and_weak_tokens_are_rejected(client, sm, caplog):
    _, _, email = await make_advocate(sm)
    token = await request_link(client, caplog, email)
    async with sm() as s:
        await s.execute(update(PasswordResetToken).values(expires_at=PasswordResetToken.created_at))
        await s.commit()
    r = await client.post("/auth/password/reset", json={"token": token, "newPassword": NEW_PASSWORD})
    assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_token"
    r = await client.post("/auth/password/reset", json={"token": "x" * 43, "newPassword": NEW_PASSWORD})
    assert r.status_code == 400
    fresh = await request_link(client, caplog, email)
    r = await client.post("/auth/password/reset", json={"token": fresh, "newPassword": "alllettersnodigit"})
    assert r.status_code == 422


async def test_reset_spends_all_outstanding_links(client, sm, caplog):
    _, _, email = await make_advocate(sm)
    first = await request_link(client, caplog, email)
    second = await request_link(client, caplog, email)
    assert (await client.post("/auth/password/reset", json={"token": second, "newPassword": NEW_PASSWORD})).status_code == 200
    assert (await client.post("/auth/password/reset", json={"token": first, "newPassword": "Another789"})).status_code == 400


async def test_forgot_is_rate_limited_per_address_without_revealing_it(client, sm, caplog):
    _, _, email = await make_advocate(sm)
    for _ in range(3):
        assert await request_link(client, caplog, email) is not None
    assert await request_link(client, caplog, email) is None  # still 200, but nothing is issued
    async with sm() as s:
        assert len((await s.execute(select(PasswordResetToken))).scalars().all()) == 3


async def test_forgot_ip_limit(client):
    codes = [(await client.post("/auth/password/forgot", json={"email": f"a{i}@example.com"})).status_code for i in range(12)]
    assert codes[:10] == [200] * 10 and 429 in codes[10:]


async def test_production_without_provider_answers_503(client, sm, monkeypatch):
    _, _, email = await make_advocate(sm)
    monkeypatch.setattr(Settings, "is_production", property(lambda self: True))
    r = await client.post("/auth/password/forgot", json={"email": email})
    assert r.status_code == 503 and r.json()["error"]["code"] == "email_unavailable"
    assert "Sign in with Google" in r.json()["error"]["message"]


async def test_provider_receives_the_link_and_nothing_is_logged(client, sm, monkeypatch, caplog):
    _, _, email = await make_advocate(sm)
    sent = []

    class Fake:
        async def send_password_reset(self, to, link):
            sent.append((to, link))

    monkeypatch.setattr(auth_routes, "get_email_provider", lambda settings: Fake())
    with caplog.at_level(logging.DEBUG):
        assert (await client.post("/auth/password/forgot", json={"email": email})).status_code == 200
    assert len(sent) == 1 and sent[0][0] == email and "/reset-password?token=" in sent[0][1]
    assert "token=" not in caplog.text and email not in caplog.text


async def test_clients_and_google_only_accounts_get_nothing(client, caplog):
    await client.post("/auth/otp/request", json={"phone": "9876543210", "role": "client"})
    assert await request_link(client, caplog, "client@example.com") is None
