import pytest
from fastapi import Depends
from httpx import ASGITransport, AsyncClient

from app.api.deps import require_admin, require_advocate, require_client
from app.core.config import get_settings

PHONE = "9876543210"

ADVOCATE = {
    "name": "Asha Verma", "phone": "9123456780", "email": "Asha@Example.com", "password": "Secret123",
    "barCouncil": "DL", "enrollmentNumber": "D/123/2015", "enrollmentYear": 2015, "city": "New Delhi",
    "practiceAreas": ["property", "family"], "languages": ["hi-IN", "en-IN"], "feeInr": 1500,
    "modes": ["video", "phone"], "declaration": True,
}


async def otp_login(c, phone=PHONE, role="client", **extra):
    assert (await c.post("/auth/otp/request", json={"phone": phone, "role": role})).status_code == 200
    return await c.post("/auth/otp/verify", json={"phone": phone, "code": "123456", "role": role, **extra})


# ---- OTP -------------------------------------------------------------------

async def test_otp_demo_flow_creates_client_and_session(client, fake_redis):
    r = await client.post("/auth/otp/request", json={"phone": PHONE, "role": "client"})
    assert r.status_code == 200 and r.json() == {"sent": True}
    stored = fake_redis.store[f"otp:code:{PHONE}"]
    assert "123456" not in stored and len(stored) == 64  # hashed, never plain
    assert fake_redis.ttl[f"otp:code:{PHONE}"] == 300

    r = await client.post("/auth/otp/verify", json={
        "phone": PHONE, "code": "123456", "role": "client", "fullName": "Ravi Kumar", "preferredLanguage": "hi-IN"})
    assert r.status_code == 200
    body = r.json()
    assert body["verified"] is True and body["session"]["role"] == "client"
    assert body["session"]["name"] == "Ravi Kumar"

    s = await client.get("/auth/session")
    assert s.status_code == 200 and s.json()["userId"] == body["session"]["userId"]
    assert f"otp:code:{PHONE}" not in fake_redis.store  # code is single-use


async def test_returning_client_logs_in_without_name(client):
    await otp_login(client, fullName="Ravi Kumar")
    await client.post("/auth/logout")
    r = await otp_login(client)
    assert r.json()["session"]["name"] == "Ravi Kumar"


async def test_verify_without_account_then_signup_client(client):
    r = await otp_login(client)
    assert r.json() == {"verified": True, "session": None}
    r = await client.post("/auth/signup/client", json={"name": "Meena", "phone": PHONE, "language": "ta-IN"})
    assert r.status_code == 201 and r.json()["name"] == "Meena"
    assert (await client.get("/auth/session")).json()["role"] == "client"


async def test_signup_client_requires_verified_phone(client):
    r = await client.post("/auth/signup/client", json={"name": "Meena", "phone": PHONE, "language": "ta-IN"})
    assert r.status_code == 403 and r.json()["error"]["code"] == "phone_unverified"


