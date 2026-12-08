from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_session
from app.models import Category, Country, Event, ImportRun
from app.queries import (
    Filters,
    apply_filters,
    country_event_counts,
    summaries,
    text_match,
    visible,
)
from app.schemas import (
    CategoryOut,
    CountrySummary,
    Density,
    DensityBucket,
    Metadata,
    SearchResults,
)

router = APIRouter(tags=["meta"])
SessionDep = Annotated[Session, Depends(get_session)]


@router.get("/metadata", summary="Dataset counts, provenance and what this deployment shows")
def metadata(session: SessionDep) -> Metadata:
    last = session.scalar(select(ImportRun).order_by(ImportRun.id.desc()).limit(1))
    return Metadata(
        events=session.scalar(select(func.count()).select_from(Event).where(visible())) or 0,
        countries=session.scalar(select(func.count()).select_from(Country)) or 0,
        visible_statuses=settings.visible_statuses,
        seed_generated=last.seed_generated if last else None,
        last_import=last.started_at if last else None,
        licence_note=(
            "Event facts: Wikidata (CC0). Map and countries: Natural Earth (public domain)."
        ),
        sources=[
            {"name": "Wikidata", "url": "https://www.wikidata.org/", "licence": "CC0-1.0"},
            {
                "name": "Natural Earth",
                "url": "https://www.naturalearthdata.com/",
                "licence": "Public domain",
            },
        ],
    )


@router.get("/categories", summary="Event categories with visible event counts")
def categories(session: SessionDep) -> list[CategoryOut]:
    rows = session.execute(
        select(Event.category_id, func.count()).where(visible()).group_by(Event.category_id)
    )
    counts = {category: n for category, n in rows}
    return [
        CategoryOut(id=c.id, label=c.label, icon=c.icon, event_count=counts.get(c.id, 0))
        for c in session.scalars(select(Category).order_by(Category.sort_order))
    ]


@router.get("/search", summary="Grouped search: countries and events")
def search(
    session: SessionDep, q: Annotated[str, Query(min_length=1, max_length=100)]
) -> SearchResults:
    term = q.strip()
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    country_rows = list(
        session.scalars(
            select(Country)
            .where(
                (Country.search_text.ilike(f"%{escaped}%", escape="\\"))
                | (func.similarity(Country.search_text, term) > 0.3)
            )
            .order_by(func.similarity(Country.name, term).desc(), Country.name, Country.id)
            .limit(5)
        )
    )
    counts = country_event_counts(session)
    event_rows = list(
        session.scalars(
            select(Event)
            .where(visible(), text_match(term))
            .order_by(func.similarity(Event.title, term).desc(), Event.start_year, Event.id)
            .limit(10)
        )
    )
    return SearchResults(
        query=term,
        countries=[
            CountrySummary(
                id=c.id,
                name=c.name,
                continent=c.continent,
                subregion=c.subregion,
                event_count=counts.get(c.id, 0),
            )
            for c in country_rows
        ],
        events=summaries(session, event_rows),
    )


@router.get("/timeline/density", summary="Event counts per time bucket (same filters as /events)")
def timeline_density(
    session: SessionDep,
    filters: Filters,
    bucket: Annotated[int, Query(ge=1, le=100_000, description="Bucket size in years")] = 100,
) -> Density:
    start_bucket = func.floor(Event.start_year / bucket) * bucket
    rows = session.execute(
        apply_filters(select(start_bucket.label("b"), func.count()), filters)
        .group_by(text("b"))
        .order_by(text("b"))
    )
    return Density(
        bucket_years=bucket,
        buckets=[DensityBucket(start=int(b), end=int(b) + bucket, count=n) for b, n in rows],
    )
