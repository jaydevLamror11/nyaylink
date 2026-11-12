from sqlalchemy import select

from app.models import AdvocateProfile
from tests.helpers import (
    INTAKE, booking_body, client_login, day, make_admin, make_advocate, sign_in_advocate, sign_in_as, slot,
)
from tests.test_bookings_leads import book, setup_lead


# ---- Advocate profile ---------------------------------------------------------------------------

async def test_profile_get_and_factual_patch(client, sm):
    lawyer, _, email = await make_advocate(sm)
    await sign_in_advocate(client, email)
    p = (await client.get("/me/profile")).json()
    assert p["id"] == lawyer and p["email"] == email and p["phone"] and p["verificationStatus"] == "verified"
    r = await client.patch("/me/profile", json={
        "name": "Asha V. Verma", "city": "Gurugram", "state": "Haryana", "feeInr": 2000, "practiceAreas": ["family", "property"],
        "languages": ["en-IN"], "modes": ["phone"], "courts": ["Delhi High Court"], "bio": "Practising since 2015.",
        "education": "LL.B., Delhi University",
    })
    assert r.status_code == 200
    p = r.json()
    assert (p["name"], p["city"], p["feeInr"], p["practiceAreas"], p["courts"]) == ("Asha V. Verma", "Gurugram", 2000, ["family", "property"], ["Delhi High Court"])
    assert p["verificationStatus"] == "verified"  # factual edits keep verification
    assert [x["name"] for x in (await client.get("/lawyers")).json()] == ["Asha V. Verma"]
    for bad in ({"practiceAreas": ["nonsense"]}, {"feeInr": -5}, {"modes": []}, {"barCouncil": "XX"}, {"bio": "x" * 1501}):
        assert (await client.patch("/me/profile", json=bad)).status_code == 422, bad
    # email, phone and verification status are not editable here
    await client.patch("/me/profile", json={"email": "evil@example.com", "verificationStatus": "verified", "phone": "9000000000"})
    p = (await client.get("/me/profile")).json()
    assert p["email"] == email and p["phone"] != "9000000000"


async def test_changing_enrollment_details_resets_to_pending(client, sm):
    lawyer, _, email = await make_advocate(sm, enrollment="D/123/2015", bar="DL")
    await sign_in_advocate(client, email)
    # same values: nothing changes
    await client.patch("/me/profile", json={"enrollmentNumber": "d/123/2015", "barCouncil": "DL"})
    assert (await client.get("/me/profile")).json()["verificationStatus"] == "verified"
    assert len((await client.get("/lawyers")).json()) == 1

    r = await client.patch("/me/profile", json={"enrollmentNumber": "D/999/2015"})
    assert r.json()["verificationStatus"] == "pending" and r.json()["enrollmentNumber"] == "D/999/2015"
    assert (await client.get("/lawyers")).json() == []  # hidden again until re-verified

    async with sm() as s:  # verified once more, then the Bar Council changes
        (await s.get(AdvocateProfile, __import__("uuid").UUID(lawyer))).verification_status = "verified"
        await s.commit()
    r = await client.patch("/me/profile", json={"barCouncil": "HP"})
    assert r.json()["verificationStatus"] == "pending" and r.json()["barCouncil"] == "HP"


async def test_rejected_advocate_resubmitting_goes_back_to_pending(client, sm):
    lawyer, _, email = await make_advocate(sm, status="rejected")
    async with sm() as s:
        (await s.get(AdvocateProfile, __import__("uuid").UUID(lawyer))).rejection_reason = "Certificate unreadable"
        await s.commit()
    await sign_in_advocate(client, email)
    assert (await client.get("/me/profile")).json()["rejectionReason"] == "Certificate unreadable"
    r = await client.patch("/me/profile", json={"enrollmentNumber": "D/555/2015"})
    assert r.json()["verificationStatus"] == "pending" and "rejectionReason" not in r.json()


async def test_pending_advocate_can_log_in_and_edit_but_stays_hidden(client, sm):
    lawyer, _, email = await make_advocate(sm, status="pending")
    await sign_in_advocate(client, email)
    assert (await client.get("/auth/session")).json()["verificationStatus"] == "pending"
    assert (await client.patch("/me/profile", json={"bio": "Updated."})).status_code == 200
    assert (await client.put("/me/availability", json={"rules": []})).status_code == 200
    assert (await client.get("/leads")).status_code == 200
    assert (await client.get("/lawyers")).json() == []


