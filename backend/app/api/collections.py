"""Curated collections / guided journeys (SPEC §13) and the list of image credits."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_session
from app.models import Collection, CollectionEvent, Event, EventImage
from app.queries import image_out, summaries, visible
from app.schemas import CollectionDetail, CollectionSummary, CreditOut, EventSummary

router = APIRouter(tags=["collections"])
SessionDep = Annotated[Session, Depends(get_session)]
Slug = Annotated[str, Path(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=64)]


def _visible_collections() -> Select[tuple[Collection]]:
    return select(Collection).where(Collection.status.in_(settings.visible_statuses))


def _events(session: Session, c: Collection) -> list[Event]:
    """The collection's events in journey order, keeping only those this deployment may show."""
    rows = session.scalars(
        select(Event)
        .join(CollectionEvent, CollectionEvent.event_id == Event.id)
        .where(CollectionEvent.collection_slug == c.slug, visible())
        .order_by(CollectionEvent.position)
    )
    return list(rows)


def _summary(c: Collection, events: list[Event]) -> CollectionSummary:
    cover = next((e.images[0] for e in events if e.images), None)
    ends = [e.end_year if e.end_year is not None else e.start_year for e in events]
    return CollectionSummary(
        slug=c.slug,
        title=c.title,
        subtitle=c.subtitle,
        status=c.status,
        has_intro=bool(c.intro),
        event_count=len(events),
        start_year=min((e.start_year for e in events), default=None),
        end_year=max(ends, default=None),
        image=image_out(cover) if cover else None,
    )


@router.get("/collections", summary="Curated collections, in editorial order")
def list_collections(session: SessionDep) -> list[CollectionSummary]:
    collections = session.scalars(_visible_collections().order_by(Collection.position))
    return [_summary(c, _events(session, c)) for c in collections]


@router.get("/collections/{slug}", summary="One collection with its events in journey order")
def get_collection(session: SessionDep, slug: Slug) -> CollectionDetail:
    c = session.scalar(_visible_collections().where(Collection.slug == slug))
    if c is None:
        raise HTTPException(404, f"No collection {slug}")
    events = _events(session, c)
    items: list[EventSummary] = summaries(session, events)
    return CollectionDetail(**_summary(c, events).model_dump(), intro=c.intro, events=items)


@router.get("/credits", summary="Every image shown on the site, with its credit")
def credits(session: SessionDep) -> list[CreditOut]:
    rows = session.execute(
        select(Event.id, Event.title, EventImage)
        .join(EventImage, EventImage.event_id == Event.id)
        .where(visible())
        .order_by(Event.title, EventImage.position)
    )
    return [
        CreditOut(event_id=eid, event_title=title, image=image_out(img)) for eid, title, img in rows
    ]
