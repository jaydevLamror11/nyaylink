"""Insert 20 fictional sample advocates (the first five match the frontend mock seed) into a DEVELOPMENT database.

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
    # --- 15 more (dev only): every practice area at least twice, all 12 languages, and four Hindi-speaking
    # property advocates in or near Kanpur and Lucknow.
    dict(name="Suresh Chandra Mishra", city="Kanpur", state="Uttar Pradesh", bar="UP", enrol="UP/3317/2004", year=2004,
         areas=["property", "documents"], langs=["hi-IN", "en-IN"], fee=1200,
         modes=["phone", "in_person"], courts=["Allahabad High Court", "Kanpur Nagar District Court"]),
    dict(name="Pooja Awasthi", city="Lucknow", state="Uttar Pradesh", bar="UP", enrol="UP/5120/2012", year=2012,
         areas=["property", "tenancy"], langs=["hi-IN", "en-IN", "ur-IN"], fee=1500,
         modes=["video", "in_person"], courts=["Allahabad High Court, Lucknow Bench"]),
    dict(name="Arvind Kumar Dixit", city="Unnao", state="Uttar Pradesh", bar="UP", enrol="UP/7782/2009", year=2009,
         areas=["property", "family"], langs=["hi-IN"], fee=800,
         modes=["phone", "in_person"], courts=["Unnao District Court"]),
    dict(name="Nilofar Siddiqui", city="Lucknow", state="Uttar Pradesh", bar="UP", enrol="UP/9014/2015", year=2015,
         areas=["property", "criminal"], langs=["hi-IN", "ur-IN", "en-IN"], fee=1000,
         modes=["phone", "video"], courts=["Lucknow District Court"]),
    dict(name="Prakash Patil", city="Pune", state="Maharashtra", bar="MH", enrol="MAH/2210/2007", year=2007,
         areas=["criminal", "labour"], langs=["mr-IN", "hi-IN", "en-IN"], fee=2000,
         modes=["video", "in_person"], courts=["Bombay High Court", "Pune District Court"]),
    dict(name="Smita Kulkarni", city="Mumbai", state="Maharashtra", bar="MH", enrol="MAH/4471/2011", year=2011,
         areas=["business", "cyber"], langs=["mr-IN", "en-IN", "hi-IN"], fee=3500,
         modes=["video", "phone"], courts=["Bombay High Court"]),
    dict(name="Hardik Patel", city="Ahmedabad", state="Gujarat", bar="GJ", enrol="G/1893/2013", year=2013,
         areas=["business", "consumer", "documents"], langs=["gu-IN", "hi-IN", "en-IN"], fee=1800,
         modes=["video", "in_person"], courts=["Gujarat High Court"]),
    dict(name="Kavitha Gowda", city="Bengaluru", state="Karnataka", bar="KA", enrol="KAR/3066/2014", year=2014,
         areas=["cyber", "labour", "other"], langs=["kn-IN", "en-IN", "ta-IN"], fee=2200,
         modes=["video", "phone"], courts=["Karnataka High Court"]),
    dict(name="Thomas Mathew", city="Kochi", state="Kerala", bar="KL", enrol="K/812/2005", year=2005,
         areas=["family", "property"], langs=["ml-IN", "en-IN", "ta-IN"], fee=1700,
         modes=["phone", "in_person"], courts=["Kerala High Court"]),
    dict(name="Sasmita Panda", city="Bhubaneswar", state="Odisha", bar="OR", enrol="O/1544/2010", year=2010,
         areas=["criminal", "consumer"], langs=["or-IN", "hi-IN", "en-IN"], fee=1100,
         modes=["video", "in_person"], courts=["Orissa High Court"]),
    dict(name="Gurpreet Kaur", city="Ludhiana", state="Punjab", bar="PH", enrol="P/2987/2012", year=2012,
         areas=["family", "criminal"], langs=["pa-IN", "hi-IN", "en-IN"], fee=1300,
         modes=["phone", "video"], courts=["Punjab and Haryana High Court", "Ludhiana District Court"]),
    dict(name="Imran Qureshi", city="Hyderabad", state="Telangana", bar="TS", enrol="TS/2203/2009", year=2009,
         areas=["tenancy", "documents", "other"], langs=["ur-IN", "te-IN", "en-IN"], fee=1000,
         modes=["phone", "in_person"], courts=["Telangana High Court"]),
    dict(name="Debashish Roy", city="Kolkata", state="West Bengal", bar="WB", enrol="WB/4120/2008", year=2008,
         areas=["labour", "business"], langs=["bn-IN", "en-IN", "hi-IN"], fee=1600,
         modes=["video", "in_person"], courts=["Calcutta High Court"]),
    dict(name="Lakshmi Narayanan", city="Coimbatore", state="Tamil Nadu", bar="TN", enrol="MS/3390/2016", year=2016,
         areas=["consumer", "documents", "other"], langs=["ta-IN", "en-IN"], fee=900,
         modes=["phone", "video"], courts=["Madras High Court, Coimbatore"]),
    dict(name="Rekha Meena", city="Jaipur", state="Rajasthan", bar="RJ", enrol="R/1175/2011", year=2011,
         areas=["family", "labour", "tenancy"], langs=["hi-IN", "en-IN"], fee=1400,
         modes=["video", "phone", "in_person"], courts=["Rajasthan High Court"]),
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
