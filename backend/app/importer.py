"""Import the seed dataset into PostGIS (command line only; never exposed over HTTP).

    uv run python -m app.importer [data/seed/events.json]

* Validates every input file first (strict schemas below), so drift from the pipeline's format
  fails loudly instead of importing half-understood data.
* One transaction: categories, countries (Natural Earth index), events and their locations,
  countries and sources. Any error rolls everything back.
* Idempotent: re-running with the same seed gives the same database. Events no longer in the seed
  are removed.
* Collections (data/collections/collections.toml) are replaced on every run: the file is the
  source of truth, edited by the owner (intros, `verified`). Every event they name must exist.
* Event reviews (data/reviews/events.toml) work the same way: the file decides each event's status,
  written text and, when the editor corrects it, date on every run. An event without an entry has
  the seed's status and date and no text.
"""

from __future__ import annotations

import calendar
import datetime as dt
import json
import re
import sys
import tomllib
from pathlib import Path
from typing import Any, Literal

from geoalchemy2.elements import WKTElement
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import ROOT
from app.database import SessionLocal
from app.models import (
    Category,
    Collection,
    CollectionEvent,
    Country,
    Event,
    EventCountry,
    EventImage,
    EventLocation,
    ImportRun,
    Source,
)

SEED = ROOT / "data" / "seed" / "events.json"
COUNTRIES = ROOT / "frontend" / "src" / "data" / "countries.json"
CATEGORIES = ROOT / "data" / "reference" / "categories.json"
COLLECTIONS = ROOT / "data" / "collections" / "collections.toml"
REVIEWS = ROOT / "data" / "reviews" / "events.toml"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SeedDate(Strict):
    year: int
    month: int | None = None
    day: int | None = None
    precision: str
    calendar: Literal["gregorian", "julian", "unknown"]
    approximate: bool = False


class SeedLinked(Strict):
    qid: str
    label: str


class SeedRelated(SeedLinked):
    relation: str


class SeedLocation(Strict):
    lng: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-90, le=90)
    precision: str
    source: str


class SeedCountryRef(Strict):
    id: str
    name: str
    wikidata: str


class SeedSource(Strict):
    kind: str
    url: str
    licence: str
    use: str
    retrieved: str | None = None


class SeedImage(Strict):
    file: str
    page_url: str
    thumb_url: str
    width: int
    height: int
    creator: str
    credit: str
    licence: str
    licence_code: str
    licence_url: str | None
    public_domain: bool
    share_alike: bool
    attribution_required: bool
    restrictions: str
    description: str
    retrieved: str


class SeedEvent(Strict):
    id: str
    wikidata_id: str
    title: str
    alt_names: list[str]
    description: str | None
    summary: None
    significance: None
    start: SeedDate
    end: SeedDate | None
    date_property: str
    date_uncertain: bool
    date_variants: list[SeedDate]
    earliest: SeedDate | None
    latest: SeedDate | None
    category: str
    suggested_categories: list[str]
    instance_of: list[SeedLinked]
    locations: list[SeedLocation]
    location_names: list[str]
    modern_countries: list[SeedCountryRef]
    historical_context: list[SeedLinked]
    continent: str | None
    period: str
    participants: list[SeedLinked]
    related: list[SeedRelated]
    content_notice: bool
    images: list[SeedImage] = []
    sources: list[SeedSource]
    licence: str
    status: Literal["imported", "pending_review", "disputed"]
    retrieved: str


class SeedFile(Strict):
    generated: str
    notice: str
    licence: str
    events: list[SeedEvent]


class SeedCountry(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    name: str
    nameLong: str
    aliases: list[str]
    type: str
    sovereign: str
    continent: str
    region: str
    subregion: str
    wikidata: str | None
    label: tuple[float, float]
    bbox: tuple[float, float, float, float]


class SeedCollection(Strict):
    slug: str = Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=64)
    title: str = Field(min_length=1, max_length=120)
    subtitle: str = Field(max_length=200)
    status: Literal["pending_review", "verified"]
    intro: str = Field(max_length=5000)
    events: list[str] = Field(min_length=2, max_length=50)


class CollectionsFile(Strict):
    collections: list[SeedCollection]


class ReviewSource(Strict):
    title: str = Field(min_length=1)
    url: str = Field(pattern=r"^https://")
    licence: str = Field(min_length=1)


