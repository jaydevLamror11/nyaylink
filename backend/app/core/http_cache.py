"""Response compression and Cache-Control headers.

- GZip for responses over 1 KB (not for file downloads, which are already compressed or incompressible).
- The public directory (GET /lawyers, /lawyers/cities, /lawyers/{slug}) may be cached briefly by browsers and the CDN.
- Everything else, including every authenticated route and every error, is `private, no-store`.
"""
from starlette.datastructures import MutableHeaders
from starlette.middleware.gzip import GZipMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

PUBLIC_DIRECTORY = "public, max-age=30, stale-while-revalidate=120"
PUBLIC_CITIES = "public, max-age=300, stale-while-revalidate=600"
PRIVATE = "private, no-store"

GZIP_MIN_BYTES = 1000


def cache_policy(path: str, root_path: str = "") -> str:
    """The Cache-Control value for a successful GET at `path` (root_path is the optional API prefix)."""
    if root_path and path.startswith(root_path):
        path = path[len(root_path):]
    parts = [p for p in path.split("/") if p]
    if parts[:1] == ["lawyers"]:
        if len(parts) == 1:
            return PUBLIC_DIRECTORY
        if len(parts) == 2:
            return PUBLIC_CITIES if parts[1] == "cities" else PUBLIC_DIRECTORY
    return PRIVATE


class CacheControlMiddleware:
    """Sets Cache-Control unless the route already chose one. Only 200 GETs of the public directory are cacheable."""

    def __init__(self, app: ASGIApp, root_path: str = "") -> None:
        self.app = app
        self.root_path = root_path

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        method, path = scope["method"], scope["path"]

        async def send_wrapper(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                if "cache-control" not in headers:
                    ok = method == "GET" and message["status"] == 200
                    headers["Cache-Control"] = cache_policy(path, self.root_path) if ok else PRIVATE
            await send(message)

        await self.app(scope, receive, send_wrapper)


class SelectiveGZipMiddleware:
    """GZip for JSON and text over GZIP_MIN_BYTES; file downloads pass through untouched."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app
        self.gzip = GZipMiddleware(app, minimum_size=GZIP_MIN_BYTES, compresslevel=5)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope["path"].endswith("/download"):
            await self.app(scope, receive, send)
        else:
            await self.gzip(scope, receive, send)