async def test_client_profile_and_roles(client, sm):
    assert (await client.get("/me/profile")).status_code == 401
    uid = await client_login(client, name="Ravi Kumar")
    p = (await client.get("/me/profile")).json()
    assert p["id"] == uid and p["name"] == "Ravi Kumar" and p["phone"] == "9876543210" and "email" not in p
    assert (await client.patch("/me/profile", json={"bio": "x"})).status_code == 403
    assert (await client.get("/me/availability")).status_code == 403


# ---- Availability ---------------------------------------------------------------------------------

async def test_availability_roundtrip_and_effect_on_slots(client, sm, new_client):
    lawyer, _, email = await make_advocate(sm, rules=[])
    await sign_in_advocate(client, email)
    assert (await client.get("/me/availability")).json() == {"rules": []}
    rules = [{"weekday": 3, "startTime": "09:00", "endTime": "10:00"}, {"weekday": 3, "startTime": "10:00", "endTime": "11:30"}]
    r = await client.put("/me/availability", json={"rules": rules})
    assert r.status_code == 200 and r.json()["rules"] == rules  # touching windows are fine
    public = await new_client()
    slots = (await public.get(f"/lawyers/{lawyer}/slots", params={"date": day(1)})).json()["slots"]  # Wednesday 11 March = weekday 3
    assert [s[11:16] for s in slots] == ["09:00", "09:30", "10:00", "10:30", "11:00"]
    assert (await public.get(f"/lawyers/{lawyer}/slots", params={"date": day(2)})).json()["slots"] == []
    # replace, not merge
    await client.put("/me/availability", json={"rules": [rules[0]]})
    assert (await client.get("/me/availability")).json()["rules"] == [rules[0]]


async def test_availability_validation(client, sm):
    _, _, email = await make_advocate(sm)
    await sign_in_advocate(client, email)
    bad_sets = {
        "overlap": [{"weekday": 1, "startTime": "09:00", "endTime": "11:00"}, {"weekday": 1, "startTime": "10:30", "endTime": "12:00"}],
        "start after end": [{"weekday": 1, "startTime": "12:00", "endTime": "10:00"}],
        "start equals end": [{"weekday": 1, "startTime": "10:00", "endTime": "10:00"}],
        "not 30-minute aligned": [{"weekday": 1, "startTime": "09:15", "endTime": "10:00"}],
        "bad weekday": [{"weekday": 7, "startTime": "09:00", "endTime": "10:00"}],
        "bad format": [{"weekday": 1, "startTime": "9am", "endTime": "10:00"}],
    }
    for label, rules in bad_sets.items():
        assert (await client.put("/me/availability", json={"rules": rules})).status_code == 422, label
    # nothing was changed by the failed attempts
    assert len((await client.get("/me/availability")).json()["rules"]) == 14
    same_day_ok = [{"weekday": 1, "startTime": "09:00", "endTime": "10:00"}, {"weekday": 2, "startTime": "09:30", "endTime": "10:30"}]
    assert (await client.put("/me/availability", json={"rules": same_day_ok})).status_code == 200


async def test_availability_is_per_advocate(client, sm, new_client):
    _, _, e1 = await make_advocate(sm, name="First", rules=[])
    _, _, e2 = await make_advocate(sm, name="Second")
    a, b = client, await new_client()
    await sign_in_advocate(a, e1)
    await sign_in_advocate(b, e2)
    assert (await a.get("/me/availability")).json() == {"rules": []}
    assert len((await b.get("/me/availability")).json()["rules"]) == 14


# ---- Client bookings -----------------------------------------------------------------------------

