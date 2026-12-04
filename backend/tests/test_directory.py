import datetime as dt

from app.api.deps import now_dep
from tests.conftest import FIXED_NOW
from tests.helpers import day, make_advocate, slot, booking_body


async def lawyers(client, **params):
    r = await client.get("/lawyers", params=params)
    assert r.status_code == 200, r.text
    return r


async def test_only_verified_advocates_are_public(client, sm):
    ok, _, _ = await make_advocate(sm, name="Visible Verma")
    pend, _, _ = await make_advocate(sm, name="Pending Pal", status="pending")
    rej, _, _ = await make_advocate(sm, name="Rejected Rao", status="rejected")

    r = await lawyers(client)
    assert [x["name"] for x in r.json()] == ["Visible Verma"]
    assert r.headers["x-total-count"] == "1"
    slug = r.json()[0]["slug"]
    assert (await client.get(f"/lawyers/{slug}")).status_code == 200
    for hidden in (pend, rej):
        assert (await client.get(f"/lawyers/{hidden}/slots", params={"date": day(1)})).status_code == 404
        r = await client.post("/bookings", json=booking_body(hidden, slot(1, 10)))
        assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"
    async with sm() as s:
        from sqlalchemy import select
        from app.models import AdvocateProfile
        slugs = (await s.execute(select(AdvocateProfile.slug).where(AdvocateProfile.verification_status != "verified"))).scalars().all()
    for hidden_slug in slugs:
        assert (await client.get(f"/lawyers/{hidden_slug}")).status_code == 404


async def test_public_profile_shows_facts_only(client, sm):
    await make_advocate(sm)
    body = (await lawyers(client)).json()[0]
    assert body["verificationStatus"] == "verified" and body["feeInr"] == 1500 and body["practiceAreas"] == ["property"]
    for forbidden in ("email", "phone", "passwordHash", "rejectionReason", "score", "userId"):
        assert forbidden not in body
    assert "reasons" not in body  # only present when a ranking need was given


async def test_newest_verified_first_without_filters(client, sm):
    t = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
    for i, n in enumerate(["Old One", "Newest One", "Middle One"]):
        await make_advocate(sm, name=n, created_at=t + dt.timedelta(days=[0, 5, 2][i]))
    assert [x["name"] for x in (await lawyers(client)).json()] == ["Newest One", "Middle One", "Old One"]


async def test_matching_order_and_reasons(client, sm):
    # category=property, lang=hi-IN, city=New Delhi
    a, *_ = await make_advocate(sm, name="Adv A", areas=("property", "family"), langs=("hi-IN", "en-IN"), years=10)  # 40+25+20+10+5
    b, *_ = await make_advocate(sm, name="Adv B", areas=("property",), langs=("en-IN",), years=2)  # 40+20+10 = 70
    c, *_ = await make_advocate(sm, name="Adv C", city="Mumbai", state="Maharashtra", areas=("property",),
                                langs=("hi-IN",), years=8, rules=[])  # 40+25+5 = 70, no slot
    f, *_ = await make_advocate(sm, name="Adv F", city="Dwarka", state="Delhi", areas=("property",),
                                langs=("en-IN",), years=1)  # 40+10 state+10 slot = 60
    g, *_ = await make_advocate(sm, name="Adv G", city="Chennai", state="Tamil Nadu", areas=("labour",),
                                langs=("ta-IN",), years=9, rules=[])  # 5
    r = await lawyers(client, category="property", lang="hi-IN", city="New Delhi", state="Delhi", rank="true")
    data = r.json()
    assert [x["name"] for x in data] == ["Adv A", "Adv B", "Adv C", "Adv F", "Adv G"]  # B beats C on soonest slot
    assert r.headers["x-total-count"] == "5"  # with rank=true category, lang and city only rank
    handles, speaks = {"code": "handles_category", "value": "property"}, {"code": "speaks_language", "value": "hi-IN"}
    city, state, soon, exp = {"code": "same_city"}, {"code": "same_state"}, {"code": "available_soon"}, {"code": "experienced"}
    assert data[0]["reasons"] == [handles, speaks, city, soon, exp]  # structured: the frontend words them per language
    assert data[1]["reasons"] == [handles, city, soon]
    assert data[2]["reasons"] == [handles, speaks, exp]
    assert data[3]["reasons"] == [handles, state, soon]
    assert data[4]["reasons"] == [exp]


