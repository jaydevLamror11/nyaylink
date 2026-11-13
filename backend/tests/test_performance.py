"""Availability in the directory, slot-days, HTTP caching and compression, slow-request log."""
import logging

from app.core.accesslog import SLOW_REQUEST_MS, AccessLogMiddleware
from app.core.http_cache import PRIVATE, PUBLIC_CITIES, PUBLIC_DIRECTORY, cache_policy
from tests.helpers import booking_body, day, make_advocate, slot


async def test_directory_and_profile_show_the_next_free_slot_or_nothing(client, sm):
    open_id, *_ = await make_advocate(sm, name="Open Oza")
    await make_advocate(sm, name="Closed Chawla", rules=[])

    by_name = {x["name"]: x for x in (await client.get("/lawyers")).json()}
    # FIXED_NOW is Tuesday 12:00 IST; the next free slot is 14:00 the same day.
    assert by_name["Open Oza"]["nextAvailableAt"] == slot(0, 14)
    assert "nextAvailableAt" not in by_name["Closed Chawla"]  # none open: the key is omitted

    one = (await client.get(f"/lawyers/{by_name['Open Oza']['slug']}")).json()
    assert one["nextAvailableAt"] == slot(0, 14)
    closed = (await client.get(f"/lawyers/{by_name['Closed Chawla']['slug']}")).json()
    assert "nextAvailableAt" not in closed
    assert open_id == by_name["Open Oza"]["id"]


async def test_ranked_listing_also_carries_next_available(client, sm):
    await make_advocate(sm, name="Ranked Rao", areas=("property",))
    r = (await client.get("/lawyers", params={"category": "property", "rank": "true"})).json()
    assert r[0]["nextAvailableAt"] == slot(0, 14)
    assert {"code": "available_soon"} in r[0]["reasons"]


async def test_slot_days_counts_free_slots_and_returns_the_first_days_times(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)  # every day: 10:00-12:00 (4 slots) and 14:00-15:00 (2 slots)
    body = (await client.get(f"/lawyers/{lawyer}/slot-days")).json()
    assert len(body["days"]) == 14
    assert body["days"][0] == {"date": day(0), "count": 2}  # today: only 14:00 and 14:30 are still ahead of noon
    assert body["days"][1] == {"date": day(1), "count": 6}
    assert body["firstSlots"] == [slot(0, 14), slot(0, 14, 30)]

    r = await client.post("/bookings", json=booking_body(lawyer, slot(0, 14)))
    assert r.status_code in (200, 201), r.text
    body = (await client.get(f"/lawyers/{lawyer}/slot-days")).json()
    assert body["days"][0]["count"] == 1 and body["firstSlots"] == [slot(0, 14, 30)]


async def test_slot_days_skips_to_the_first_day_with_slots_and_handles_no_availability(client, sm):
    only_wednesday = [(3, __import__("datetime").time(10), __import__("datetime").time(11))]  # 2026-03-11 is a Wednesday
    lawyer, *_ = await make_advocate(sm, name="Wednesday Wagle", rules=only_wednesday)
    body = (await client.get(f"/lawyers/{lawyer}/slot-days")).json()
    assert body["days"][0]["count"] == 0 and body["days"][1]["count"] == 2
    assert body["firstSlots"] == [slot(1, 10), slot(1, 10, 30)]

    empty, *_ = await make_advocate(sm, name="Empty Ekka", rules=[])
    body = (await client.get(f"/lawyers/{empty}/slot-days")).json()
    assert all(d["count"] == 0 for d in body["days"]) and body["firstSlots"] == []


async def test_slot_days_hides_unverified_and_unknown_advocates(client, sm):
    pending, *_ = await make_advocate(sm, status="pending")
    assert (await client.get(f"/lawyers/{pending}/slot-days")).status_code == 404
    assert (await client.get("/lawyers/not-a-uuid/slot-days")).status_code in (404, 422)


