"""Minimal access log: method, path (never the query string), status and duration.

Replaces uvicorn's access log, which records the full request target including the query string
(for example `/lawyers?query=...`). Nothing else about the request is logged: no headers, no body, no client IP.
"""
import logging
import time

from starlette.types import ASGIApp, Message, Receive, Scope, Send

log = logging.getLogger("nyaylink.access")

# A request slower than this is logged as a WARNING (still only method, path, status and duration).
SLOW_REQUEST_MS = 500


def silence_uvicorn_access_log() -> None:
    """Belt and braces: even if the server is started without --no-access-log, uvicorn's own access line is dropped."""
    logger = logging.getLogger("uvicorn.access")
    logger.handlers.clear()
    logger.propagate = False
    logger.disabled = True


class AccessLogMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        start = time.perf_counter()
        status = 500  # what the client sees if the app raises before responding

        async def send_wrapper(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        finally:
            ms = (time.perf_counter() - start) * 1000
            # scope["path"] has no query string; it is the decoded path, which holds ids and slugs only.
            if ms >= SLOW_REQUEST_MS:
                log.warning("slow request: %s %s %d %.0fms", scope["method"], scope["path"], status, ms)
            else:
                log.info("%s %s %d %.0fms", scope["method"], scope["path"], status, ms)