async def test_booked_out_advocate_loses_the_slot_points(client, sm, new_client):
    a, *_ = await make_advocate(sm, name="Few Slots", rules=[(wd, dt.time(10), dt.time(10, 30)) for wd in range(7)])
    # take the only slot each day for the next 7 days
    for d in range(0, 7):
        start = slot(d, 10)
        if dt.datetime.fromisoformat(start) <= FIXED_NOW:
            continue
        c = await new_client()
        assert (await c.post("/bookings", json=booking_body(a, start, intake=None, consentShareSummary=False),
                             headers={"x-forwarded-for": f"7.7.7.{d}"})).status_code == 201
    data = (await lawyers(client, category="property", rank="true")).json()
    assert {"code": "available_soon"} not in data[0]["reasons"]


async def test_filters_and_aliases(client, sm):
    await make_advocate(sm, name="Cheap Phone", fee=500, modes=("phone",))
    await make_advocate(sm, name="Pricey Video", fee=4000, modes=("video",))
    names = lambda r: sorted(x["name"] for x in r.json())
    assert names(await lawyers(client, mode="phone")) == ["Cheap Phone"]
    assert names(await lawyers(client, maxFee=1000)) == ["Cheap Phone"]
    assert names(await lawyers(client, maxFeeInr=5000)) == ["Cheap Phone", "Pricey Video"]  # types.ts name
    assert names(await lawyers(client, query="pricey")) == ["Pricey Video"]
    manual = await lawyers(client, practiceArea="property", language="hi-IN")
    assert len(manual.json()) == 2 and all("reasons" not in x for x in manual.json())
    for bad in ({"category": "nonsense"}, {"lang": "xx"}, {"mode": "telepathy"}, {"page": 0}, {"maxFee": -1}):
        assert (await client.get("/lawyers", params=bad)).status_code == 422, bad


async def test_pagination_12_per_page(client, sm):
    for i in range(13):
        await make_advocate(sm, name=f"Adv {i:02d}")
    p1, p2 = await lawyers(client, page=1), await lawyers(client, page=2)
    assert len(p1.json()) == 12 and len(p2.json()) == 1
    assert p1.headers["x-total-count"] == "13" and p2.headers["x-page"] == "2"
    assert not {x["id"] for x in p1.json()} & {x["id"] for x in p2.json()}
    # the same applies when ranking
    r1 = await lawyers(client, category="property", rank="true", page=1)
    r2 = await lawyers(client, category="property", rank="true", page=2)
    assert len(r1.json()) == 12 and len(r2.json()) == 1 and r2.headers["x-total-count"] == "13"

    await make_advocate(sm, name="Elsewhere", city="Ahmedabad")
    city_page = await lawyers(client, city="  new \t DELHI ", page=2)
    assert city_page.headers["x-total-count"] == "13"
    assert len(city_page.json()) == 1 and city_page.json()[0]["city"] == "New Delhi"


async def test_slots_exclude_past_and_booked_times_and_respect_window(client, sm, new_client):
    a, *_ = await make_advocate(sm)
    times = lambda r: [s[11:16] for s in r.json()["slots"]]
    # today, noon IST: only the afternoon slots are left
    r = await client.get(f"/lawyers/{a}/slots", params={"date": day(0)})
    assert r.status_code == 200 and times(r) == ["14:00", "14:30"] and r.json()["slots"][0].endswith("+05:30")
    r = await client.get(f"/lawyers/{a}/slots", params={"date": day(1)})
    assert times(r) == ["10:00", "10:30", "11:00", "11:30", "14:00", "14:30"]
    c = await new_client()
    assert (await c.post("/bookings", json=booking_body(a, slot(1, 10, 30)))).status_code == 201
    assert times(await client.get(f"/lawyers/{a}/slots", params={"date": day(1)})) == ["10:00", "11:00", "11:30", "14:00", "14:30"]
    # window: today .. today + 14
    assert (await client.get(f"/lawyers/{a}/slots", params={"date": day(14)})).status_code == 200
    for bad in (day(15), day(-1)):
        r = await client.get(f"/lawyers/{a}/slots", params={"date": bad})
        assert r.status_code == 422 and r.json()["error"]["code"] == "date_out_of_range"
    assert (await client.get(f"/lawyers/{a}/slots", params={"date": "not-a-date"})).status_code == 422
    assert (await client.get("/lawyers/not-a-uuid/slots", params={"date": day(1)})).status_code == 404


