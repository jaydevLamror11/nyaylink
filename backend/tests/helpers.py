import datetime as dt
import uuid

from app.core.security import create_token, hash_password
from app.models import AdvocateProfile, AvailabilityRule, User

PASSWORD = "Secret123"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))

# Every weekday: 10:00-12:00 (4 slots) and 14:00-15:00 (2 slots).
DEFAULT_RULES = [(wd, dt.time(10), dt.time(12)) for wd in range(7)] + [(wd, dt.time(14), dt.time(15)) for wd in range(7)]

INTAKE = {
    "category": "tenancy", "urgency": "medium",
    "summary_en": "Landlord has not returned my rent deposit for four months.",
    "facts_missing": ["Was there a written agreement?"], "documents_needed": ["Rent agreement", "Payment receipts"],
    "recommended_help": "lawyer", "lawyer_specialisation": "tenancy", "language": "hi-IN", "city": "New Delhi",
}

_counter = 0


async def make_advocate(
    sm, name="Asha Verma", city="New Delhi", state="Delhi", areas=("property",), langs=("hi-IN", "en-IN"),
    years=10, status="verified", rules=DEFAULT_RULES, fee=1500, modes=("video", "phone"), created_at=None,
    email=None, enrollment="D/123/2015", bar="DL",
):
    """Insert an advocate directly (bypassing signup) and return (profile_id, user_id, email)."""
    global _counter
    _counter += 1
    email = email or f"adv{_counter}@example.com"
    async with sm() as s:
        user = User(
            role="advocate", full_name=name, email=email, phone=f"9{_counter:09d}", password_hash=hash_password(PASSWORD),
            preferred_language=langs[0],
        )
        s.add(user)
        await s.flush()
        extra = {"created_at": created_at} if created_at else {}
        profile = AdvocateProfile(
            user_id=user.id, slug=f"{name}-{city}-{_counter}".lower().replace(" ", "-"), enrollment_no=enrollment,
            bar_council_state=bar, enrollment_year=2015, verification_status=status, years_experience=years,
            city=city, state=state, specialisations=list(areas), languages=list(langs), consult_fee_inr=fee,
            consult_modes=list(modes), **extra,
        )
        s.add(profile)
        await s.flush()
        for wd, start, end in rules:
            s.add(AvailabilityRule(advocate_id=profile.id, weekday=wd, start_time=start, end_time=end, slot_minutes=30))
        await s.commit()
        return str(profile.id), str(user.id), email


async def sign_in_advocate(client, email):
    r = await client.post("/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text


def sign_in_as(client, user_id, role):
    """Set a session cookie directly (used for admin accounts, which only Google sign-in creates)."""
    client.cookies.set("nl_session", create_token({"sub": str(user_id), "role": role}, 3600))


async def make_admin(sm, email="boss@example.com"):
    async with sm() as s:
        user = User(role="admin", full_name="Boss", email=email)
        s.add(user)
        await s.commit()
        return str(user.id)


def slot(day_offset: int, hour: int, minute: int = 0) -> str:
    """ISO timestamp (IST) for FIXED_NOW's date + day_offset."""
    base = dt.date(2026, 3, 10) + dt.timedelta(days=day_offset)
    return dt.datetime(base.year, base.month, base.day, hour, minute, tzinfo=IST).isoformat()


def day(day_offset: int) -> str:
    return (dt.date(2026, 3, 10) + dt.timedelta(days=day_offset)).isoformat()


def booking_body(lawyer_id, start, **over):
    body = {
        "lawyerId": lawyer_id, "slotStart": start, "mode": "video", "citizenName": "Ravi Kumar",
        "citizenPhone": "9876543210", "consentContact": True, "consentShareSummary": True,
        "intake": INTAKE,
    }
    body.update(over)
    return body


def uid() -> str:
    return str(uuid.uuid4())


async def client_login(c, phone="9876543210", name="Ravi Kumar"):
    """Sign a client in through the demo OTP flow (creates the account on first use)."""
    assert (await c.post("/auth/otp/request", json={"phone": phone, "role": "client"})).status_code == 200
    r = await c.post("/auth/otp/verify", json={"phone": phone, "code": "123456", "role": "client", "fullName": name})
    assert r.status_code == 200, r.text
    return r.json()["session"]["userId"]