class ReviewClaim(Strict):
    text: str = Field(min_length=1, max_length=400)
    cite: list[str] = Field(min_length=1)  # "source-key" or "source-key: where to look"


MONTHS = {name: i for i, name in enumerate(calendar.month_name) if name}
DATE_TEXT = re.compile(
    r"^(?P<approx>c\. )?(?:(?:(?P<day>\d{1,2}) )?(?P<month>[A-Z][a-z]+) )?"
    r"(?P<year>[1-9]\d{0,4})(?P<era> BCE| CE)?$"
)


def parse_date(text: str, cal: str) -> SeedDate:
    """A date as people write it ("24 August 79", "June 313", "c. 202 BCE") → astronomical year."""
    m = DATE_TEXT.match(text)
    if not m or (m["month"] and m["month"] not in MONTHS):
        raise ValueError(
            f"reviews: can't read the date {text!r}; write it like "
            '"24 August 79", "June 313", "202 BCE" or "c. 202 BCE"'
        )
    year = int(m["year"])
    if m["era"] == " BCE":
        year = 1 - year  # 1 BCE = 0
    month = MONTHS[m["month"]] if m["month"] else None
    day = int(m["day"]) if m["day"] else None
    # 29 February is allowed in any year: this only checks that the day can exist
    longest = 29 if month == 2 else calendar.monthrange(2001, month or 1)[1]
    if day is not None and not 1 <= day <= longest:
        raise ValueError(f"reviews: {text!r} is not a real day")
    precision = "day" if day else "month" if month else "year"
    return SeedDate(
        year=year,
        month=month,
        day=day,
        precision=precision,
        calendar=cal,  # type: ignore[arg-type]
        approximate=bool(m["approx"]),
    )


def _order(d: SeedDate) -> tuple[int, int, int]:
    return (d.year, d.month or 1, d.day or 1)


class ReviewDate(Strict):
    """The editor's date for an event, replacing Wikidata's."""

    start: str
    end: str | None = None
    calendar: Literal["julian", "gregorian"]
    note: str = Field(min_length=1, max_length=400)  # why it differs from Wikidata
    cite: list[str] = Field(min_length=1)


class EventReview(Strict):
    id: str = Field(pattern=r"^Q[1-9][0-9]*$")
    status: Literal["pending_review", "verified", "disputed", "rejected"]
    ai_drafted: bool = False
    date: ReviewDate | None = None
    summary: list[ReviewClaim] = []
    significance: list[ReviewClaim] = []


class ReviewsFile(Strict):
    sources: dict[str, ReviewSource] = {}
    events: list[EventReview] = []


NO_REVIEW: dict[str, Any] = {
    "summary": [],
    "significance": [],
    "citations": [],
    "ai_drafted": False,
    "date_correction": None,
}


def load_reviews(path: Path, event_ids: set[str]) -> dict[str, dict[str, Any]]:
    """Event columns set by the review file, by event id, with citations numbered per event."""
    data = ReviewsFile.model_validate(tomllib.loads(path.read_text(encoding="utf-8")))
    used: set[str] = set()
    out: dict[str, dict[str, Any]] = {}
    for r in data.events:
        if r.id in out:
            raise ValueError(f"reviews: {r.id} has two entries")
        if r.id not in event_ids:
            raise ValueError(f"reviews: {r.id} is not in the seed")
        # distinct citations in order of first use (the date is shown first); their position is
        # the number readers see
        date_cites = r.date.cite if r.date else []
        cited = list(
            dict.fromkeys([*date_cites, *(x for c in r.summary + r.significance for x in c.cite)])
        )
        citations = []
        for cite in cited:
            key, _, locator = cite.partition(": ")
            if key not in data.sources:
                raise ValueError(f"reviews: {r.id} cites an unknown source: {key!r}")
            used.add(key)
            citations.append({**data.sources[key].model_dump(), "locator": locator or None})
        out[r.id] = {
            "status": r.status,
            "ai_drafted": r.ai_drafted,
            "citations": citations,
            "summary": _claims(r.summary, cited),
            "significance": _claims(r.significance, cited),
        }
        if r.date:
            start = parse_date(r.date.start, r.date.calendar)
            end = parse_date(r.date.end, r.date.calendar) if r.date.end else None
            if end is not None and _order(end) < _order(start):
                raise ValueError(f"reviews: {r.id} ends before it starts")
            out[r.id]["date"] = {
                "start": start,
                "end": end,
                "note": r.date.note,
                "cites": [cited.index(x) + 1 for x in r.date.cite],
            }
    if unused := sorted(set(data.sources) - used):
        raise ValueError(f"reviews: sources never cited: {unused}")
    return out