async def test_wrong_code_then_attempt_limit(client, fake_redis):
    await client.post("/auth/otp/request", json={"phone": PHONE, "role": "client"})
    bad = {"phone": PHONE, "code": "000000", "role": "client"}
    for _ in range(4):
        r = await client.post("/auth/otp/verify", json=bad)
        assert r.status_code == 400 and r.json()["error"]["code"] == "otp_invalid"
    r = await client.post("/auth/otp/verify", json=bad)  # 5th wrong attempt locks the code
    assert r.status_code == 429 and r.json()["error"]["code"] == "otp_attempts_exceeded"
    # even the right code no longer works
    r = await client.post("/auth/otp/verify", json={**bad, "code": "123456"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "otp_not_requested"


async def test_verify_without_request(client):
    r = await client.post("/auth/otp/verify", json={"phone": PHONE, "code": "123456", "role": "client"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "otp_not_requested"


async def test_otp_request_limit_is_5_per_hour(client):
    # different forwarded IPs keep the per-IP limit out of the way
    for i in range(5):
        r = await client.post("/auth/otp/request", json={"phone": PHONE, "role": "client"},
                              headers={"x-forwarded-for": f"10.0.0.{i}"})
        assert r.status_code == 200
    r = await client.post("/auth/otp/request", json={"phone": PHONE, "role": "client"},
                          headers={"x-forwarded-for": "10.0.0.99"})
    assert r.status_code == 429 and r.json()["error"]["code"] == "rate_limited"


@pytest.mark.parametrize("phone", ["1234567890", "98765", "5876543210", "abcdefghij"])
async def test_invalid_phone_rejected(client, phone):
    r = await client.post("/auth/otp/request", json={"phone": phone, "role": "client"})
    assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error"


async def test_phone_prefixes_are_normalised(client, fake_redis):
    await client.post("/auth/otp/request", json={"phone": "+91 98765-43210", "role": "client"})
    assert f"otp:code:{PHONE}" in fake_redis.store


async def test_no_sms_provider_outside_demo_mode_is_503(client, monkeypatch):
    monkeypatch.setenv("OTP_DEMO_MODE", "false")
    get_settings.cache_clear()
    r = await client.post("/auth/otp/request", json={"phone": PHONE, "role": "client"})
    assert r.status_code == 503 and r.json()["error"]["code"] == "sms_unavailable"
    assert "not available yet" in r.json()["error"]["message"]


# ---- Advocate signup and login ----------------------------------------------

async def test_advocate_signup_is_pending(client):
    r = await client.post("/auth/signup/advocate", json=ADVOCATE)
    assert r.status_code == 201
    assert r.json()["role"] == "advocate" and r.json()["verificationStatus"] == "pending"
    s = await client.get("/auth/session")
    assert s.json()["verificationStatus"] == "pending" and s.json()["name"] == "Asha Verma"


async def test_advocate_slug_is_unique(client, app):
    await client.post("/auth/signup/advocate", json=ADVOCATE)
    other = {**ADVOCATE, "email": "b@example.com", "phone": "9000000001"}
    assert (await client.post("/auth/signup/advocate", json=other)).status_code == 201
    from sqlalchemy import select

    from app.core.db import get_session
    from app.models import AdvocateProfile
    async for db in app.dependency_overrides[get_session]():
        slugs = (await db.execute(select(AdvocateProfile.slug))).scalars().all()
    assert len(set(slugs)) == 2 and all(s.startswith("asha-verma-new-delhi") for s in slugs)


async def test_advocate_signup_rejects_duplicates_and_bad_input(client):
    await client.post("/auth/signup/advocate", json=ADVOCATE)
    r = await client.post("/auth/signup/advocate", json={**ADVOCATE, "phone": "9000000002", "email": "asha@example.com"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "email_taken"
    r = await client.post("/auth/signup/advocate", json={**ADVOCATE, "email": "c@example.com"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "phone_taken"
    for i, bad in enumerate(({"declaration": False}, {"password": "short"}, {"password": "onlyletters"}, {"barCouncil": "XX"},
                {"practiceAreas": ["nonsense"]}, {"enrollmentYear": 1900}, {"modes": []}, {"feeInr": 99999})):
        r = await client.post("/auth/signup/advocate", headers={"x-forwarded-for": f"10.1.0.{i}"},
                              json={**ADVOCATE, "email": "d@example.com", "phone": "9000000003", **bad})
        assert r.status_code == 422, bad


async def test_advocate_login_success_and_generic_failure(client):
    await client.post("/auth/signup/advocate", json=ADVOCATE)
    await client.post("/auth/logout")
    r = await client.post("/auth/login", json={"email": "ASHA@example.com", "password": "Secret123"})
    assert r.status_code == 200 and r.json()["role"] == "advocate"

    messages = set()
    for body in ({"email": "asha@example.com", "password": "Wrong1234"},
                 {"email": "nobody@example.com", "password": "Secret123"}):
        r = await client.post("/auth/login", json=body)
        assert r.status_code == 401
        messages.add((r.json()["error"]["code"], r.json()["error"]["message"]))
    assert messages == {("invalid_credentials", "Invalid email or password")}


async def test_login_does_not_work_for_clients(client):
    await otp_login(client, fullName="Ravi", phone="9876500000")
    r = await client.post("/auth/login", json={"email": "ravi@example.com", "password": "Secret123"})
    assert r.status_code == 401


async def test_advocate_can_log_in_by_otp(client):
    await client.post("/auth/signup/advocate", json=ADVOCATE)
    await client.post("/auth/logout")
    r = await otp_login(client, phone=ADVOCATE["phone"], role="advocate")
    assert r.status_code == 200 and r.json()["session"]["role"] == "advocate"
    r = await client.post("/auth/otp/request", json={"phone": "9111111111", "role": "advocate"})
    assert r.status_code == 404 and r.json()["error"]["code"] == "advocate_not_found"


async def test_client_otp_on_advocate_number_is_refused(client):
    await client.post("/auth/signup/advocate", json=ADVOCATE)
    await client.post("/auth/logout")
    r = await otp_login(client, phone=ADVOCATE["phone"], role="client", fullName="X Y")
    assert r.status_code == 409 and r.json()["error"]["code"] == "phone_taken"


# ---- Session, cookie, logout ------------------------------------------------

async def test_session_requires_cookie(client):
    r = await client.get("/auth/session")
    assert r.status_code == 401 and r.json()["error"]["code"] == "unauthenticated"


async def test_cookie_attributes_and_logout(client):
    r = await otp_login(client, fullName="Ravi Kumar")
    cookie = r.headers["set-cookie"].lower()
    assert "nl_session=" in cookie and "httponly" in cookie and "samesite=lax" in cookie
    assert "max-age=604800" in cookie and "path=/" in cookie
    assert "secure" not in cookie.replace("samesite", "")  # dev over plain http
    assert (await client.get("/auth/session")).status_code == 200

    r = await client.post("/auth/logout")
    assert r.status_code == 204 and "max-age=0" in r.headers["set-cookie"].lower()
    assert (await client.get("/auth/session")).status_code == 401


async def test_cookie_is_secure_and_scoped_in_production_config(client, monkeypatch):
    monkeypatch.setenv("FRONTEND_ORIGIN", "https://www.nyay.link")
    monkeypatch.setenv("COOKIE_DOMAIN", ".nyay.link")
    get_settings.cache_clear()
    r = await otp_login(client, fullName="Ravi Kumar")
    cookie = r.headers["set-cookie"].lower()
    assert "secure" in cookie.replace("samesite", "") and "domain=.nyay.link" in cookie


async def test_tampered_or_deleted_user_session_is_rejected(client):
    await otp_login(client, fullName="Ravi Kumar")
    client.cookies.set("nl_session", "garbage")
    assert (await client.get("/auth/session")).status_code == 401


async def test_session_check_is_not_limited_like_login(client):
    for _ in range(15):
        assert (await client.get("/auth/session")).status_code == 401  # not 429


async def test_auth_ip_limit(client):
    codes = [(await client.post("/auth/login", json={"email": "a@b.co", "password": "x"})).status_code for _ in range(11)]
    assert codes[:10] == [401] * 10 and codes[10] == 429


# ---- Google -----------------------------------------------------------------

async def test_google_not_configured_is_501(client):
    r = await client.post("/auth/google", json={"idToken": "x" * 30})
    assert r.status_code == 501 and r.json()["error"]["code"] == "google_not_configured"


# ---- Role dependencies --------------------------------------------------------

async def test_role_dependencies(app, google_on):
    @app.get("/t/client")
    async def _c(u=Depends(require_client)):
        return {"ok": True}

    @app.get("/t/advocate")
    async def _a(u=Depends(require_advocate)):
        return {"ok": True}

    @app.get("/t/admin")
    async def _m(u=Depends(require_admin)):
        return {"ok": True}

    async def status(c, path):
        return (await c.get(path)).status_code

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as anon:
        assert [await status(anon, p) for p in ("/t/client", "/t/advocate", "/t/admin")] == [401, 401, 401]

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        await otp_login(c, fullName="Ravi Kumar")
        assert [await status(c, p) for p in ("/t/client", "/t/advocate", "/t/admin")] == [200, 403, 403]

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        await c.post("/auth/signup/advocate", json=ADVOCATE)
        assert [await status(c, p) for p in ("/t/client", "/t/advocate", "/t/admin")] == [403, 200, 403]

    # An advocate whose email is in ADMIN_EMAILS is still not an admin: the role is only set by Google sign-in.
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        await c.post("/auth/signup/advocate", json={**ADVOCATE, "email": "boss@example.com", "phone": "9000000009"})
        assert await status(c, "/t/admin") == 403

    google_on.setenv("ADMIN_EMAILS", "boss@example.com,root@example.com")
    get_settings.cache_clear()
    _fake_google(google_on, "root@example.com", "sub-root")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        r = await c.post("/auth/google", json={"idToken": "t" * 30})
        assert r.status_code == 200 and r.json()["role"] == "admin"
        assert [await status(c, p) for p in ("/t/client", "/t/advocate", "/t/admin")] == [403, 403, 200]


def _fake_google(mp, email, sub, name="Boss Person"):
    from app.services import google
    from app.services.google import GoogleIdentity

    async def fake(token, client_id):
        return GoogleIdentity(sub=sub, email=email, name=name)

    mp.setattr(google, "verify_id_token", fake)
    return mp


@pytest.fixture
def google_on(monkeypatch):
    monkeypatch.setenv("GOOGLE_OAUTH_CLIENT_ID", "client-id.apps.googleusercontent.com")
    get_settings.cache_clear()
    return monkeypatch


async def test_google_new_user_requires_onboarding_and_completes_once(client, google_on, sm):
    from sqlalchemy import func, select
    from app.models import User

    # Abandoning onboarding leaves no account and no session cookie
    _fake_google(google_on, "new-client@example.com", "sub-new-c", "New Client")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "client"})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "onboarding_required"
    assert body["onboarding"]["role"] == "client"
    assert body["onboarding"]["email"] == "new-client@example.com"
    assert "nl_session" not in client.cookies
    async with sm() as db:
        assert (await db.execute(select(func.count(User.id)).where(User.email == "new-client@example.com"))).scalar_one() == 0

    # Completing client onboarding requires no phone or OTP
    token = body["onboarding"]["token"]
    done = await client.post("/auth/google/complete/client", json={
        "onboardingToken": token, "name": "New Client", "language": "hi-IN",
    })
    assert done.status_code == 201 and done.json()["role"] == "client" and done.json()["name"] == "New Client"

    # Profile works without a phone number
    prof = await client.get("/me/profile")
    assert prof.status_code == 200 and prof.json()["email"] == "new-client@example.com" and "phone" not in prof.json()

    # Reusing the single-use onboarding token fails cleanly
    dup = await client.post("/auth/google/complete/client", json={
        "onboardingToken": token, "name": "New Client", "language": "hi-IN",
    })
    assert dup.status_code == 400 and dup.json()["error"]["code"] == "onboarding_expired"

    # Returning client signs in directly from either tab without changing role
    await client.post("/auth/logout")
    again = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "advocate"})
    assert again.status_code == 200 and again.json()["role"] == "client" and again.json()["userId"] == done.json()["userId"]


async def test_google_new_advocate_onboarding_passwordless_and_hidden_until_approved(client, google_on):
    _fake_google(google_on, "new-adv@example.com", "sub-new-a", "Advocate Meera")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "advocate"})
    assert r.status_code == 200 and r.json()["status"] == "onboarding_required"
    token = r.json()["onboarding"]["token"]

    adv_payload = {k: v for k, v in ADVOCATE.items() if k not in ("email", "password", "phone")}
    done = await client.post("/auth/google/complete/advocate", json={
        **adv_payload, "onboardingToken": token, "name": "Advocate Meera",
    })
    assert done.status_code == 201
    assert done.json()["role"] == "advocate" and done.json()["verificationStatus"] == "pending"

    # Profile works without a phone number
    prof = await client.get("/me/profile")
    assert prof.status_code == 200 and prof.json()["email"] == "new-adv@example.com" and "phone" not in prof.json()

    # Hidden from public directory until approved
    directory = await client.get("/lawyers")
    assert all(l["name"] != "Advocate Meera" for l in directory.json())

    # Expired/unknown onboarding token is rejected
    expired = await client.post("/auth/google/complete/advocate", json={
        **adv_payload, "onboardingToken": "x" * 32, "name": "Advocate Meera",
    })
    assert expired.status_code == 400 and expired.json()["error"]["code"] == "onboarding_expired"


async def test_google_link_phone_recovers_existing_phone_only_client(client, google_on):
    await client.post("/auth/otp/request", json={"phone": "9876543299", "role": "client"})
    v = await client.post("/auth/otp/verify", json={
        "phone": "9876543299", "code": "123456", "role": "client", "fullName": "Legacy Client", "preferredLanguage": "hi-IN",
    })
    assert v.status_code == 200
    orig_id = v.json()["session"]["userId"]
    await client.post("/auth/logout")

    await client.post("/auth/otp/request", json={"phone": "9876543299", "role": "client"})
    _fake_google(google_on, "legacy@example.com", "sub-legacy")
    linked = await client.post("/auth/google/link-phone", json={
        "phone": "9876543299", "code": "123456", "idToken": "t" * 30,
    })
    assert linked.status_code == 200 and linked.json()["userId"] == orig_id and linked.json()["role"] == "client"


async def test_google_admin_from_allow_list(client, google_on):
    _fake_google(google_on, "Boss@Example.com".lower(), "sub-boss")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "advocate"})
    assert r.status_code == 200 and r.json()["role"] == "admin"  # created even without role=client
    _fake_google(google_on, "other@example.com", "sub-other")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "client"})
    assert r.status_code == 200 and r.json()["status"] == "onboarding_required"
    assert r.json()["onboarding"]["role"] == "client"  # not on the list: never admin


