"""Allowed values. Stored as text + CHECK constraints (not PG enums) so they are easy to migrate."""

ROLES = ("client", "advocate", "admin")
VERIFICATION_STATUSES = ("pending", "verified", "rejected")
# Intake categories: AGENTS.md section 7.
CATEGORIES = (
    "property", "family", "criminal", "consumer", "labour",
    "cyber", "business", "tenancy", "documents", "other",
)
URGENCIES = ("low", "medium", "high", "emergency")
CONSULT_MODES = ("video", "phone", "in_person")
BOOKING_STATUSES = ("requested", "confirmed", "declined", "cancelled", "completed")
LEAD_STATUSES = ("new", "accepted", "declined")
TURN_ROLES = ("user", "assistant")
EVENT_TYPES = ("consultation", "hearing", "deadline", "reminder")
EVENT_STATUSES = ("scheduled", "completed", "cancelled")


def sql_in(column: str, values: tuple[str, ...]) -> str:
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


def sql_array_of(column: str, values: tuple[str, ...]) -> str:
    return f"{column} <@ ARRAY[{', '.join(repr(v) for v in values)}]::text[]"
