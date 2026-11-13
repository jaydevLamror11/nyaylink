"""Slot generation. All calendar maths is done in Asia/Kolkata (no DST), stored and compared as UTC instants."""
import uuid
from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.models import AvailabilityRule, Booking
from app.schemas.base import IST

SLOT = timedelta(minutes=30)
WINDOW_DAYS = 14  # bookable from today to today + 14 days (IST)
SHOWN_DAYS = 14  # the booking panel and the directory look at today and the 13 days after it
SOON_DAYS = 7  # "available soon" (ranking) means a free slot within this many days
NOT_LIVE = ("cancelled", "declined")  # these statuses free the slot


def ist_today(now: datetime) -> date:
    return now.astimezone(IST).date()


def check_window(day: date, now: datetime) -> None:
    today = ist_today(now)
    if day < today or day > today + timedelta(days=WINDOW_DAYS):
        raise AppError(422, "date_out_of_range", f"Choose a date from today up to {WINDOW_DAYS} days ahead.")


def sunday_first_weekday(day: date) -> int:
    """availability_rules.weekday: 0 = Sunday .. 6 = Saturday."""
    return (day.weekday() + 1) % 7


def grid_for_day(rules: list[AvailabilityRule], day: date) -> list[datetime]:
    """Every 30-minute slot start the weekly rules define for `day`, ignoring bookings and the clock."""
    wd = sunday_first_weekday(day)
    slots: set[datetime] = set()
    for r in rules:
        if r.weekday != wd:
            continue
        cur = datetime.combine(day, r.start_time, IST)
        end = datetime.combine(day, r.end_time, IST)
        while cur + SLOT <= end:
            slots.add(cur)
            cur += SLOT
    return sorted(slots)


async def load_rules(db: AsyncSession, advocate_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[AvailabilityRule]]:
    out: dict[uuid.UUID, list[AvailabilityRule]] = defaultdict(list)
    if advocate_ids:
        rows = await db.execute(select(AvailabilityRule).where(AvailabilityRule.advocate_id.in_(advocate_ids)))
        for r in rows.scalars():
            out[r.advocate_id].append(r)
    return out


async def load_live_bookings(
    db: AsyncSession, advocate_ids: list[uuid.UUID], lo: datetime, hi: datetime
) -> dict[uuid.UUID, set[datetime]]:
    out: dict[uuid.UUID, set[datetime]] = defaultdict(set)
    if advocate_ids:
        rows = await db.execute(
            select(Booking.advocate_id, Booking.slot_start).where(
                Booking.advocate_id.in_(advocate_ids),
                Booking.status.notin_(NOT_LIVE),
                Booking.slot_start >= lo,
                Booking.slot_start < hi,
            )
        )
        for advocate_id, start in rows:
            out[advocate_id].add(start.astimezone(timezone.utc))
    return out


def day_range(day: date) -> tuple[datetime, datetime]:
    lo = datetime.combine(day, time.min, IST)
    return lo, lo + timedelta(days=1)


async def day_slots(db: AsyncSession, advocate_id: uuid.UUID, day: date, now: datetime) -> tuple[list[datetime], set[datetime]]:
    """(grid, taken): the day's full grid and the set of grid slots that are booked or already past."""
    rules = (await load_rules(db, [advocate_id]))[advocate_id]
    grid = grid_for_day(rules, day)
    lo, hi = day_range(day)
    booked = (await load_live_bookings(db, [advocate_id], lo, hi))[advocate_id]
    taken = {s for s in grid if s.astimezone(timezone.utc) in booked or s <= now}
    return grid, taken


async def free_slots(db: AsyncSession, advocate_id: uuid.UUID, day: date, now: datetime) -> list[datetime]:
    grid, taken = await day_slots(db, advocate_id, day, now)
    return [s for s in grid if s not in taken]


async def soonest_free_slots(
    db: AsyncSession, advocate_ids: list[uuid.UUID], now: datetime, days: int = SHOWN_DAYS
) -> dict[uuid.UUID, datetime | None]:
    """First free slot within the next `days` days (IST) for each advocate, or None."""
    today = ist_today(now)
    lo = datetime.combine(today, time.min, IST)
    hi = lo + timedelta(days=days)
    rules = await load_rules(db, advocate_ids)
    booked = await load_live_bookings(db, advocate_ids, lo, hi)
    result: dict[uuid.UUID, datetime | None] = {}
    for aid in advocate_ids:
        found = None
        for offset in range(days):
            for slot in grid_for_day(rules[aid], today + timedelta(days=offset)):
                if slot > now and slot.astimezone(timezone.utc) not in booked[aid]:
                    found = slot
                    break
            if found:
                break
        result[aid] = found
    return result


def _free_slots_by_day(
    rules: list[AvailabilityRule], booked: set[datetime], today: date, days: int, now: datetime
) -> list[tuple[date, list[datetime]]]:
    out = []
    for offset in range(days):
        day = today + timedelta(days=offset)
        out.append((day, [s for s in grid_for_day(rules, day) if s > now and s.astimezone(timezone.utc) not in booked]))
    return out


async def free_slots_by_day(
    db: AsyncSession, advocate_id: uuid.UUID, now: datetime, days: int = SHOWN_DAYS
) -> list[tuple[date, list[datetime]]]:
    """Free slots for each of the next `days` days (IST, today first): one rules query and one bookings query in all."""
    today = ist_today(now)
    lo = datetime.combine(today, time.min, IST)
    rules = (await load_rules(db, [advocate_id]))[advocate_id]
    booked = (await load_live_bookings(db, [advocate_id], lo, lo + timedelta(days=days)))[advocate_id]
    return _free_slots_by_day(rules, booked, today, days, now)


def is_soon(slot: datetime | None, now: datetime) -> datetime | None:
    """The slot if it falls within the SOON_DAYS window (what ranking counts as "available soon"), else None."""
    if slot is None:
        return None
    return slot if slot.astimezone(IST).date() < ist_today(now) + timedelta(days=SOON_DAYS) else None
