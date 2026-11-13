"""One person's session or data must never reach another person through any cache."""
import pytest

from app.core.config import get_settings
from tests.helpers import client_login, make_advocate, sign_in_advocate

NO_STORE = "private, no-store"
SECRET = "internal-secret-for-tests-0123456789abcdef"


@pytest.fixture(autouse=True)
def internal_secret(monkeypatch):
    monkeypatch.setenv("INTERNAL_API_SECRET", SECRET)
    get_settings.cache_clear()


async def test_two_sessions_each_see_only_their_own_data_and_nothing_is_cacheable(sm, new_client):
    _, _, email_a = await make_advocate(sm, name="Asha Verma")
    _, _, email_b = await make_advocate(sm, name="Bharat Rao")
    a, b, anon = await new_client(), await new_client(), await new_client()
    await sign_in_advocate(a, email_a)
    await sign_in_advocate(b, email_b)

    seen = {}
    for who, c in (("a", a), ("b", b)):
        for path in ("/auth/session", "/me/profile", "/me/availability"):
            r = await c.get(path)
            assert r.status_code == 200
            assert r.headers["cache-control"] == NO_STORE, path
            seen[(who, path)] = r.json()
    assert seen[("a", "/auth/session")]["name"] == "Asha Verma"
    assert seen[("b", "/auth/session")]["name"] == "Bharat Rao"
    assert seen[("a", "/auth/session")]["userId"] != seen[("b", "/auth/session")]["userId"]
    assert seen[("a", "/me/profile")]["email"] == email_a and seen[("b", "/me/profile")]["email"] == email_b

    # The same URL asked again, and by someone signed out, never returns another person's answer.
    assert (await a.get("/auth/session")).json()["name"] == "Asha Verma"
    out = await anon.get("/auth/session")
    assert out.status_code == 401 and out.headers["cache-control"] == NO_STORE
    assert (await anon.get("/me/profile")).status_code == 401


async def test_server_side_fetches_with_the_internal_secret_do_not_share_sessions(sm, new_client):
    """What Next.js does on the server: the same internal headers, a different cookie per visitor."""
    _, _, email_a = await make_advocate(sm, name="Asha Verma")
    _, _, email_b = await make_advocate(sm, name="Bharat Rao")
    a, b = await new_client(), await new_client()
    await sign_in_advocate(a, email_a)
    await sign_in_advocate(b, email_b)
    internal = {"x-internal-secret": SECRET}

    ra = await a.get("/me/profile", headers={**internal, "x-client-ip": "203.0.113.1"})
    rb = await b.get("/me/profile", headers={**internal, "x-client-ip": "203.0.113.2"})
    assert ra.json()["email"] == email_a and rb.json()["email"] == email_b
    assert ra.headers["cache-control"] == rb.headers["cache-control"] == NO_STORE
    # The secret alone (no cookie) is not a login.
    anon = await new_client()
    assert (await anon.get("/me/profile", headers=internal)).status_code == 401


async def test_public_pages_do_not_depend_on_who_asks(sm, new_client):
    profile_id, _, email = await make_advocate(sm, name="Asha Verma")
    a, anon = await new_client(), await new_client()
    await sign_in_advocate(a, email)
    slug = (await anon.get("/lawyers")).json()[0]["slug"]
    signed_in, signed_out = await a.get(f"/lawyers/{slug}"), await anon.get(f"/lawyers/{slug}")
    assert signed_in.json() == signed_out.json()
    assert "email" not in signed_out.json() and "phone" not in signed_out.json()
    assert "set-cookie" not in signed_out.headers
    # Bookable times are never cacheable, signed in or not.
    for c in (a, anon):
        r = await c.get(f"/lawyers/{profile_id}/slot-days")
        assert r.headers["cache-control"] == NO_STORE


async def test_saving_hours_is_idempotent_and_visible_to_the_next_public_request(sm, new_client):
    profile_id, _, email = await make_advocate(sm, name="Asha Verma", rules=[])
    adv, visitor = await new_client(), await new_client()
    await sign_in_advocate(adv, email)
    assert (await visitor.get(f"/lawyers/{profile_id}/slot-days")).json()["days"][0]["count"] == 0

    rules = {"rules": [{"weekday": d, "startTime": "10:00", "endTime": "12:00"} for d in range(7)]}
    first = await adv.put("/me/availability", json=rules)
    second = await adv.put("/me/availability", json=rules)  # a repeated click or a retry
    assert first.status_code == second.status_code == 200 and first.json() == second.json()
    assert len(second.json()["rules"]) == 7

    after = await visitor.get(f"/lawyers/{profile_id}/slot-days")
    assert after.headers["cache-control"] == NO_STORE
    assert sum(d["count"] for d in after.json()["days"]) > 0
