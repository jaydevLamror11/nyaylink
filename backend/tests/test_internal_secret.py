"""Rate-limit bucket for the Next.js server: it names the real visitor, but only when it proves who it is."""
import logging
import time

import pytest

from app.core.config import get_settings
from app.services import ratelimit
from tests.helpers import make_advocate

SECRET = "internal-secret-for-tests-0123456789abcdef"


@pytest.fixture(autouse=True)
def internal_secret(monkeypatch):
    monkeypatch.setenv("INTERNAL_API_SECRET", SECRET)
    get_settings.cache_clear()
    ratelimit._local.clear()
    yield
    ratelimit._local.clear()


def server(ip=None, secret=SECRET, **extra):
    h = {"x-internal-secret": secret, "x-forwarded-for": "76.76.21.21", **extra}
    if ip:
        h["x-client-ip"] = ip
    return h


def public_keys(fake_redis):
    return sorted(k for k in fake_redis.store if k.startswith("rl:public-ip:"))


async def test_two_visitors_through_the_server_get_separate_buckets(client, sm, fake_redis):
    await make_advocate(sm)
    fake_redis.store["rl:public-ip:203.0.113.5"] = "60"  # visitor A is at the limit
    assert (await client.get("/lawyers", headers=server("203.0.113.5"))).status_code == 429
    assert (await client.get("/lawyers", headers=server("198.51.100.7"))).status_code == 200  # visitor B is not
    # Counted under each visitor, never under the shared address Vercel connects from.
    assert public_keys(fake_redis) == ["rl:public-ip:198.51.100.7", "rl:public-ip:203.0.113.5"]


async def test_ipv6_visitor_is_accepted_and_normalised(client, sm, fake_redis):
    await make_advocate(sm)
    await client.get("/lawyers", headers=server("2001:DB8:0:0:0:0:0:1"))
    assert public_keys(fake_redis) == ["rl:public-ip:2001:db8::1"]


async def test_forged_client_ip_without_the_secret_is_ignored(client, sm, fake_redis):
    await make_advocate(sm)
    r = await client.get("/lawyers", headers={"x-forwarded-for": "9.9.9.9", "x-client-ip": "5.5.5.5"})
    assert r.status_code == 200
    assert public_keys(fake_redis) == ["rl:public-ip:9.9.9.9"]  # the proxy-reported address, not the claimed one


async def test_wrong_secret_is_treated_as_a_normal_client(client, sm, fake_redis):
    await make_advocate(sm)
    for wrong in ("wrong", SECRET[:-1], SECRET + "x", ""):
        r = await client.get("/lawyers", headers={**server("5.5.5.5", secret=wrong), "x-forwarded-for": "9.9.9.9"})
        assert r.status_code == 200
    assert public_keys(fake_redis) == ["rl:public-ip:9.9.9.9"]
    assert fake_redis.store["rl:public-ip:9.9.9.9"] == "4"


async def test_secret_header_is_ignored_when_the_server_has_no_secret_configured(client, sm, fake_redis, monkeypatch):
    monkeypatch.delenv("INTERNAL_API_SECRET")
    get_settings.cache_clear()
    await make_advocate(sm)
    await client.get("/lawyers", headers={**server("5.5.5.5", secret="anything"), "x-forwarded-for": "9.9.9.9"})
    await client.get("/lawyers", headers={"x-internal-secret": "", "x-client-ip": "5.5.5.5", "x-forwarded-for": "9.9.9.9"})
    assert public_keys(fake_redis) == ["rl:public-ip:9.9.9.9"]


async def test_valid_secret_without_a_visitor_uses_a_separate_generous_bucket_without_redis(client, sm, fake_redis):
    await make_advocate(sm)
    for _ in range(61):  # more than the public 60/min, and none of it is counted in Redis
        assert (await client.get("/lawyers", headers=server())).status_code == 200
    assert public_keys(fake_redis) == []
    # An ordinary visitor's bucket is unaffected by the server's traffic.
    assert (await client.get("/lawyers", headers={"x-forwarded-for": "9.9.9.9"})).status_code == 200
    # The server bucket has its own ceiling: 600 a minute.
    ratelimit._local["public-ip:internal-server"] = (time.monotonic(), 600)
    r = await client.get("/lawyers", headers=server())
    assert r.status_code == 429 and r.json()["error"]["code"] == "rate_limited"


async def test_an_invalid_client_ip_with_the_secret_falls_back_to_the_server_bucket(client, sm, fake_redis):
    await make_advocate(sm)
    for junk in ("not-an-ip", "1.2.3.4, 5.6.7.8", "999.1.1.1", "../etc"):
        assert (await client.get("/lawyers", headers=server(junk))).status_code == 200
    assert public_keys(fake_redis) == []


async def test_the_secret_is_never_logged(client, sm, caplog):
    await make_advocate(sm)
    caplog.set_level(logging.DEBUG)
    await client.get("/lawyers", headers=server("203.0.113.5"))
    await client.get("/lawyers", headers=server(secret="wrong-secret-value-xyz"))
    assert SECRET not in caplog.text and "wrong-secret-value-xyz" not in caplog.text
    assert "203.0.113.5" not in caplog.text  # the access log never records client addresses either


async def test_the_local_bucket_resets_after_its_window():
    for _ in range(3):
        ratelimit.hit_local("t", 3, 60)
    with pytest.raises(Exception):
        ratelimit.hit_local("t", 3, 60)
    ratelimit._local["t"] = (time.monotonic() - 61, 99)
    ratelimit.hit_local("t", 3, 60)  # a new window
