from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_session
from app.models import Event, EventLocation
from app.queries import (
    MAX_GEOJSON,
    MAX_LIMIT,
    Filters,
    apply_filters,
    detail,
    get_visible_event,
    order,
    summaries,
    visible,
)
from app.schemas import EventDetail, EventSummary, Page, RelatedOut

router = APIRouter(prefix="/events", tags=["events"])
SessionDep = Annotated[Session, Depends(get_session)]


@router.get("", summary="List events (filters combine; overlap rule for years)")
def list_events(
    session: SessionDep,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=MAX_LIMIT)] = 50,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> Page[EventSummary]:
    base = apply_filters(select(Event), filters)
    total = session.scalar(select(func.count()).select_from(base.subquery())) or 0
    events = list(session.scalars(order(base, filters).limit(limit).offset(offset)))
    return Page(items=summaries(session, events), total=total, limit=limit, offset=offset)


@router.get("/geojson", summary="Event points as a GeoJSON FeatureCollection (for the map)")
def events_geojson(
    session: SessionDep,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=MAX_GEOJSON)] = MAX_GEOJSON,
) -> dict[str, Any]:
    ids = apply_filters(select(Event.id), filters).limit(limit).subquery()
    rows = session.execute(
        select(
            Event.id,
            Event.title,
            Event.category_id,
            Event.start_year,
            func.coalesce(Event.end_year, Event.start_year),
            func.ST_X(EventLocation.geom),
            func.ST_Y(EventLocation.geom),
        )
        .join(EventLocation, EventLocation.event_id == Event.id)
        .where(Event.id.in_(select(ids.c.id)))
        .order_by(Event.start_year, Event.id, EventLocation.position)
    )
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [x, y]},
                "properties": {
                    "id": eid,
                    "title": title,
                    "category": category,
                    "start_year": start,
                    "end_year": end,
                },
            }
            for eid, title, category, start, end, x, y in rows
        ],
    }


@router.get("/{event_id}", summary="One event with dates, places, links and sources")
def get_event(session: SessionDep, event_id: str) -> EventDetail:
    return detail(session, get_visible_event(session, event_id))


@router.get("/{event_id}/related", summary="Related events that are in this dataset")
def related_events(session: SessionDep, event_id: str) -> list[RelatedOut]:
    event = get_visible_event(session, event_id)
    relation_of = {r["qid"]: r["relation"] for r in event.related}
    if not relation_of:
        return []
    found = list(
        session.scalars(
            select(Event).where(Event.id.in_(relation_of), visible()).order_by(Event.start_year)
        )
    )
    return [RelatedOut(relation=relation_of[s.id], event=s) for s in summaries(session, found)]