async def test_client_sees_only_their_own_bookings(client, sm, new_client):
    lawyer, _, email = await make_advocate(sm, name="Ananya Sharma")
    alice, bob, anon = client, await new_client(), await new_client()
    await client_login(alice, "9876500001", "Alice A")
    await client_login(bob, "9876500002", "Bob B")
    assert (await book(alice, lawyer, slot(1, 10))).status_code == 201
    assert (await book(alice, lawyer, slot(1, 11), consentShareSummary=False)).status_code == 201
    assert (await book(bob, lawyer, slot(1, 14))).status_code == 201
    assert (await book(anon, lawyer, slot(1, 15 - 1, 30))).status_code == 201  # signed out: belongs to nobody

    mine = (await alice.get("/me/bookings")).json()
    assert len(mine) == 2
    assert {m["slotStart"][11:16] for m in mine} == {"10:00", "11:00"}
    first = next(m for m in mine if m["slotStart"][11:16] == "10:00")
    assert first["advocateName"] == "Ananya Sharma" and first["advocateSlug"].startswith("ananya-sharma")
    assert first["status"] == "requested" and first["intake"]["summary"].startswith("Landlord")
    assert first["intake"]["documentsNeeded"] == ["Rent agreement", "Payment receipts"]
    assert first["intake"]["documentChecklist"] == [{"label": "Rent agreement", "done": False}, {"label": "Payment receipts", "done": False}]
    assert "intake" not in next(m for m in mine if m["slotStart"][11:16] == "11:00")  # no consent, no intake
    assert "citizenPhone" not in str(mine)
    assert first["leadId"] and "declineReason" not in first
    assert len((await bob.get("/me/bookings")).json()) == 1

    # status follows the advocate's decision
    adv = await new_client()
    await sign_in_advocate(adv, email)
    lead_id = next(l["id"] for l in (await adv.get("/leads")).json() if l["booking"]["slotStart"][11:16] == "10:00" and l["id"])
    await adv.post(f"/leads/{lead_id}/accept")
    assert {m["status"] for m in (await alice.get("/me/bookings")).json()} == {"confirmed", "requested"}
    other = next(l["id"] for l in (await adv.get("/leads")).json() if l["booking"]["slotStart"][11:16] == "11:00")
    await adv.post(f"/leads/{other}/decline", json={"reason": "Not my area"})
    declined = next(m for m in (await alice.get("/me/bookings")).json() if m["status"] == "declined")
    assert declined["declineReason"] == "Not my area"


async def test_me_bookings_requires_a_client(client, sm, new_client):
    assert (await client.get("/me/bookings")).status_code == 401
    _, _, email = await make_advocate(sm)
    await sign_in_advocate(client, email)
    assert (await client.get("/me/bookings")).status_code == 403


# ---- Admin ------------------------------------------------------------------------------------------

async def test_admin_routes_block_non_admins(client, sm, new_client):
    pending, *_ = await make_advocate(sm, status="pending")
    paths = [("get", "/admin/advocates"), ("post", f"/admin/advocates/{pending}/verify"), ("post", f"/admin/advocates/{pending}/reject")]
    for method, path in paths:  # signed out
        assert (await getattr(client, method)(path, **({"json": {"reason": "no"}} if "reject" in path else {}))).status_code == 401
    await client_login(client)
    for method, path in paths:
        assert (await getattr(client, method)(path, **({"json": {"reason": "nope"}} if "reject" in path else {}))).status_code == 403
    adv = await new_client()
    _, _, email = await make_advocate(sm, name="Other", email="other@example.com")
    await sign_in_advocate(adv, email)
    assert (await adv.get("/admin/advocates")).status_code == 403
    # an admin account whose email is no longer allow-listed is blocked as well
    uid = await make_admin(sm, email="former-admin@example.com")
    ex = await new_client()
    sign_in_as(ex, uid, "admin")
    assert (await ex.get("/admin/advocates")).status_code == 403
    async with sm() as s:
        assert (await s.get(AdvocateProfile, __import__("uuid").UUID(pending))).verification_status == "pending"


