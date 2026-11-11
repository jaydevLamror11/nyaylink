"""Endpoints that come in a later step. They answer 501 so the frontend gets a clear, uniform error."""
from fastapi import APIRouter

from app.core.errors import AppError

router = APIRouter(tags=["not-implemented"])
METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"]


def _not_yet(what: str) -> AppError:
    return AppError(501, "not_implemented", f"{what} are not available yet.")


@router.api_route("/documents", methods=METHODS)
@router.api_route("/documents/{rest:path}", methods=METHODS)
async def documents(rest: str = "") -> None:
    raise _not_yet("Document upload and download")


@router.api_route("/consultations", methods=METHODS)
@router.api_route("/consultations/{rest:path}", methods=METHODS)
async def consultations(rest: str = "") -> None:
    raise _not_yet("AI consultations")
