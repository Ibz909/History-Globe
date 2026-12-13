"""API response models (Pydantic v2). Field names are camelCase-free snake_case JSON."""

from __future__ import annotations

import datetime as dt
from typing import TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class DateOut(BaseModel):
    year: int  # astronomical (1 BCE = 0)
    month: int | None = None
    day: int | None = None
    precision: str
    calendar: str
    approximate: bool = False


class Point(BaseModel):
    lng: float
    lat: float


class Linked(BaseModel):
    qid: str
    label: str


class CountryRef(BaseModel):
    id: str
    name: str


class SourceOut(BaseModel):
    kind: str
    url: str
    licence: str
    use: str
    retrieved: dt.datetime | None


class Claim(BaseModel):
    """One written sentence and the citations (1-based numbers) that support it."""

    text: str
    cites: list[int]


class Citation(BaseModel):
    title: str
    url: str
    licence: str
    locator: str | None  # where to look, e.g. "3.83"


class DateCorrection(BaseModel):
    """Why the date differs from Wikidata's, and the imported date it replaced."""

    note: str
    cites: list[int]
    replaced_start: DateOut
    replaced_end: DateOut | None


class ImageOut(BaseModel):
    """An image plus everything needed to credit it; shown with creator, licence and source."""

    file: str
    page_url: str
    thumb_url: str
    width: int
    height: int
    creator: str
    credit: str
    licence: str
    licence_url: str | None
    public_domain: bool
    share_alike: bool
    restrictions: str
    description: str


class EventSummary(BaseModel):
    id: str
    title: str
    category: str
    start: DateOut
    end: DateOut | None
    date_uncertain: bool
    continent: str | None
    period: str
    location: Point | None  # first location, if any
    content_notice: bool
    status: str


class RelatedOut(BaseModel):
    relation: str
    event: EventSummary


class EventDetail(EventSummary):
    wikidata_id: str
    alt_names: list[str]
    description: str | None
    summary: list[Claim]  # empty when nothing has been written
    significance: list[Claim]
    citations: list[Citation]
    ai_drafted: bool
    date_correction: DateCorrection | None
    date_property: str
    date_variants: list[DateOut]
    earliest: DateOut | None
    latest: DateOut | None
    suggested_categories: list[str]
    instance_of: list[Linked]
    locations: list[Point]
    location_names: list[str]
    countries: list[CountryRef]
    historical_context: list[Linked]
    participants: list[Linked]
    sources: list[SourceOut]
    images: list[ImageOut]
    licence: str
    retrieved: dt.datetime


class Page[T](BaseModel):
    items: list[T]
    total: int
    limit: int
    offset: int


class CategoryOut(BaseModel):
    id: str
    label: str
    icon: str
    event_count: int


class CountrySummary(BaseModel):
    id: str
    name: str
    continent: str
    subregion: str
    event_count: int


class CountryDetail(CountrySummary):
    name_long: str
    aliases: list[str]
    type: str
    sovereign: str
    region: str
    wikidata: str | None
    label_point: Point
    bbox: tuple[float, float, float, float]


class SearchResults(BaseModel):
    query: str
    countries: list[CountrySummary]
    events: list[EventSummary]


class DensityBucket(BaseModel):
    start: int  # astronomical year, inclusive
    end: int  # exclusive
    count: int


class Density(BaseModel):
    bucket_years: int
    buckets: list[DensityBucket]


class Metadata(BaseModel):
    events: int
    countries: int
    visible_statuses: list[str]
    seed_generated: dt.datetime | None
    last_import: dt.datetime | None
    licence_note: str
    sources: list[dict[str, str]]


class CollectionSummary(BaseModel):
    slug: str
    title: str
    subtitle: str
    status: str
    has_intro: bool
    event_count: int
    start_year: int | None  # astronomical; span of its visible events
    end_year: int | None
    image: ImageOut | None  # the first event image, for a cover


class CollectionDetail(CollectionSummary):
    intro: str
    events: list[EventSummary]  # journey order; only events this deployment may show


class CreditOut(BaseModel):
    """One image credit, with the event it illustrates (Sources & Credits page)."""

    event_id: str
    event_title: str
    image: ImageOut