async def test_cities_are_distinct_listed_cities_only(client, sm):
    await make_advocate(sm, city="Pune", state="Maharashtra")
    await make_advocate(sm, city="pune ", state="Maharashtra")
    await make_advocate(sm, city="Agra", state="Uttar Pradesh")
    await make_advocate(sm, city="Hidden", status="pending")
    r = await client.get("/lawyers/cities")
    assert r.status_code == 200 and r.json() == ["Agra", "Pune"]
    assert r.headers["cache-control"] == PUBLIC_CITIES


async def test_public_directory_is_cacheable_and_everything_else_is_not(client, sm):
    await make_advocate(sm)
    listing = await client.get("/lawyers")
    assert listing.headers["cache-control"] == PUBLIC_DIRECTORY == "public, max-age=30, stale-while-revalidate=120"
    slug = listing.json()[0]["slug"]
    assert (await client.get(f"/lawyers/{slug}")).headers["cache-control"] == PUBLIC_DIRECTORY
    # Errors are never cached publicly.
    missing = await client.get("/lawyers/no-such-advocate")
    assert missing.status_code == 404 and missing.headers["cache-control"] == PRIVATE
    # Slots change with every booking, and authenticated or unknown routes are private.
    lawyer = listing.json()[0]["id"]
    assert (await client.get(f"/lawyers/{lawyer}/slots", params={"date": day(1)})).headers["cache-control"] == PRIVATE
    assert (await client.get(f"/lawyers/{lawyer}/slot-days")).headers["cache-control"] == PRIVATE
    assert (await client.get("/auth/session")).headers["cache-control"] == PRIVATE
    assert (await client.get("/me/profile")).headers["cache-control"] == PRIVATE
    assert (await client.get("/health")).headers["cache-control"] == PRIVATE
    assert (await client.post("/auth/logout")).headers["cache-control"] == PRIVATE


def test_cache_policy_honours_the_api_root_path():
    assert cache_policy("/v1/lawyers", "/v1") == PUBLIC_DIRECTORY
    assert cache_policy("/v1/lawyers/some-slug", "/v1") == PUBLIC_DIRECTORY
    assert cache_policy("/v1/lawyers/abc/slots", "/v1") == PRIVATE
    assert cache_policy("/v1/me/profile", "/v1") == PRIVATE


async def test_large_json_is_gzipped_and_small_responses_are_not(client, sm):
    for i in range(12):
        await make_advocate(sm, name=f"Compressible Advocate {i}")
    big = await client.get("/lawyers", headers={"accept-encoding": "gzip"})
    assert big.status_code == 200 and big.headers["content-encoding"] == "gzip" and len(big.json()) == 12
    small = await client.get("/health", headers={"accept-encoding": "gzip"})
    assert "content-encoding" not in small.headers
    plain = await client.get("/lawyers", headers={"accept-encoding": "identity"})
    assert "content-encoding" not in plain.headers


async def test_slow_requests_are_logged_with_path_and_duration_only(caplog, monkeypatch):
    clock = iter([0.0, (SLOW_REQUEST_MS + 100) / 1000, 100.0, 100.0 + 0.01])
    monkeypatch.setattr("app.core.accesslog.time.perf_counter", lambda: next(clock))

    async def app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b""})

    async def noop(*_):
        return None

    middleware = AccessLogMiddleware(app)
    scope = {"type": "http", "method": "GET", "path": "/lawyers", "query_string": b"query=secret-name", "headers": []}
    with caplog.at_level(logging.INFO, logger="nyaylink.access"):
        await middleware(scope, noop, noop)
        await middleware(dict(scope, path="/health"), noop, noop)
    slow, fast = caplog.records
    assert slow.levelno == logging.WARNING and slow.getMessage().startswith("slow request: GET /lawyers 200 600ms")
    assert fast.levelno == logging.INFO and fast.getMessage() == "GET /health 200 10ms"
    assert "secret-name" not in caplog.text
