"""Reference values shared with the frontend (src/lib/constants, src/lib/languages.ts)."""
import re

# State Bar Council codes, src/lib/constants/bar-councils.ts
BAR_COUNCIL_STATES = {
    "AP": "Andhra Pradesh", "AS": "Assam", "BR": "Bihar", "CG": "Chhattisgarh", "DL": "Delhi", "GJ": "Gujarat",
    "HP": "Himachal Pradesh", "JK": "Jammu & Kashmir", "JH": "Jharkhand", "KA": "Karnataka", "KL": "Kerala",
    "MP": "Madhya Pradesh", "MH": "Maharashtra", "OR": "Odisha", "PH": "Punjab", "RJ": "Rajasthan",
    "TN": "Tamil Nadu", "TS": "Telangana", "UP": "Uttar Pradesh", "UK": "Uttarakhand", "WB": "West Bengal",
}  # the principal state of each council; advocates can edit their own state afterwards
BAR_COUNCIL_CODES = frozenset(BAR_COUNCIL_STATES)
# States / UTs an advocate of a Bar Council can practise in (the "State of practice" choice at signup).
# The first entry is the default and always equals BAR_COUNCIL_STATES[code].
BAR_COUNCIL_PRACTICE_STATES = {
    "AS": ["Assam", "Nagaland", "Meghalaya", "Manipur", "Tripura", "Mizoram", "Arunachal Pradesh"],
    "JK": ["Jammu & Kashmir", "Ladakh"],
    "MH": ["Maharashtra", "Goa"],
    "PH": ["Punjab", "Haryana", "Chandigarh"],
    "TN": ["Tamil Nadu", "Puducherry"],
}
for _code, _state in BAR_COUNCIL_STATES.items():
    BAR_COUNCIL_PRACTICE_STATES.setdefault(_code, [_state])
    assert BAR_COUNCIL_PRACTICE_STATES[_code][0] == _state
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
