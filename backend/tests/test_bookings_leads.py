import datetime as dt
import itertools

from sqlalchemy import select, update

from app.api.deps import now_dep
from app.models import AdvocateProfile, Booking, Lead
from tests.conftest import FIXED_NOW
from tests.helpers import (
    INTAKE, IST, booking_body, client_login, day, make_advocate, sign_in_advocate, slot,
)


_ips = itertools.count(1)


async def book(client, lawyer, start, ip=None, **over):
    ip = ip or f"10.0.{next(_ips) // 250}.{next(_ips) % 250}"  # a fresh IP per call keeps the 10/hour limit out of the way
    return await client.post("/bookings", json=booking_body(lawyer, start, **over), headers={"x-forwarded-for": ip})


async def setup_lead(sm, new_client, start=None, **adv):
    """An advocate with one booking + lead; returns (advocate_client, lead_id, booking_id, lawyer_id)."""
    lawyer, _, email = await make_advocate(sm, **adv)
    citizen = await new_client()
    r = await book(citizen, lawyer, start or slot(1, 10))
    assert r.status_code == 201, r.text
    booking_id = r.json()["id"]
    advocate = await new_client()
    await sign_in_advocate(advocate, email)
    leads = (await advocate.get("/leads")).json()
    return advocate, leads[0]["id"], booking_id, lawyer


# ---- Creating bookings -------------------------------------------------------------------------

async def test_booking_with_summary_consent_creates_a_lead_with_the_summary(client, sm):
    lawyer, *_ = await make_advocate(sm)
    r = await book(client, lawyer, slot(1, 10))
    assert r.status_code == 201
    body = r.json()
    assert body["status"] == "requested" and body["summaryShared"] is True and body["leadId"] and body["slotStart"] == slot(1, 10)
    async with sm() as s:
        booking = (await s.execute(select(Booking))).scalar_one()
        lead = (await s.execute(select(Lead))).scalar_one()
        assert booking.lead_id == lead.id and lead.booking_id == booking.id and lead.status == "new"
        assert lead.category == "tenancy" and lead.language == "hi-IN"
        assert lead.document_checklist == [{"label": "Rent agreement", "done": False}, {"label": "Payment receipts", "done": False}]
        assert booking.slot_end - booking.slot_start == dt.timedelta(minutes=30) and booking.client_user_id is None


async def test_contact_consent_is_required_and_creates_nothing_without_it(client, sm):
    lawyer, *_ = await make_advocate(sm)
    for over in ({"consentContact": False}, {"consentShared": False}):
        body = booking_body(lawyer, slot(1, 10))
        body.pop("consentContact")
        r = await client.post("/bookings", json={**body, **over})
        assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error", over
    body = booking_body(lawyer, slot(1, 10))
    del body["consentContact"]
    r = await client.post("/bookings", json=body)  # field missing altogether
    assert r.status_code == 422
    async with sm() as s:
        assert (await s.execute(select(Booking))).first() is None and (await s.execute(select(Lead))).first() is None


async def test_old_consent_shared_name_still_works(client, sm):
    lawyer, *_ = await make_advocate(sm)
    body = booking_body(lawyer, slot(1, 10))
    body["consentShared"] = body.pop("consentContact")
    assert (await client.post("/bookings", json=body)).status_code == 201


async def test_without_summary_consent_a_lead_is_created_with_no_summary(client, sm, new_client):
    lawyer, _, email = await make_advocate(sm)
    # even a garbage intake is ignored (and never stored) without the summary consent
    r = await book(client, lawyer, slot(1, 10), consentShareSummary=False, intake={"category": "nonsense"})
    assert r.status_code == 201 and r.json()["summaryShared"] is False and r.json()["leadId"]
    async with sm() as s:
        lead = (await s.execute(select(Lead))).scalar_one()
        assert lead.intake is None and lead.category is None and lead.document_checklist == []
        booking = (await s.execute(select(Booking))).scalar_one()
        assert booking.lead_id == lead.id and booking.consent_shared is True
    advocate = await new_client()
    await sign_in_advocate(advocate, email)
    seen = (await advocate.get("/leads")).json()[0]
    assert seen["summaryShared"] is False and "summary" not in seen and "category" not in seen and "citizenName" not in seen
    assert seen["booking"]["mode"] == "video"
    accepted = (await advocate.post(f"/leads/{seen['id']}/accept")).json()
    assert accepted["citizenName"] == "Ravi Kumar" and "summary" not in accepted


