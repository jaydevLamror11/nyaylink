from datetime import datetime
from typing import Annotated
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, PlainSerializer
from pydantic.alias_generators import to_camel

IST = ZoneInfo("Asia/Kolkata")


class CamelModel(BaseModel):
    """JSON uses camelCase (matches src/lib/api/types.ts); Python uses snake_case."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, str_strip_whitespace=True)


def _ist_iso(value: datetime) -> str:
    return value.astimezone(IST).isoformat()


# Timestamps in responses are ISO 8601 with the +05:30 offset: the product runs on Indian time.
IstDateTime = Annotated[datetime, PlainSerializer(_ist_iso, return_type=str)]