async def test_google_links_advocate_by_email_without_promoting(client, google_on):
    await client.post("/auth/signup/advocate", json={**ADVOCATE, "email": "boss@example.com"})
    await client.post("/auth/logout")
    _fake_google(google_on, "boss@example.com", "sub-boss")
    r = await client.post("/auth/google", json={"idToken": "t" * 30})
    assert r.status_code == 200 and r.json()["role"] == "advocate" and r.json()["verificationStatus"] == "pending"


# ---- Client IP and OTP enumeration limits --------------------------------------

async def test_spoofed_forwarded_for_entries_do_not_bypass_limit(client):
    # trusted_proxy_count=1: only the LAST entry (added by our proxy) counts, so changing the
    # client-supplied left part must not give a fresh rate-limit bucket.
    codes = []
    for i in range(11):
        r = await client.post("/auth/login", json={"email": "a@b.co", "password": "x"},
                              headers={"x-forwarded-for": f"6.6.6.{i}, 203.0.113.7"})
        codes.append(r.status_code)
    assert codes[:10] == [401] * 10 and codes[10] == 429


async def test_zero_trusted_proxies_ignores_header(client, monkeypatch):
    monkeypatch.setenv("TRUSTED_PROXY_COUNT", "0")
    get_settings.cache_clear()
    codes = []
    for i in range(11):
        r = await client.post("/auth/login", json={"email": "a@b.co", "password": "x"},
                              headers={"x-forwarded-for": f"6.6.6.{i}"})
        codes.append(r.status_code)
    assert codes[10] == 429


