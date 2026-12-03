import hashlib

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app import errors
from app.api.collections import router as collections_router
from app.api.countries import router as countries_router
from app.api.events import router as events_router
from app.api.health import router as health_router
from app.api.meta import router as meta_router
from app.config import settings

app = FastAPI(
    title="History Globe API",
    version="0.1.0",
    description="Read-only API for the History Globe atlas. Years are astronomical (1 BCE = 0).",
    openapi_url="/api/v1/openapi.json",
    docs_url="/api/v1/docs",
    redoc_url=None,
)
errors.install(app)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

MAX_QUERY_BYTES = 2048


@app.middleware("http")
async def limits_and_caching(request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
    if len(request.url.query.encode()) > MAX_QUERY_BYTES:
        return JSONResponse(
            errors.error_body("uri_too_long", "Query string too long."), status_code=414
        )
    response: Response = await call_next(request)
    if request.method == "GET" and response.status_code == 200:
        response = await _cacheable(request, response)
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


async def _cacheable(request: Request, response: Response) -> Response:
    """Caches for 5 minutes, then revalidates: an unchanged answer costs a 304 with no body.

    The body is read whole (it is small JSON), which also gives it a length, so gzip skips tiny
    answers. The tag is weak (W/) because gzip changes the bytes on the wire, not the content.
    """
    body = b"".join([chunk async for chunk in response.body_iterator])  # type: ignore[attr-defined]
    out = Response(content=body, status_code=200, headers=dict(response.headers))
    if request.url.path.endswith("/health"):
        out.headers["Cache-Control"] = "no-store"
        return out
    etag = f'W/"{hashlib.blake2b(body, digest_size=16).hexdigest()}"'
    headers = {"Cache-Control": "public, max-age=300", "ETag": etag}
    if etag in request.headers.get("if-none-match", ""):
        return Response(status_code=304, headers=headers)
    out.headers.update(headers)
    return out


# Added last, so outermost: compresses what the caching middleware returns (JSON over 1 KB).
app.add_middleware(GZipMiddleware, minimum_size=1024)

for router in (
    health_router,
    meta_router,
    events_router,
    countries_router,
    collections_router,
):
    app.include_router(router, prefix="/api/v1")
