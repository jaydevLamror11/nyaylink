"""Insert the fictional sample advocates (same data as the frontend mock seed) into a DEVELOPMENT database.

Refuses to run unless ENVIRONMENT=development is set explicitly. Safe to re-run:
advocates that already exist (by slug) are skipped.

Run from /backend:  ENVIRONMENT=development python -m scripts.seed_dev
"""
import asyncio
import datetime as dt
import os
import re
import sys

from sqlalchemy import select

from app.core.db import get_engine, get_sessionmaker
from app.models import AdvocateProfile, AvailabilityRule, User

FEE_NOTE = "Indicative fee. The final fee is agreed with the advocate."

# Mirrors src/lib/api/seed.ts. Fictional people; development only, never production.
SAMPLE_ADVOCATES = [
    dict(name="Ananya Sharma", city="New Delhi", state="Delhi", bar="DL", enrol="D/1482/2010", year=2010,
         areas=["property", "tenancy", "business"], langs=["hi-IN", "en-IN", "pa-IN"], fee=2500,
         modes=["video", "in_person"], courts=["Delhi High Court", "Delhi District Courts"]),
    dict(name="Rajeshwar Rao", city="Hyderabad", state="Telangana", bar="TS", enrol="TS/891/2006", year=2006,
         areas=["business", "consumer"], langs=["te-IN", "hi-IN", "en-IN"], fee=1800,
         modes=["phone", "in_person"], courts=["Telangana High Court"]),
    dict(name="Meenakshi Sundaram", city="Chennai", state="Tamil Nadu", bar="TN", enrol="MS/2041/2013", year=2013,
         areas=["family", "labour", "consumer"], langs=["ta-IN", "en-IN", "hi-IN"], fee=1500,
         modes=["video", "in_person"], courts=["Madras High Court"]),
    dict(name="Vikramjit Singh Bhasin", city="Chandigarh", state="Chandigarh", bar="PH", enrol="PH/1129/2008", year=2008,
         areas=["criminal", "cyber"], langs=["pa-IN", "hi-IN", "en-IN", "ur-IN"], fee=3000,
         modes=["video", "in_person"], courts=["Punjab and Haryana High Court"]),
    dict(name="Farzana Begum", city="Kolkata", state="West Bengal", bar="WB", enrol="WB/655/2016", year=2016,
         areas=["family", "documents", "tenancy"], langs=["bn-IN", "ur-IN", "en-IN"], fee=900,
         modes=["phone", "video"], courts=["Calcutta High Court"]),
]

TODAY_YEAR = dt.date.today().year


def slugify(name: str, city: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", f"{name} {city}".lower()).strip("-")


def availability_for(index: int) -> list[tuple[int, dt.time, dt.time]]:
    """Mon-Fri 10:00-13:00 and 15:00-18:00 (weekday 0 = Sunday); every other advocate also Saturday morning."""
    rules = []
    for weekday in range(1, 6):
        rules.append((weekday, dt.time(10, 0), dt.time(13, 0)))
        rules.append((weekday, dt.time(15, 0), dt.time(18, 0)))
    if index % 2 == 0:
        rules.append((6, dt.time(10, 0), dt.time(13, 0)))
    return rules


async def main() -> int:
    if os.environ.get("ENVIRONMENT") != "development":
        print("Refusing to seed: set ENVIRONMENT=development explicitly. Sample advocates must never reach production.")
        return 1

    created = skipped = 0
    async with get_sessionmaker()() as session:
        for i, a in enumerate(SAMPLE_ADVOCATES):
            slug = slugify(a["name"], a["city"])
            if (await session.execute(select(AdvocateProfile.id).where(AdvocateProfile.slug == slug))).first():
                skipped += 1
                continue
            user = User(role="advocate", full_name=a["name"], preferred_language=a["langs"][0])
            session.add(user)
            await session.flush()
            profile = AdvocateProfile(
                user_id=user.id, slug=slug, enrollment_no=a["enrol"], bar_council_state=a["bar"],
                enrollment_year=a["year"], verification_status="verified",
                years_experience=TODAY_YEAR - a["year"], city=a["city"], state=a["state"], courts=a["courts"],
                specialisations=a["areas"], languages=a["langs"], consult_fee_inr=a["fee"], fee_notes=FEE_NOTE,
                consult_modes=a["modes"],
            )
            session.add(profile)
            await session.flush()
            for weekday, start, end in availability_for(i):
                session.add(AvailabilityRule(advocate_id=profile.id, weekday=weekday, start_time=start,
                                             end_time=end, slot_minutes=30))
            created += 1
        await session.commit()
    await get_engine().dispose()
    print(f"Seed done: {created} advocates created, {skipped} already present.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