async def test_otp_lookups_are_capped_per_ip_per_hour(client, fake_redis):
    fake_redis.store["rl:otp-ip:203.0.113.7"] = "30"
    r = await client.post("/auth/otp/request", json={"phone": "9111111111", "role": "advocate"},
                          headers={"x-forwarded-for": "203.0.113.7"})
    assert r.status_code == 429 and r.json()["error"]["code"] == "rate_limited"
    r = await client.post("/auth/otp/verify", json={"phone": "9111111111", "code": "123456", "role": "advocate"},
                          headers={"x-forwarded-for": "203.0.113.7"})
    assert r.status_code == 429


async def test_advocate_state_defaults_from_the_bar_council_and_is_editable(client):
    assert (await client.post("/auth/signup/advocate", json=ADVOCATE)).status_code == 201
    assert (await client.get("/me/profile")).json()["state"] == "Delhi"  # signup signs the advocate in; bar council is DL
    r = await client.patch("/me/profile", json={"state": "Haryana"})
    assert r.json()["state"] == "Haryana"


async def test_advocate_signup_state_of_practice(client):
    body = {**ADVOCATE, "barCouncil": "PH", "state": "Haryana"}
    assert (await client.post("/auth/signup/advocate", json=body)).status_code == 201
    assert (await client.get("/me/profile")).json()["state"] == "Haryana"