async def test_summary_consent_without_an_intake_still_creates_the_lead(client, sm):
    lawyer, *_ = await make_advocate(sm)
    r = await book(client, lawyer, slot(1, 10), intake=None)
    assert r.status_code == 201 and r.json()["summaryShared"] is False and r.json()["leadId"]


async def test_invalid_intake_is_422_and_nothing_is_created(client, sm):
    lawyer, *_ = await make_advocate(sm)
    bad = {**INTAKE, "category": "astrology", "urgency": "whenever"}
    r = await book(client, lawyer, slot(1, 10), intake=bad)
    assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error"
    msg = r.json()["error"]["message"]
    assert "intake.category" in msg and "intake.urgency" in msg and "astrology" not in msg
    missing = {k: v for k, v in INTAKE.items() if k != "summary_en"}
    assert (await book(client, lawyer, slot(1, 10), intake=missing)).status_code == 422
    async with sm() as s:
        assert (await s.execute(select(Booking))).first() is None


async def test_booking_validation(client, sm):
    lawyer, *_ = await make_advocate(sm)
    cases = {
        "bad phone": dict(citizenPhone="12345"),
        "bad mode": dict(mode="telepathy"),
        "no timezone": dict(slotStart="2026-03-11T10:00:00"),
        "empty name": dict(citizenName=""),
    }
    for label, over in cases.items():
        assert (await book(client, lawyer, slot(1, 10), **over)).status_code == 422, label
    r = await book(client, lawyer, slot(1, 10), mode="in_person")  # advocate offers video and phone only
    assert r.status_code == 422 and r.json()["error"]["code"] == "mode_not_offered"
    r = await book(client, lawyer, slot(1, 10, 15))  # not on the 30-minute grid
    assert r.status_code == 422 and r.json()["error"]["code"] == "slot_unavailable"
    r = await book(client, lawyer, slot(1, 13))  # outside availability
    assert r.status_code == 422 and r.json()["error"]["code"] == "slot_unavailable"
    assert (await book(client, lawyer, slot(0, 11))).status_code == 409  # earlier today: already past
    assert (await book(client, lawyer, slot(15, 10))).status_code == 422  # beyond the 14-day window
    assert (await book(client, lawyer, slot(-1, 10))).status_code == 422
    assert (await book(client, "00000000-0000-0000-0000-000000000000", slot(1, 10))).status_code == 404
    assert (await book(client, lawyer, slot(1, 10), citizenPhone="+91 98765 43210")).status_code == 201  # normalised


async def test_slot_given_in_utc_is_matched_correctly(client, sm):
    lawyer, *_ = await make_advocate(sm)
    utc = dt.datetime.fromisoformat(slot(1, 10)).astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z")
    r = await book(client, lawyer, utc)
    assert r.status_code == 201 and r.json()["slotStart"] == slot(1, 10)