async def test_admin_lists_verifies_and_rejects(client, sm, new_client):
    p1, *_ = await make_advocate(sm, name="Pending One", status="pending")
    p2, *_ = await make_advocate(sm, name="Pending Two", status="pending")
    await make_advocate(sm, name="Already Verified")
    admin = await new_client()
    sign_in_as(admin, await make_admin(sm), "admin")

    everyone = (await admin.get("/admin/advocates")).json()
    assert len(everyone) == 3
    pending = (await admin.get("/admin/advocates", params={"status": "pending"})).json()
    assert {a["name"] for a in pending} == {"Pending One", "Pending Two"}
    assert pending[0]["email"] and pending[0]["enrollmentNumber"] and pending[0]["verificationStatus"] == "pending"
    assert (await admin.get("/admin/advocates", params={"status": "bogus"})).status_code == 422

    assert [a["name"] for a in (await client.get("/lawyers")).json()] == ["Already Verified"]
    r = await admin.post(f"/admin/advocates/{p1}/verify")
    assert r.status_code == 200 and r.json()["verificationStatus"] == "verified"
    assert {a["name"] for a in (await client.get("/lawyers")).json()} == {"Already Verified", "Pending One"}

    assert (await admin.post(f"/admin/advocates/{p2}/reject", json={})).status_code == 422  # reason is required
    assert (await admin.post(f"/admin/advocates/{p2}/reject", json={"reason": "  "})).status_code == 422
    r = await admin.post(f"/admin/advocates/{p2}/reject", json={"reason": "Enrollment number not found on the roll"})
    assert r.status_code == 200 and r.json()["verificationStatus"] == "rejected"
    async with sm() as s:
        assert (await s.get(AdvocateProfile, __import__("uuid").UUID(p2))).rejection_reason == "Enrollment number not found on the roll"
    assert {a["name"] for a in (await client.get("/lawyers")).json()} == {"Already Verified", "Pending One"}

    # verifying later clears the reason
    await admin.post(f"/admin/advocates/{p2}/verify")
    async with sm() as s:
        assert (await s.get(AdvocateProfile, __import__("uuid").UUID(p2))).rejection_reason is None
    assert (await admin.post(f"/admin/advocates/{__import__('uuid').uuid4()}/verify")).status_code == 404
    assert (await admin.post("/admin/advocates/not-a-uuid/verify")).status_code == 404


# ---- Calendar events -------------------------------------------------------------------------------

EVENT = {"type": "hearing", "title": "Bail application", "start": "2026-03-12T10:30:00+05:30", "durationMin": 60,
         "allDay": False, "location": "Sessions Court", "status": "scheduled"}


async def test_events_crud_scoped_to_the_signed_in_user(client, sm, new_client):
    assert (await client.get("/me/events")).status_code == 401
    _, _, email = await make_advocate(sm)
    await sign_in_advocate(client, email)
    r = await client.post("/me/events", json=EVENT)
    assert r.status_code == 201
    event = r.json()
    assert event["id"] and event["createdAt"] and event["start"] == "2026-03-12T10:30:00+05:30" and "notes" not in event
    r = await client.post("/me/events/bulk", json=[{**EVENT, "title": "A", "start": "2026-03-13T00:00:00+05:30", "allDay": True, "durationMin": 0, "type": "deadline"},
                                                    {**EVENT, "title": "B", "start": "2026-03-12T11:00:00+05:30", "sample": True}])
    assert r.status_code == 201 and [e["title"] for e in r.json()] == ["A", "B"] and r.json()[1]["sample"] is True
    assert [e["title"] for e in (await client.get("/me/events")).json()] == ["Bail application", "B", "A"]  # by start time

    r = await client.patch(f"/me/events/{event['id']}", json={"status": "completed", "notes": "Adjourned", "location": None})
    assert r.status_code == 200 and r.json()["status"] == "completed" and r.json()["notes"] == "Adjourned" and "location" not in r.json()
    assert r.json()["title"] == "Bail application"

    other = await new_client()
    await client_login(other)
    assert (await other.get("/me/events")).json() == []  # another user sees nothing
    assert (await other.patch(f"/me/events/{event['id']}", json={"title": "hacked"})).status_code == 404
    assert (await other.delete(f"/me/events/{event['id']}")).status_code == 404
    assert (await other.post("/me/events", json={**EVENT, "title": "Client note"})).status_code == 201  # clients have calendars too

    assert (await client.delete(f"/me/events/{event['id']}")).status_code == 204
    assert (await client.delete(f"/me/events/{event['id']}")).status_code == 404
    assert (await client.patch("/me/events/not-a-uuid", json={})).status_code == 404


async def test_event_validation(client, sm):
    await client_login(client)
    for bad in ({"type": "party"}, {"title": ""}, {"start": "2026-03-12T10:30:00"}, {"durationMin": -1}, {"status": "maybe"}):
        assert (await client.post("/me/events", json={**EVENT, **bad})).status_code == 422, bad


# ---- Not implemented yet ----------------------------------------------------------------------------

async def test_consultations_are_501(client):
    await client_login(client)
    for method, path in (("post", "/consultations"), ("get", "/consultations/abc")):
        r = await getattr(client, method)(path)
        assert r.status_code == 501 and r.json()["error"]["code"] == "not_implemented", (method, path)
        assert "not available yet" in r.json()["error"]["message"]
