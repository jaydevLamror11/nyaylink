"""SMS delivery for OTP codes.

TODO(sms): no real provider is wired up yet. When one is chosen (e.g. MSG91, Twilio, AWS SNS),
implement SmsProvider and return it from get_sms_provider(). DLT template registration is needed
for Indian SMS. Until then, with OTP_DEMO_MODE off, /auth/otp/request answers 503.
"""
from typing import Protocol

from app.core.config import Settings


class SmsProvider(Protocol):
    async def send_otp(self, phone: str, code: str) -> None:
        """Send `code` to the 10-digit Indian mobile `phone`. Raise on failure. Never log the code or number."""
        ...


def get_sms_provider(settings: Settings) -> SmsProvider | None:
    # TODO(sms): construct the real provider from settings here.
    return None
