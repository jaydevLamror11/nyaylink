import datetime as dt

from sqlalchemy import select

from app.core.storage import StorageError
from app.models import Booking, Consultation, ConsultationTurn, PasswordResetToken, User
from tests.conftest import FIXED_NOW
from tests.helpers import make_advocate, slot
from tests.test_bookings_leads import book

HEADERS = {"x-cleanup-secret": "test-cleanup-secret"}
HOUR = dt.timedelta(hours=1)


async def run(client):
    r = await client.post("/internal/cleanup", headers=HEADERS)
    assert r.status_code == 200, r.text
    return r.json()


async def test_cleanup_removes_expired_consultations_with_their_audio_and_keeps_the_rest(client, sm, fake_audio):
    async with sm() as s:
        due = Consultation(language="hi-IN", delete_after=FIXED_NOW - HOUR, consent_store_audio=True)
        later = Consultation(language="hi-IN", delete_after=FIXED_NOW + HOUR, consent_store_audio=True)
        forever = Consultation(language="en-IN", delete_after=None)
        s.add_all([due, later, forever])
        await s.flush()
        s.add_all([
            ConsultationTurn(consultation_id=due.id, role="user", text="x", audio_object_key=f"audio/{due.id}/1"),
            ConsultationTurn(consultation_id=due.id, role="assistant", text="y"),
            ConsultationTurn(consultation_id=later.id, role="user", text="z", audio_object_key=f"audio/{later.id}/1"),
        ])
        await s.commit()
        due_id, later_id = due.id, later.id
    fake_audio.upload(f"audio/{due_id}/1", b"opus")
    fake_audio.upload(f"audio/{later_id}/1", b"opus")

    out = await run(client)
    assert out["consultationsDeleted"] == 1 and out["consultationAudioDeleted"] == 1
    assert fake_audio.keys() == [f"audio/{later_id}/1"]
    async with sm() as s:
        left = {c.language for c in (await s.execute(select(Consultation))).scalars()}
        turns = (await s.execute(select(ConsultationTurn))).scalars().all()
    assert left == {"hi-IN", "en-IN"} and len(turns) == 1
    again = await run(client)  # idempotent
    assert again["consultationsDeleted"] == 0 and again["consultationAudioDeleted"] == 0


async def test_cleanup_keeps_a_consultation_whose_audio_could_not_be_deleted(client, sm, fake_audio):
    async with sm() as s:
        c = Consultation(language="hi-IN", delete_after=FIXED_NOW - HOUR)
        s.add(c)
        await s.flush()
        s.add(ConsultationTurn(consultation_id=c.id, role="user", text="x", audio_object_key="audio/a/1"))
        await s.commit()
    fake_audio.upload("audio/a/1", b"opus")
    fake_audio.fail_on = {"delete_object"}
    assert (await run(client))["consultationsDeleted"] == 0
    async with sm() as s:
        assert len((await s.execute(select(Consultation))).scalars().all()) == 1  # kept, so the audio is not orphaned
    fake_audio.fail_on = set()
    assert (await run(client))["consultationsDeleted"] == 1 and fake_audio.keys() == []


async def test_cleanup_removes_only_expired_password_reset_tokens(client, sm):
    async with sm() as s:
        user = User(role="advocate", full_name="A", email="a@example.com", phone="9000000001")
        s.add(user)
        await s.flush()
        s.add_all([
            PasswordResetToken(user_id=user.id, token_hash="a" * 64, expires_at=FIXED_NOW - HOUR),
            PasswordResetToken(user_id=user.id, token_hash="b" * 64, expires_at=FIXED_NOW + HOUR),
        ])
        await s.commit()
    assert (await run(client))["passwordResetTokensDeleted"] == 1
    async with sm() as s:
        assert [t.token_hash[0] for t in (await s.execute(select(PasswordResetToken))).scalars()] == ["b"]
    assert (await run(client))["passwordResetTokensDeleted"] == 0


async def test_cleanup_clears_expired_confirmation_tokens_but_keeps_the_booking(client, sm):
    lawyer, *_ = await make_advocate(sm)
    old = (await book(client, lawyer, slot(1, 10))).json()
    fresh = (await book(client, lawyer, slot(1, 11))).json()
    async with sm() as s:
        b = (await s.execute(select(Booking).where(Booking.id == old["id"]))).scalar_one()
        b.confirmation_expires_at = FIXED_NOW - HOUR
        await s.commit()
    assert (await run(client))["confirmationTokensCleared"] == 1
    async with sm() as s:
        rows = {str(b.id): b for b in (await s.execute(select(Booking))).scalars()}
    assert rows[old["id"]].confirmation_token_hash is None and rows[old["id"]].confirmation_expires_at is None
    assert rows[fresh["id"]].confirmation_token_hash is not None
    assert (await run(client))["confirmationTokensCleared"] == 0
    # The cleared link is dead, the booking itself is untouched.
    r = await client.get(f"/bookings/{old['id']}/confirmation", headers={"x-confirmation-token": old["confirmationToken"]})
    assert r.status_code == 404 and rows[old["id"]].status == "requested"


async def test_cleanup_answers_counts_only(client):
    out = await run(client)
    assert set(out) == {
        "pendingRowsDeleted", "orphanObjectsDeleted", "consultationsDeleted", "consultationAudioDeleted",
        "passwordResetTokensDeleted", "confirmationTokensCleared",
    }
    assert all(isinstance(v, int) for v in out.values())