def _claims(claims: list[ReviewClaim], cited: list[str]) -> list[dict[str, Any]]:
    return [{"text": c.text, "cites": [cited.index(x) + 1 for x in c.cite]} for c in claims]


def import_collections(session: Session, path: Path, event_ids: set[str]) -> int:
    data = CollectionsFile.model_validate(tomllib.loads(path.read_text(encoding="utf-8")))
    slugs = [c.slug for c in data.collections]
    if len(set(slugs)) != len(slugs):
        raise ValueError("collections: duplicate slug")
    for c in data.collections:
        missing = [q for q in c.events if q not in event_ids]
        if missing:
            raise ValueError(f"collection {c.slug} names events not in the seed: {missing}")
        if len(set(c.events)) != len(c.events):
            raise ValueError(f"collection {c.slug} lists an event twice")
    session.execute(delete(Collection))
    session.flush()
    for i, c in enumerate(data.collections):
        session.add(
            Collection(
                slug=c.slug,
                position=i,
                title=c.title,
                subtitle=c.subtitle,
                intro=c.intro.strip(),
                status=c.status,
                events=[CollectionEvent(position=j, event_id=q) for j, q in enumerate(c.events)],
            )
        )
    return len(data.collections)


def _ts(value: str) -> dt.datetime:
    return dt.datetime.fromisoformat(value)


def _point(lng: float, lat: float) -> WKTElement:
    return WKTElement(f"POINT({lng} {lat})", srid=4326)


def import_categories(session: Session) -> int:
    data = json.loads(CATEGORIES.read_text(encoding="utf-8"))["categories"]
    for order, c in enumerate(data):
        session.merge(Category(id=c["id"], label=c["label"], icon=c["icon"], sort_order=order))
    return len(data)


def import_countries(session: Session) -> int:
    raw = json.loads(COUNTRIES.read_text(encoding="utf-8"))["countries"]
    countries = [SeedCountry.model_validate(c) for c in raw]
    for c in countries:
        session.merge(
            Country(
                id=c.id,
                name=c.name,
                name_long=c.nameLong,
                aliases=c.aliases,
                type=c.type,
                sovereign=c.sovereign,
                continent=c.continent,
                region=c.region,
                subregion=c.subregion,
                wikidata=c.wikidata,
                label_point=_point(*c.label),
                bbox_west=c.bbox[0],
                bbox_south=c.bbox[1],
                bbox_east=c.bbox[2],
                bbox_north=c.bbox[3],
                search_text=" ".join([c.name, c.nameLong, c.id, *c.aliases]),
            )
        )
    return len(countries)


def _date_fields(prefix: str, d: SeedDate | None) -> dict[str, Any]:
    if d is None:
        return {
            f"{prefix}_year": None,
            f"{prefix}_month": None,
            f"{prefix}_day": None,
            f"{prefix}_precision": None,
            f"{prefix}_calendar": None,
            f"{prefix}_approximate": None,
        }
    return {
        f"{prefix}_year": d.year,
        f"{prefix}_month": d.month,
        f"{prefix}_day": d.day,
        f"{prefix}_precision": d.precision,
        f"{prefix}_calendar": d.calendar,
        f"{prefix}_approximate": d.approximate,
    }