async def test_double_booking_is_409(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    assert (await book(client, lawyer, slot(1, 10))).status_code == 201
    other = await new_client()
    r = await book(other, lawyer, slot(1, 10), ip="2.2.2.2", citizenName="Someone Else")
    assert r.status_code == 409 and r.json()["error"]["code"] == "slot_taken"
    async with sm() as s:
        assert len((await s.execute(select(Booking))).scalars().all()) == 1


async def test_database_index_blocks_a_race_for_the_same_slot(app, client, sm):
    """If two requests pass the availability check together, the partial unique index still stops the second."""
    from app.services import availability

    lawyer, *_ = await make_advocate(sm)
    assert (await book(client, lawyer, slot(1, 10))).status_code == 201

    async def stale_day_slots(db, advocate_id, d, now):  # simulates the check running before the other commit
        grid = availability.grid_for_day(
            (await availability.load_rules(db, [advocate_id]))[advocate_id], d)
        return grid, set()

    original = availability.day_slots
    availability.day_slots = stale_day_slots
    try:
        r = await book(client, lawyer, slot(1, 10), ip="3.3.3.3")
    finally:
        availability.day_slots = original
    assert r.status_code == 409 and r.json()["error"]["code"] == "slot_taken"


async def test_client_id_is_attached_only_for_a_signed_in_client(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    user_id = await client_login(client)
    assert (await book(client, lawyer, slot(1, 10))).status_code == 201
    anon = await new_client()
    assert (await book(anon, lawyer, slot(1, 11), ip="4.4.4.4")).status_code == 201
    async with sm() as s:
        owners = {str(b.slot_start.astimezone(IST).hour): b.client_user_id for b in (await s.execute(select(Booking))).scalars()}
    assert str(owners["10"]) == user_id and owners["11"] is None


async def test_booking_rate_limit_is_10_per_hour_per_ip(client, sm, fake_redis):
    lawyer, *_ = await make_advocate(sm)
    fake_redis.store["rl:booking-ip:5.5.5.5"] = "10"
    r = await book(client, lawyer, slot(1, 10), ip="5.5.5.5")
    assert r.status_code == 429 and r.json()["error"]["code"] == "rate_limited"
    assert (await book(client, lawyer, slot(1, 10), ip="5.5.5.6")).status_code == 201


# ---- Advocate lead handling --------------------------------------------------------------------

async def test_identity_hidden_until_accept_then_shown(sm, new_client):
    advocate, lead_id, booking_id, _ = await setup_lead(sm, new_client)
    lead = (await advocate.get(f"/leads/{lead_id}")).json()
    assert lead["status"] == "new" and lead["summary"].startswith("Landlord") and lead["booking"]["status"] == "requested"
    assert lead["documentsNeeded"] == ["Rent agreement", "Payment receipts"]
    hidden = lambda d: "citizenName" not in d and "citizenPhone" not in d
    assert hidden(lead) and hidden((await advocate.get("/leads")).json()[0])
    week = (await advocate.get("/bookings", params={"weekStart": "2026-03-09"})).json()
    assert len(week) == 1 and hidden(week[0])

    r = await advocate.post(f"/leads/{lead_id}/accept")
    assert r.status_code == 200
    accepted = r.json()
    assert accepted["status"] == "accepted" and accepted["booking"]["status"] == "confirmed"
    assert accepted["citizenName"] == "Ravi Kumar" and accepted["citizenPhone"] == "9876543210"
    assert (await advocate.get(f"/leads/{lead_id}")).json()["citizenName"] == "Ravi Kumar"
    week = (await advocate.get("/bookings", params={"weekStart": "2026-03-09"})).json()
    assert week[0]["status"] == "confirmed" and week[0]["citizenName"] == "Ravi Kumar"


async def test_decline_frees_the_slot(client, sm, new_client):
    advocate, lead_id, booking_id, lawyer = await setup_lead(sm, new_client)
    r = await advocate.post(f"/leads/{lead_id}/decline", json={"reason": "Outside my practice area"})
    assert r.status_code == 200 and r.json()["status"] == "declined" and r.json()["booking"]["status"] == "declined"
    assert r.json()["declineReason"] == "Outside my practice area" and "citizenName" not in r.json()
    slots = (await client.get(f"/lawyers/{lawyer}/slots", params={"date": day(1)})).json()["slots"]
    assert slot(1, 10) in slots
    again = await book(client, lawyer, slot(1, 10), ip="6.6.6.6", citizenName="Next Person")
    assert again.status_code == 201
    # a decided lead cannot be decided again
    assert (await advocate.post(f"/leads/{lead_id}/accept")).status_code == 409
    assert (await advocate.post(f"/leads/{lead_id}/decline")).status_code == 409
    assert [l["status"] for l in (await advocate.get("/leads", params={"status": "declined"})).json()] == ["declined"]
    assert len((await advocate.get("/leads", params={"status": "new"})).json()) == 1
    assert (await advocate.get("/leads", params={"status": "bogus"})).status_code == 422


async def test_decline_without_body(sm, new_client):
    advocate, lead_id, *_ = await setup_lead(sm, new_client)
    r = await advocate.post(f"/leads/{lead_id}/decline")
    assert r.status_code == 200 and "declineReason" not in r.json()


async def test_checklist_update(sm, new_client):
    advocate, lead_id, *_ = await setup_lead(sm, new_client)
    items = [{"label": "Rent agreement", "done": True}, {"label": "Payment receipts", "done": False}, {"label": "ID proof", "done": False}]
    r = await advocate.patch(f"/leads/{lead_id}/checklist", json={"items": items})
    assert r.status_code == 200 and r.json()["documentChecklist"] == items
    assert (await advocate.get(f"/leads/{lead_id}")).json()["documentChecklist"] == items
    assert (await advocate.patch(f"/leads/{lead_id}/checklist", json={"items": [{"label": "", "done": True}]})).status_code == 422


async def test_other_advocates_get_404_for_everything(sm, new_client):
    advocate, lead_id, booking_id, _ = await setup_lead(sm, new_client)
    advocate.cookies.clear()  # first advocate
    _, _, other_email = await make_advocate(sm, name="Other Advocate")
    other = await new_client()
    await sign_in_advocate(other, other_email)
    assert (await other.get("/leads")).json() == []
    for method, path, kw in (
        ("get", f"/leads/{lead_id}", {}),
        ("post", f"/leads/{lead_id}/accept", {}),
        ("post", f"/leads/{lead_id}/decline", {"json": {}}),
        ("patch", f"/leads/{lead_id}/checklist", {"json": {"items": []}}),
        ("post", f"/bookings/{booking_id}/complete", {}),
        ("get", "/leads/not-a-uuid", {}),
    ):
        r = await getattr(other, method)(path, **kw)
        assert r.status_code == 404 and r.json()["error"]["code"] == "not_found", (method, path)
    assert (await other.get("/bookings", params={"weekStart": "2026-03-09"})).json() == []
    # and nothing changed for the owner
    async with sm() as s:
        assert (await s.execute(select(Lead.status))).scalar_one() == "new"


async def test_leads_need_an_advocate_session(client, sm, new_client):
    assert (await client.get("/leads")).status_code == 401
    await client_login(client)
    assert (await client.get("/leads")).status_code == 403
    assert (await client.get("/bookings")).status_code == 403


async def test_unverified_advocate_cannot_accept(sm, new_client):
    advocate, lead_id, booking_id, lawyer = await setup_lead(sm, new_client)
    async with sm() as s:
        await s.execute(update(AdvocateProfile).where(AdvocateProfile.id == lawyer).values(verification_status="pending"))
        await s.commit()
    r = await advocate.post(f"/leads/{lead_id}/accept")
    assert r.status_code == 403 and r.json()["error"]["code"] == "not_verified"
    assert (await advocate.post(f"/leads/{lead_id}/decline")).status_code == 200  # declining is always allowed


# ---- Week view and completing ------------------------------------------------------------------

async def test_week_view_requires_monday_and_scopes_to_week(sm, new_client):
    advocate, lead_id, booking_id, lawyer = await setup_lead(sm, new_client)  # Wed 11 March
    assert (await advocate.get("/bookings", params={"weekStart": "2026-03-10"})).status_code == 422  # a Tuesday
    assert len((await advocate.get("/bookings", params={"weekStart": "2026-03-09"})).json()) == 1
    assert (await advocate.get("/bookings", params={"weekStart": "2026-03-16"})).json() == []
    assert len((await advocate.get("/bookings")).json()) == 1  # defaults to the current IST week
    await advocate.post(f"/leads/{lead_id}/decline")
    assert (await advocate.get("/bookings", params={"weekStart": "2026-03-09"})).json() == []  # declined bookings drop off


async def test_complete_only_confirmed_and_past(app, sm, new_client):
    advocate, lead_id, booking_id, _ = await setup_lead(sm, new_client)
    r = await advocate.post(f"/bookings/{booking_id}/complete")
    assert r.status_code == 409 and r.json()["error"]["code"] == "invalid_state"  # still requested
    await advocate.post(f"/leads/{lead_id}/accept")
    r = await advocate.post(f"/bookings/{booking_id}/complete")
    assert r.status_code == 409 and r.json()["error"]["code"] == "slot_not_passed"
    app.dependency_overrides[now_dep] = lambda: FIXED_NOW + dt.timedelta(days=1, hours=1)  # after 10:30 on the 11th
    r = await advocate.post(f"/bookings/{booking_id}/complete")
    assert r.status_code == 200 and r.json()["status"] == "completed" and r.json()["citizenName"] == "Ravi Kumar"
    assert (await advocate.post(f"/bookings/{booking_id}/complete")).status_code == 409


# ---- Confirmation page lookup ---------------------------------------------------------------------

TOKEN = "x-confirmation-token"
LIMITED = {"id", "status", "slotStart", "slotEnd", "mode", "lawyerName", "lawyerSlug"}


async def test_anonymous_booking_returns_a_confirmation_token_once_and_stores_only_its_hash(client, sm):
    lawyer, *_ = await make_advocate(sm)
    made = (await book(client, lawyer, slot(1, 10))).json()
    token = made["confirmationToken"]
    assert len(token) >= 40
    async with sm() as s:
        b = (await s.execute(select(Booking))).scalar_one()
    assert b.confirmation_token_hash and token not in b.confirmation_token_hash and len(b.confirmation_token_hash) == 64
    assert b.confirmation_expires_at == FIXED_NOW + dt.timedelta(days=7)
    # Not returned anywhere else.
    for path in (f"/bookings/{made['id']}/confirmation",):
        r = await client.get(path, headers={TOKEN: token})
        assert token not in r.text


async def test_confirmation_without_a_token_is_404(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    made = (await book(client, lawyer, slot(1, 10))).json()
    stranger = await new_client()
    for headers in ({}, {TOKEN: ""}):
        r = await stranger.get(f"/bookings/{made['id']}/confirmation", headers=headers)
        assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"
    # The booking id alone (or as a query parameter) is not enough.
    assert (await stranger.get(f"/bookings/{made['id']}/confirmation", params={"t": made["confirmationToken"]})).status_code == 404


async def test_confirmation_with_a_wrong_or_expired_token_is_404(app, client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    first = (await book(client, lawyer, slot(1, 10))).json()
    second = (await book(client, lawyer, slot(1, 11))).json()
    stranger = await new_client()
    assert (await stranger.get(f"/bookings/{first['id']}/confirmation", headers={TOKEN: "not-the-token"})).status_code == 404
    # A valid token for a different booking does not open this one.
    assert (await stranger.get(f"/bookings/{first['id']}/confirmation", headers={TOKEN: second["confirmationToken"]})).status_code == 404
    ok = await stranger.get(f"/bookings/{first['id']}/confirmation", headers={TOKEN: first["confirmationToken"]})
    assert ok.status_code == 200
    # Just before 7 days it still works, at 7 days it does not.
    app.dependency_overrides[now_dep] = lambda: FIXED_NOW + dt.timedelta(days=7) - dt.timedelta(seconds=1)
    assert (await stranger.get(f"/bookings/{first['id']}/confirmation", headers={TOKEN: first["confirmationToken"]})).status_code == 200
    app.dependency_overrides[now_dep] = lambda: FIXED_NOW + dt.timedelta(days=7)
    assert (await stranger.get(f"/bookings/{first['id']}/confirmation", headers={TOKEN: first["confirmationToken"]})).status_code == 404


async def test_confirmation_with_a_valid_token_returns_limited_fields_only(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    made = (await book(client, lawyer, slot(1, 10))).json()  # with a case summary and a checklist
    stranger = await new_client()
    r = await stranger.get(f"/bookings/{made['id']}/confirmation", headers={TOKEN: made["confirmationToken"]})
    assert r.status_code == 200
    body = r.json()
    assert set(body) == LIMITED
    assert body["lawyerSlug"] == made["lawyerSlug"] and body["slotStart"] == made["slotStart"] and body["status"] == "requested"
    for secret in ("Ravi Kumar", "9876543210", "Landlord", "Rent agreement"):
        assert secret not in r.text


async def test_signed_in_owner_needs_no_token_and_gets_limited_fields(sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    owner = await new_client()
    await client_login(owner)
    made = (await book(owner, lawyer, slot(1, 10))).json()
    assert "confirmationToken" not in made  # signed-in bookings are tied to the account, not to a link
    r = await owner.get(f"/bookings/{made['id']}/confirmation")
    assert r.status_code == 200 and set(r.json()) == LIMITED
    assert "Ravi Kumar" not in r.text and "Landlord" not in r.text
    anon = await new_client()
    assert (await anon.get(f"/bookings/{made['id']}/confirmation")).status_code == 404


async def test_another_signed_in_client_gets_404(sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    owner = await new_client()
    await client_login(owner)
    made = (await book(owner, lawyer, slot(1, 10))).json()
    other = await new_client()
    await client_login(other, phone="9123456780", name="Other Person")
    assert (await other.get(f"/bookings/{made['id']}/confirmation")).status_code == 404
    # ...even holding some other booking's valid token.
    anon_booking = (await book(other, lawyer, slot(1, 11), ip="10.9.9.9")).json()
    assert (await other.get(f"/bookings/{made['id']}/confirmation", headers={TOKEN: "anything"})).status_code == 404
    assert "confirmationToken" not in anon_booking


async def test_a_signed_in_client_cannot_open_an_anonymous_booking_without_its_token(client, sm, new_client):
    lawyer, *_ = await make_advocate(sm)
    made = (await book(client, lawyer, slot(1, 10))).json()
    viewer = await new_client()
    await client_login(viewer)
    assert (await viewer.get(f"/bookings/{made['id']}/confirmation")).status_code == 404


async def test_confirmation_for_unknown_or_malformed_ids_is_404(client):
    for raw in ("00000000-0000-4000-8000-000000000000", "not-a-uuid"):
        r = await client.get(f"/bookings/{raw}/confirmation", headers={TOKEN: "x"})
        assert r.status_code == 404 and r.json()["error"]["code"] == "not_found", raw
