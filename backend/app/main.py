from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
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
        no_store = request.url.path.endswith("/health")
        response.headers["Cache-Control"] = "no-store" if no_store else "public, max-age=300"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


for router in (
    health_router,
    meta_router,
    events_router,
    countries_router,
    collections_router,
):
    app.include_router(router, prefix="/api/v1")