def import_events(
    session: Session,
    seed: SeedFile,
    known_countries: set[str],
    reviews: dict[str, dict[str, Any]],
) -> dict[str, int]:
    existing = {e.id: e for e in session.scalars(select(Event))}
    for s in seed.events:
        review = dict(reviews.get(s.id, {}))
        corrected = review.pop("date", None)
        search_text = " ".join(
            [s.title, *s.alt_names, s.description or "", *s.location_names]
        ).strip()
        fields: dict[str, Any] = {
            "title": s.title,
            "alt_names": s.alt_names,
            "description": s.description,
            **_date_fields("start", s.start),
            **_date_fields("end", s.end),
            "date_property": s.date_property,
            "date_uncertain": s.date_uncertain,
            "date_variants": [d.model_dump() for d in s.date_variants],
            "earliest": s.earliest.model_dump() if s.earliest else None,
            "latest": s.latest.model_dump() if s.latest else None,
            "category_id": s.category,
            "suggested_categories": s.suggested_categories,
            "instance_of": [x.model_dump() for x in s.instance_of],
            "location_names": s.location_names,
            "historical_context": [x.model_dump() for x in s.historical_context],
            "participants": [x.model_dump() for x in s.participants],
            "related": [x.model_dump() for x in s.related],
            "continent": s.continent,
            "period": s.period,
            "content_notice": s.content_notice,
            "licence": s.licence,
            "retrieved": _ts(s.retrieved),
            "search_text": search_text,
            "search_vector": func.to_tsvector("simple", search_text),
            "status": s.status,
            **NO_REVIEW,
            **review,
        }
        if corrected:
            # the editor's date replaces Wikidata's everywhere; the imported one is kept for display
            fields |= {
                **_date_fields("start", corrected["start"]),
                **_date_fields("end", corrected["end"]),
                "date_uncertain": False,
                "date_variants": [],
                "earliest": None,
                "latest": None,
                "date_correction": {
                    "note": corrected["note"],
                    "cites": corrected["cites"],
                    "replaced_start": s.start.model_dump(),
                    "replaced_end": s.end.model_dump() if s.end else None,
                },
            }
        event = existing.get(s.id)
        if event is None:
            event = Event(id=s.id, **fields)
            session.add(event)
        else:
            for key, value in fields.items():
                setattr(event, key, value)
        event.locations = [
            EventLocation(position=i, geom=_point(loc.lng, loc.lat))
            for i, loc in enumerate(s.locations)
        ]
        event.images = [
            EventImage(position=i, **{**img.model_dump(), "retrieved": _ts(img.retrieved)})
            for i, img in enumerate(s.images)
        ]
        event.sources = [
            Source(
                kind=src.kind,
                url=src.url,
                licence=src.licence,
                use=src.use,
                retrieved=_ts(src.retrieved) if src.retrieved else None,
            )
            for src in s.sources
        ]
        session.flush()
        session.execute(delete(EventCountry).where(EventCountry.event_id == s.id))
        for c in s.modern_countries:
            if c.id in known_countries:
                session.add(EventCountry(event_id=s.id, country_id=c.id))

    stale = set(existing) - {s.id for s in seed.events}
    if stale:
        session.execute(delete(Event).where(Event.id.in_(stale)))
    return {"events": len(seed.events), "removed": len(stale), "reviewed": len(reviews)}


def run(
    seed_path: Path = SEED,
    session: Session | None = None,
    collections_path: Path = COLLECTIONS,
    reviews_path: Path = REVIEWS,
) -> dict[str, int]:
    seed = SeedFile.model_validate_json(seed_path.read_text(encoding="utf-8"))
    reviews = load_reviews(reviews_path, {e.id for e in seed.events})
    own = session is None
    session = session or SessionLocal()
    try:
        categories = import_categories(session)
        countries = import_countries(session)
        session.flush()
        known = set(session.scalars(select(Country.id)))
        unknown_categories = {e.category for e in seed.events} - set(
            session.scalars(select(Category.id))
        )
        if unknown_categories:
            raise ValueError(f"seed uses unknown categories: {sorted(unknown_categories)}")
        counts = import_events(session, seed, known, reviews)
        session.flush()
        collections = import_collections(session, collections_path, {e.id for e in seed.events})
        session.add(
            ImportRun(
                source_file=str(
                    seed_path.relative_to(ROOT) if seed_path.is_relative_to(ROOT) else seed_path
                ),
                seed_generated=_ts(seed.generated),
                events=counts["events"],
                countries=countries,
            )
        )
        session.commit()
        return {
            "categories": categories,
            "countries": countries,
            **counts,
            "collections": collections,
        }
    except Exception:
        session.rollback()
        raise
    finally:
        if own:
            session.close()


if __name__ == "__main__":
    path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else SEED
    print(run(path))