async def test_advocate_signup_state_must_belong_to_the_bar_council(client):
    r = await client.post("/auth/signup/advocate", json={**ADVOCATE, "barCouncil": "MH", "state": "Delhi"})
    assert r.status_code == 422
    # a council with a single state accepts only that state
    r = await client.post("/auth/signup/advocate", json={**ADVOCATE, "state": "Haryana"})
    assert r.status_code == 422
    r = await client.post("/auth/signup/advocate", json={**ADVOCATE, "state": "Delhi"})
    assert r.status_code == 201


async def test_advocate_signup_state_defaults_to_the_principal_state_of_a_multi_state_council(client):
    assert (await client.post("/auth/signup/advocate", json={**ADVOCATE, "barCouncil": "AS"})).status_code == 201
    assert (await client.get("/me/profile")).json()["state"] == "Assam"


# ---- Google ID token checks (the real verifier, with Google's tokeninfo answer faked) -----------------------------

CLIENT_ID = "client-id.apps.googleusercontent.com"


def _tokeninfo(mp, status=200, **overrides):
    import time

    import httpx

    body = {
        "aud": CLIENT_ID, "iss": "https://accounts.google.com", "email_verified": "true",
        "exp": str(int(time.time()) + 600), "sub": "sub-x", "email": "Person@Example.com", "name": "Person X",
    }
    body.update(overrides)
    body = {k: v for k, v in body.items() if v is not None}

    async def fake_get(self, url, params=None, **kw):
        return httpx.Response(status, json=body, request=httpx.Request("GET", url))

    mp.setattr(httpx.AsyncClient, "get", fake_get)


