"""Event/country queries. Every value is a bound parameter (no string-built SQL), and every
event query is restricted to the statuses this deployment may show (settings.visible_statuses).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Annotated, Any, Literal

from fastapi import Depends, HTTPException, Query
from sqlalchemy import ColumnElement, Select, and_, exists, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Country, Event, EventCountry, EventImage, EventLocation
from app.schemas import (
    Citation,
    Claim,
    CountryRef,
    DateCorrection,
    DateOut,
    EventDetail,
    EventSummary,
    ImageOut,
    Linked,
    Point,
    SourceOut,
)

MAX_LIMIT = 200
MAX_GEOJSON = 5000
Continent = Literal["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]


@dataclass(frozen=True)
class EventFilters:
    year_from: int | None
    year_to: int | None
    country: str | None
    continent: str | None
    categories: tuple[str, ...]
    q: str | None
    bbox: tuple[float, float, float, float] | None


def parse_bbox(raw: str | None) -> tuple[float, float, float, float] | None:
    if raw is None:
        return None
    try:
        west, south, east, north = (float(x) for x in raw.split(","))
    except ValueError:
        raise HTTPException(422, "bbox must be four numbers: west,south,east,north") from None
    if not (-180 <= west <= 180 and -180 <= east <= 180 and -90 <= south < north <= 90):
        raise HTTPException(422, "bbox out of range (west/east -180..180, south < north)")
    return west, south, east, north


def event_filters(
    year_from: Annotated[
        int | None,
        Query(alias="from", ge=-3_000_000, le=3000, description="Astronomical year (1 BCE = 0)"),
    ] = None,
    year_to: Annotated[int | None, Query(alias="to", ge=-3_000_000, le=3000)] = None,
    country: Annotated[str | None, Query(pattern=r"^[A-Z0-9]{3}$")] = None,
    continent: Continent | None = None,
    category: Annotated[list[str] | None, Query(max_length=12)] = None,
    q: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    bbox: Annotated[
        str | None, Query(description="west,south,east,north (west > east crosses 180°)")
    ] = None,
) -> EventFilters:
    if year_from is not None and year_to is not None and year_from > year_to:
        raise HTTPException(422, "'from' must not be after 'to'")
    return EventFilters(
        year_from=year_from,
        year_to=year_to,
        country=country,
        continent=continent,
        categories=tuple(category or ()),
        q=q.strip() if q else None,
        bbox=parse_bbox(bbox),
    )


Filters = Annotated[EventFilters, Depends(event_filters)]


def visible() -> ColumnElement[bool]:
    return Event.status.in_(settings.visible_statuses)


def _envelope(w: float, s: float, e: float, n: float) -> ColumnElement[Any]:
    return func.ST_MakeEnvelope(w, s, e, n, 4326)


def text_match(q: str) -> ColumnElement[bool]:
    """Full-text (websearch syntax) OR substring OR trigram similarity."""
    escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return or_(
        Event.search_vector.op("@@")(func.websearch_to_tsquery("simple", q)),
        Event.search_text.ilike(f"%{escaped}%", escape="\\"),
        func.similarity(Event.search_text, q) > 0.3,
    )


def apply_filters(stmt: Select[Any], f: EventFilters) -> Select[Any]:
    stmt = stmt.where(visible())
    # SPEC §7 overlap rule: start ≤ to AND (end ?? start) ≥ from
    if f.year_to is not None:
        stmt = stmt.where(Event.start_year <= f.year_to)
    if f.year_from is not None:
        stmt = stmt.where(func.coalesce(Event.end_year, Event.start_year) >= f.year_from)
    if f.country:
        stmt = stmt.where(
            exists().where(
                and_(EventCountry.event_id == Event.id, EventCountry.country_id == f.country)
            )
        )
    if f.continent:
        stmt = stmt.where(Event.continent == f.continent)
    if f.categories:
        stmt = stmt.where(Event.category_id.in_(f.categories))
    if f.q:
        stmt = stmt.where(text_match(f.q))
    if f.bbox:
        w, s, e, n = f.bbox
        boxes = (
            [_envelope(w, s, e, n)]
            if w <= e
            else [_envelope(w, s, 180, n), _envelope(-180, s, e, n)]  # crosses the antimeridian
        )
        stmt = stmt.where(
            exists().where(
                and_(
                    EventLocation.event_id == Event.id,
                    or_(*(func.ST_Intersects(EventLocation.geom, b) for b in boxes)),
                )
            )
        )
    return stmt


def order(stmt: Select[Any], f: EventFilters) -> Select[Any]:
    if f.q:
        rank = func.ts_rank(Event.search_vector, func.websearch_to_tsquery("simple", f.q))
        sim = func.similarity(Event.title, f.q)
        return stmt.order_by((rank + sim).desc(), Event.start_year, Event.id)
    return stmt.order_by(
        Event.start_year, Event.start_month.nulls_first(), Event.start_day.nulls_first(), Event.id
    )


# --- serialisation -------------------------------------------------------------------------


def _date(prefix: str, e: Event) -> DateOut | None:
    year = getattr(e, f"{prefix}_year")
    if year is None:
        return None
    return DateOut(
        year=year,
        month=getattr(e, f"{prefix}_month"),
        day=getattr(e, f"{prefix}_day"),
        precision=getattr(e, f"{prefix}_precision"),
        calendar=getattr(e, f"{prefix}_calendar"),
        approximate=bool(getattr(e, f"{prefix}_approximate")),
    )


def first_points(session: Session, ids: list[str]) -> dict[str, Point]:
    if not ids:
        return {}
    rows = session.execute(
        select(
            EventLocation.event_id, func.ST_X(EventLocation.geom), func.ST_Y(EventLocation.geom)
        ).where(EventLocation.event_id.in_(ids), EventLocation.position == 0)
    )
    return {eid: Point(lng=x, lat=y) for eid, x, y in rows}


def summaries(session: Session, events: list[Event]) -> list[EventSummary]:
    points = first_points(session, [e.id for e in events])
    return [summary(e, points.get(e.id)) for e in events]


def summary(e: Event, point: Point | None) -> EventSummary:
    start = _date("start", e)
    assert start is not None
    return EventSummary(
        id=e.id,
        title=e.title,
        category=e.category_id,
        start=start,
        end=_date("end", e),
        date_uncertain=e.date_uncertain,
        continent=e.continent,
        period=e.period,
        location=point,
        content_notice=e.content_notice,
        status=e.status,
    )


def detail(session: Session, e: Event) -> EventDetail:
    points = [
        Point(lng=x, lat=y)
        for x, y in session.execute(
            select(func.ST_X(EventLocation.geom), func.ST_Y(EventLocation.geom))
            .where(EventLocation.event_id == e.id)
            .order_by(EventLocation.position)
        )
    ]
    base = summary(e, points[0] if points else None)
    return EventDetail(
        **base.model_dump(),
        wikidata_id=e.id,
        alt_names=e.alt_names,
        description=e.description,
        summary=[Claim(**c) for c in e.summary],
        significance=[Claim(**c) for c in e.significance],
        citations=[Citation(**c) for c in e.citations],
        ai_drafted=e.ai_drafted,
        date_correction=DateCorrection(**e.date_correction) if e.date_correction else None,
        date_property=e.date_property,
        date_variants=[DateOut(**d) for d in e.date_variants],
        earliest=DateOut(**e.earliest) if e.earliest else None,
        latest=DateOut(**e.latest) if e.latest else None,
        suggested_categories=e.suggested_categories,
        instance_of=[Linked(**x) for x in e.instance_of],
        locations=points,
        location_names=e.location_names,
        countries=[
            CountryRef(id=c.id, name=c.name) for c in sorted(e.countries, key=lambda c: c.name)
        ],
        historical_context=[Linked(**x) for x in e.historical_context],
        participants=[Linked(**x) for x in e.participants],
        sources=[
            SourceOut(kind=s.kind, url=s.url, licence=s.licence, use=s.use, retrieved=s.retrieved)
            for s in e.sources
        ],
        images=[image_out(i) for i in e.images],
        licence=e.licence,
        retrieved=e.retrieved,
    )


def country_event_counts(session: Session) -> dict[str, int]:
    rows = session.execute(
        select(EventCountry.country_id, func.count())
        .join(Event, Event.id == EventCountry.event_id)
        .where(visible())
        .group_by(EventCountry.country_id)
    )
    return {cid: n for cid, n in rows}


def image_out(i: EventImage) -> ImageOut:
    return ImageOut(
        file=i.file,
        page_url=i.page_url,
        thumb_url=i.thumb_url,
        width=i.width,
        height=i.height,
        creator=i.creator,
        credit=i.credit,
        licence=i.licence,
        licence_url=i.licence_url,
        public_domain=i.public_domain,
        share_alike=i.share_alike,
        restrictions=i.restrictions,
        description=i.description,
    )


def get_visible_event(session: Session, event_id: str) -> Event:
    event = session.scalar(select(Event).where(Event.id == event_id, visible()))
    if event is None:
        raise HTTPException(404, f"No event {event_id}")
    return event


def get_country(session: Session, country_id: str) -> Country:
    country = session.get(Country, country_id)
    if country is None:
        raise HTTPException(404, f"No country {country_id}")
    return country
