"""Email delivery for password reset links.

TODO(email): no real provider is wired up yet. When one is chosen (e.g. Resend, AWS SES, Postmark), implement
EmailProvider and return it from get_email_provider(). Until then, in development the reset link is written to the
server console, and in production POST /auth/password/forgot answers 503.
"""
from typing import Protocol

from app.core.config import Settings


class EmailProvider(Protocol):
    async def send_password_reset(self, email: str, link: str) -> None:
        """Email the reset `link` to `email`. Raise on failure. Never log the link or the address."""
        ...


def get_email_provider(settings: Settings) -> EmailProvider | None:
    # TODO(email): construct the real provider from settings here.
    return None
