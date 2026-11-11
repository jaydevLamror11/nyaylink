from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health() -> dict[str, str]:
    """Liveness only. Must not touch the database, Redis or storage."""
    return {"status": "ok"}
