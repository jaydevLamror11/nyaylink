import logging

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.accesslog import AccessLogMiddleware, silence_uvicorn_access_log
from app.core.config import Settings, get_settings
from app.core.errors import install_error_handlers
from app.core.http_cache import CacheControlMiddleware, SelectiveGZipMiddleware
from app.api.routes import admin, auth, bookings, documents, health, internal, shared_documents, lawyers, leads, me, stubs


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    silence_uvicorn_access_log()

    docs = settings.is_development
    app = FastAPI(
        title="NyayLink API",
        docs_url=f"{settings.api_root_path}/docs" if docs else None,
        redoc_url=None,
        openapi_url=f"{settings.api_root_path}/openapi.json" if docs else None,
    )
    app.state.settings = settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=r"https://[a-z0-9.-]+\.(replit\.dev|repl\.co)" if settings.is_development else None,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-Confirmation-Token"],
        expose_headers=["X-Total-Count", "X-Page", "X-Page-Size"],
    )
    app.add_middleware(CacheControlMiddleware, root_path=settings.api_root_path)
    app.add_middleware(SelectiveGZipMiddleware)
    app.add_middleware(AccessLogMiddleware)  # added last, so it is outermost and sees CORS preflights and errors too
    install_error_handlers(app)

    # API_ROOT_PATH lets the Replit preview proxy mount the API under a prefix
    # (e.g. /v1). In production it is empty and routes live at the root.
    root = APIRouter(prefix=settings.api_root_path)
    root.include_router(health.router)
    root.include_router(auth.router)
    root.include_router(auth.light)
    for module in (lawyers, bookings, leads, me, admin, documents, shared_documents, internal, stubs):
        root.include_router(module.router)
    app.include_router(root)
    return app


app = create_app()
