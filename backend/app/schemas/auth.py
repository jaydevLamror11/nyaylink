import datetime as dt
import re
from typing import Annotated, Literal

from pydantic import AfterValidator, EmailStr, Field, field_validator, model_validator

from app.core.constants import BAR_COUNCIL_CODES, BAR_COUNCIL_PRACTICE_STATES, LANGUAGE_CODES, normalize_indian_mobile
from app.models.enums import CATEGORIES, CONSULT_MODES
from app.schemas.base import CamelModel

Phone = Annotated[str, AfterValidator(normalize_indian_mobile)]
Name = Annotated[str, Field(min_length=2, max_length=80)]
Language = Annotated[str, Field(min_length=2, max_length=16)]


def _subset(values: list[str], allowed, label: str) -> list[str]:
    bad = [v for v in values if v not in allowed]
    if bad or not values:
        raise ValueError(f"Choose valid {label}.")
    return list(dict.fromkeys(values))


class OtpRequest(CamelModel):
    phone: Phone
    role: Literal["client", "advocate"]


class OtpVerify(CamelModel):
    phone: Phone
    code: str = Field(pattern=r"^\d{6}$")
    role: Literal["client", "advocate"] = "client"
    full_name: Name | None = None
    preferred_language: Language | None = None

    @field_validator("preferred_language")
    @classmethod
    def _lang(cls, v):
        if v is not None and v not in LANGUAGE_CODES:
            raise ValueError("Unsupported language.")
        return v


class ClientSignup(CamelModel):
    name: Name
    phone: Phone
    language: Language

    @field_validator("language")
    @classmethod
    def _lang(cls, v):
        if v not in LANGUAGE_CODES:
            raise ValueError("Unsupported language.")
        return v


class AdvocateDetailsBase(CamelModel):
    name: Name
    bar_council: str
    enrollment_number: str = Field(min_length=4, max_length=30, pattern=r"^[A-Za-z0-9/-]+$")
    enrollment_year: int
    city: str = Field(min_length=2, max_length=120)
    practice_areas: list[str]
    languages: list[str]
    fee_inr: int = Field(ge=0, le=50000)
    modes: list[str]
    declaration: bool
    state: str | None = Field(default=None, max_length=120)  # state of practice; defaults from the Bar Council

    @field_validator("bar_council")
    @classmethod
    def _bar(cls, v: str) -> str:
        if v not in BAR_COUNCIL_CODES:
            raise ValueError("Choose a valid State Bar Council.")
        return v

    @field_validator("enrollment_year")
    @classmethod
    def _year(cls, v: int) -> int:
        if not 1961 <= v <= dt.date.today().year:
            raise ValueError("Enter a valid enrollment year.")
        return v

    @field_validator("practice_areas")
    @classmethod
    def _areas(cls, v):
        return _subset(v, CATEGORIES, "practice areas")

    @field_validator("languages")
    @classmethod
    def _langs(cls, v):
        return _subset(v, LANGUAGE_CODES, "languages")

    @field_validator("modes")
    @classmethod
    def _modes(cls, v):
        return _subset(v, CONSULT_MODES, "consultation modes")

    @field_validator("declaration")
    @classmethod
    def _declaration(cls, v: bool) -> bool:
        if v is not True:
            raise ValueError("The declaration must be accepted.")
        return v

    @model_validator(mode="after")
    def _state_of_practice(self):
        options = BAR_COUNCIL_PRACTICE_STATES[self.bar_council]
        if self.state is None or not self.state.strip():
            self.state = options[0]
        elif self.state.strip() not in options:
            raise ValueError(f"State of practice must be one of: {', '.join(options)}.")
        else:
            self.state = self.state.strip()
        return self


class AdvocateSignup(AdvocateDetailsBase):
    phone: Phone
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def _password(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Use at least 8 characters with a letter and a number.")
        return v


class GoogleClientComplete(CamelModel):
    onboarding_token: str = Field(min_length=20, max_length=200)
    name: Name
    language: Language

    @field_validator("language")
    @classmethod
    def _lang(cls, v):
        if v not in LANGUAGE_CODES:
            raise ValueError("Unsupported language.")
        return v


class GoogleAdvocateComplete(AdvocateDetailsBase):
    onboarding_token: str = Field(min_length=20, max_length=200)


class GoogleLinkPhone(CamelModel):
    phone: Phone
    code: str = Field(pattern=r"^\d{6}$")
    id_token: str = Field(min_length=20, max_length=4096)


class LoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPassword(CamelModel):
    email: EmailStr


class ResetPassword(CamelModel):
    token: str = Field(min_length=20, max_length=200)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def _password(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Use at least 8 characters with a letter and a number.")
        return v


class GoogleLogin(CamelModel):
    id_token: str = Field(min_length=20, max_length=4096)
    role: Literal["client", "advocate"] = "client"


class SessionOut(CamelModel):
    role: str
    user_id: str
    name: str
    verification_status: str | None = None


class OtpSent(CamelModel):
    sent: Literal[True] = True


class VerifyOtpOut(CamelModel):
    verified: Literal[True] = True
    session: SessionOut | None = None
