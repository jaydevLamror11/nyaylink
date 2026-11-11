"""Reference values shared with the frontend (src/lib/constants, src/lib/languages.ts)."""
import re

# State Bar Council codes, src/lib/constants/bar-councils.ts
BAR_COUNCIL_CODES = frozenset(
    "AP AS BR CG DL GJ HP JK JH KA KL MP MH OR PH RJ TN TS UP UK WB".split()
)
# Supported languages, AGENTS.md section 7
LANGUAGE_CODES = frozenset(
    "en-IN hi-IN bn-IN ta-IN te-IN mr-IN gu-IN kn-IN ml-IN pa-IN or-IN ur-IN".split()
)

_MOBILE = re.compile(r"^[6-9]\d{9}$")


def normalize_indian_mobile(raw: str) -> str:
    """Return the 10-digit mobile number, or raise ValueError. Accepts +91 / 91 / 0 prefixes."""
    digits = re.sub(r"[\s\-()]", "", raw or "")
    if digits.startswith("+91"):
        digits = digits[3:]
    elif len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if not _MOBILE.match(digits):
        raise ValueError("Enter a valid 10-digit Indian mobile number.")
    return digits
