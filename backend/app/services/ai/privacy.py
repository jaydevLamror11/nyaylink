"""Best-effort PII minimisation before sending text to external inference services."""
import re

_PATTERNS = (
    (r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", "[EMAIL]"),
    (r"\b[A-Z]{5}[0-9]{4}[A-Z]\b", "[PAN]"),
    (r"\b[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?[0-9]{4}\b", "[AADHAAR]"),
    (r"(?<!\w)(?:\+?91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}(?!\w)", "[PHONE]"),
)


def redact(text: str) -> str:
    for pattern, replacement in _PATTERNS:
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text
