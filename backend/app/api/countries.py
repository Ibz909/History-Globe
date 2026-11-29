from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session

from app.database import get_session
from app.models import Country, Event, EventCountry
from app.queries import (
    MAX_LIMIT,
    Filters,
    apply_filters,
    country_event_counts,
    get_country,
    order,
    summaries,
)
from app.schemas import CountryDetail, CountrySummary, EventSummary, Page, Point

router = APIRouter(prefix="/countries", tags=["countries"])
SessionDep = Annotated[Session, Depends(get_session)]


def _summary(c: Country, counts: dict[str, int]) -> CountrySummary:
    return CountrySummary(
        id=c.id,
        name=c.name,
        continent=c.continent,
        subregion=c.subregion,
        event_count=counts.get(c.id, 0),
    )


@router.get("", summary="All modern countries (Natural Earth, default worldview)")
def list_countries(session: SessionDep) -> list[CountrySummary]:
    counts = country_event_counts(session)
    return [_summary(c, counts) for c in session.scalars(select(Country).order_by(Country.name))]


@router.get("/{country_id}", summary="One country: names, region, label point, zoom box")
def get_country_detail(session: SessionDep, country_id: str) -> CountryDetail:
    c = get_country(session, country_id)
    x, y = session.execute(
        select(func.ST_X(Country.label_point), func.ST_Y(Country.label_point)).where(
            Country.id == c.id
        )
    ).one()
    return CountryDetail(
        **_summary(c, country_event_counts(session)).model_dump(),
        name_long=c.name_long,
        aliases=c.aliases,
        type=c.type,
        sovereign=c.sovereign,
        region=c.region,
        wikidata=c.wikidata,
        label_point=Point(lng=x, lat=y),
        bbox=(c.bbox_west, c.bbox_south, c.bbox_east, c.bbox_north),
    )


@router.get("/{country_id}/events", summary="Events within the country's present-day borders")
def country_events(
    session: SessionDep,
    country_id: str,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=MAX_LIMIT)] = 50,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> Page[EventSummary]:
    c = get_country(session, country_id)
    base = apply_filters(select(Event), filters).where(
        exists().where(EventCountry.event_id == Event.id, EventCountry.country_id == c.id)
    )
    total = session.scalar(select(func.count()).select_from(base.subquery())) or 0
    events = list(session.scalars(order(base, filters).limit(limit).offset(offset)))
    return Page(items=summaries(session, events), total=total, limit=limit, offset=offset)