async def test_google_token_accepts_a_good_token(monkeypatch):
    from app.services import google

    _tokeninfo(monkeypatch)
    ident = await google.verify_id_token("t" * 30, CLIENT_ID)
    assert (ident.sub, ident.email, ident.name) == ("sub-x", "person@example.com", "Person X")


@pytest.mark.parametrize("override", [
    {"aud": "someone-elses-client.apps.googleusercontent.com"},
    {"iss": "https://evil.example.com"},
    {"email_verified": "false"},
    {"email_verified": None},
    {"exp": "1"},
    {"exp": "not-a-number"},
    {"sub": None},
    {"email": None},
])
async def test_google_token_rejects_bad_claims(monkeypatch, override):
    from app.core.errors import AppError
    from app.services import google

    _tokeninfo(monkeypatch, **override)
    with pytest.raises(AppError) as e:
        await google.verify_id_token("t" * 30, CLIENT_ID)
    assert e.value.status_code == 401 and e.value.code == "invalid_google_token"


async def test_google_token_rejected_by_google(monkeypatch):
    from app.core.errors import AppError
    from app.services import google

    _tokeninfo(monkeypatch, status=400)
    with pytest.raises(AppError) as e:
        await google.verify_id_token("t" * 30, CLIENT_ID)
    assert e.value.code == "invalid_google_token"


async def test_google_does_not_relink_an_email_to_another_google_account(client, google_on):
    _fake_google(google_on, "tied@example.com", "sub-first")
    start = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "client"})
    assert start.status_code == 200 and start.json()["status"] == "onboarding_required"
    done = await client.post("/auth/google/complete/client", json={
        "onboardingToken": start.json()["onboarding"]["token"], "name": "Tied User", "language": "en-IN",
    })
    assert done.status_code == 201
    _fake_google(google_on, "tied@example.com", "sub-second")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "client"})
    assert r.status_code == 401 and r.json()["error"]["code"] == "invalid_google_token"


async def test_google_existing_advocate_signs_in_as_advocate_from_either_tab(client, google_on):
    await client.post("/auth/signup/advocate", json={**ADVOCATE, "email": "adv-g@example.com"})
    await client.post("/auth/logout")
    _fake_google(google_on, "adv-g@example.com", "sub-adv-g")
    r = await client.post("/auth/google", json={"idToken": "t" * 30, "role": "advocate"})
    assert r.status_code == 200 and r.json()["role"] == "advocate" and r.json()["verificationStatus"] == "pending"