async def test_slots_are_computed_in_ist_not_utc(client, sm):
    # 00:00-01:00 IST is the previous day in UTC; the slots must still belong to the IST date.
    a, *_ = await make_advocate(sm, rules=[(wd, dt.time(0), dt.time(1)) for wd in range(7)])
    r = await client.get(f"/lawyers/{a}/slots", params={"date": day(1)})
    assert r.json()["slots"] == [slot(1, 0), slot(1, 0, 30)]


async def test_public_routes_are_limited_to_60_per_minute(client, sm, fake_redis):
    await make_advocate(sm)
    hdr = {"x-forwarded-for": "9.9.9.9"}
    fake_redis.store["rl:public-ip:9.9.9.9"] = "59"
    assert (await client.get("/lawyers", headers=hdr)).status_code == 200
    r = await client.get("/lawyers", headers=hdr)
    assert r.status_code == 429 and r.json()["error"]["code"] == "rate_limited"


async def test_manual_city_filters_and_ai_city_only_ranks(client, sm):
    older = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
    criteria = dict(areas=("labour",), langs=("hi-IN",), modes=("phone",))
    await make_advocate(sm, name="Kavya Belavadi", city="Bengaluru", created_at=older, **criteria)
    await make_advocate(sm, name="Mitali Vachhani", city="Ahmedabad", created_at=older + dt.timedelta(days=1), **criteria)
    await make_advocate(sm, name="Pending in Bengaluru", city="Bengaluru", status="pending", **criteria)
    await make_advocate(sm, name="Video only", city="Bengaluru", **{**criteria, "modes": ("video",)})
    filters = dict(category="labour", lang="hi-IN", mode="phone", maxFee=1600)

    manual = await lawyers(client, **filters, city="  bEnGaLuRu \t")
    assert manual.headers["x-total-count"] == "1"
    assert [x["name"] for x in manual.json()] == ["Kavya Belavadi"]
    assert "reasons" not in manual.json()[0]
    assert (await lawyers(client, **filters, city="Bengal", query="Kavya")).json() == []
    assert (await lawyers(client, **filters, city="Bengaluru", query="Mitali")).json() == []

    cleared = await lawyers(client, **filters)
    assert [x["name"] for x in cleared.json()] == ["Mitali Vachhani", "Kavya Belavadi"]
    ranked = await lawyers(client, **filters, city="Bengaluru", rank="true")
    assert ranked.headers["x-total-count"] == "2"
    assert [x["name"] for x in ranked.json()] == ["Kavya Belavadi", "Mitali Vachhani"]
    assert {"code": "same_city"} in ranked.json()[0]["reasons"]
    assert {"code": "same_city"} not in ranked.json()[1]["reasons"]
    assert (await client.get("/lawyers", params={"rank": "maybe"})).status_code == 422


async def test_same_state_scoring_looks_up_the_city_state_and_the_parameter_overrides(client, sm):
    await make_advocate(sm, name="Delhi Lawyer", city="Dwarka", state="Delhi", areas=("labour",))
    await make_advocate(sm, name="Pune Lawyer", city="Pune", state="Maharashtra", areas=("labour",))
    # the state comes from the city table: Rohini is in Delhi
    r = await lawyers(client, city="Rohini", rank="true")
    assert [x["name"] for x in r.json()][0] == "Delhi Lawyer" and {"code": "same_state"} in r.json()[0]["reasons"]
    assert {"code": "same_state"} not in r.json()[1]["reasons"]
    # an explicit state overrides the lookup
    r = await lawyers(client, city="Rohini", state="Maharashtra", rank="true")
    assert [x["name"] for x in r.json()][0] == "Pune Lawyer" and {"code": "same_state"} in r.json()[0]["reasons"]
    # unknown city: no state points; same city still scores
    r = await lawyers(client, city="Nowhereville", rank="true")
    assert all({"code": "same_state"} not in x["reasons"] and {"code": "same_city"} not in x["reasons"] for x in r.json())
    r = await lawyers(client, city="Dwarka", rank="true")
    assert r.json()[0]["reasons"][0] == {"code": "same_city"} and {"code": "same_state"} not in r.json()[0]["reasons"]
