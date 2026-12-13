"""Database tables (SPEC §10) (Phases 5 and 8).

Dates are astronomical integer years + optional month/day + precision + calendar (never SQL date).
Event points are PostGIS geometry(Point, 4326) with a GiST index.
"""

from __future__ import annotations

import datetime as dt
from typing import Any

from geoalchemy2 import Geometry
from sqlalchemy import (
    ARRAY,
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    false,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, TSVECTOR
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

STATUS_CHECK = "status IN ('imported','pending_review','verified','disputed','rejected')"


class Base(DeclarativeBase):
    pass


class Category(Base):
    __tablename__ = "categories"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    label: Mapped[str] = mapped_column(Text)
    icon: Mapped[str] = mapped_column(String(64))
    sort_order: Mapped[int] = mapped_column(SmallInteger)


class Country(Base):
    """Modern country (Natural Earth admin-0, default worldview)."""

    __tablename__ = "countries"
    id: Mapped[str] = mapped_column(String(3), primary_key=True)  # ADM0_A3
    name: Mapped[str] = mapped_column(Text)
    name_long: Mapped[str] = mapped_column(Text)
    aliases: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    type: Mapped[str] = mapped_column(Text)
    sovereign: Mapped[str] = mapped_column(Text)
    continent: Mapped[str] = mapped_column(Text)
    region: Mapped[str] = mapped_column(Text)
    subregion: Mapped[str] = mapped_column(Text)
    wikidata: Mapped[str | None] = mapped_column(String(16))
    label_point: Mapped[Any] = mapped_column(Geometry("POINT", srid=4326))
    # "zoom to" box; east may exceed 180 for antimeridian countries
    bbox_west: Mapped[float] = mapped_column(Float)
    bbox_south: Mapped[float] = mapped_column(Float)
    bbox_east: Mapped[float] = mapped_column(Float)
    bbox_north: Mapped[float] = mapped_column(Float)
    search_text: Mapped[str] = mapped_column(Text)

    __table_args__ = (
        Index(
            "ix_countries_search_trgm",
            "search_text",
            postgresql_using="gin",
            postgresql_ops={"search_text": "gin_trgm_ops"},
        ),
    )


class Event(Base):
    __tablename__ = "events"
    id: Mapped[str] = mapped_column(String(16), primary_key=True)  # Wikidata QID
    title: Mapped[str] = mapped_column(Text)
    alt_names: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    description: Mapped[str | None] = mapped_column(Text)
    # Written text from data/reviews/events.toml: [{text, cites: [1-based index into citations]}]
    summary: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default=text("'[]'"))
    significance: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default=text("'[]'"))
    # [{title, url, licence, locator}] in order of first use
    citations: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default=text("'[]'"))
    ai_drafted: Mapped[bool] = mapped_column(Boolean, server_default=false())
    # Set when the review file changes the date: {note, cites, replaced_start, replaced_end}
    date_correction: Mapped[dict[str, Any] | None] = mapped_column(JSONB)

    start_year: Mapped[int] = mapped_column(Integer)
    start_month: Mapped[int | None] = mapped_column(SmallInteger)
    start_day: Mapped[int | None] = mapped_column(SmallInteger)
    start_precision: Mapped[str] = mapped_column(String(32))
    start_calendar: Mapped[str] = mapped_column(String(16))
    start_approximate: Mapped[bool] = mapped_column(Boolean, default=False)
    end_year: Mapped[int | None] = mapped_column(Integer)
    end_month: Mapped[int | None] = mapped_column(SmallInteger)
    end_day: Mapped[int | None] = mapped_column(SmallInteger)
    end_precision: Mapped[str | None] = mapped_column(String(32))
    end_calendar: Mapped[str | None] = mapped_column(String(16))
    end_approximate: Mapped[bool | None] = mapped_column(Boolean)
    date_property: Mapped[str] = mapped_column(String(16))
    date_uncertain: Mapped[bool] = mapped_column(Boolean, default=False)
    date_variants: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list)
    earliest: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    latest: Mapped[dict[str, Any] | None] = mapped_column(JSONB)

    category_id: Mapped[str] = mapped_column(ForeignKey("categories.id"))
    suggested_categories: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    instance_of: Mapped[list[dict[str, str]]] = mapped_column(JSONB, default=list)
    location_names: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    historical_context: Mapped[list[dict[str, str]]] = mapped_column(JSONB, default=list)
    participants: Mapped[list[dict[str, str]]] = mapped_column(JSONB, default=list)
    related: Mapped[list[dict[str, str]]] = mapped_column(JSONB, default=list)
    continent: Mapped[str | None] = mapped_column(String(32))
    period: Mapped[str] = mapped_column(String(32))
    content_notice: Mapped[bool] = mapped_column(Boolean, default=False)

    status: Mapped[str] = mapped_column(String(16))
    licence: Mapped[str] = mapped_column(String(32))
    retrieved: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    imported_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    search_text: Mapped[str] = mapped_column(Text)
    search_vector: Mapped[Any] = mapped_column(TSVECTOR)

    category: Mapped[Category] = relationship()
    locations: Mapped[list[EventLocation]] = relationship(
        back_populates="event", cascade="all, delete-orphan", order_by="EventLocation.position"
    )
    countries: Mapped[list[Country]] = relationship(secondary="event_countries")
    sources: Mapped[list[Source]] = relationship(cascade="all, delete-orphan")
    images: Mapped[list[EventImage]] = relationship(
        cascade="all, delete-orphan", order_by="EventImage.position"
    )

    __table_args__ = (
        CheckConstraint(STATUS_CHECK, name="ck_events_status"),
        CheckConstraint(
            "end_year IS NULL OR end_year >= start_year", name="ck_events_end_after_start"
        ),
        Index("ix_events_start_year", "start_year"),
        # overlap rule uses COALESCE(end_year, start_year) >= :from
        Index("ix_events_effective_end", text("COALESCE(end_year, start_year)")),
        Index("ix_events_category", "category_id"),
        Index("ix_events_status", "status"),
        Index("ix_events_continent", "continent"),
        Index("ix_events_search_vector", "search_vector", postgresql_using="gin"),
        Index(
            "ix_events_search_trgm",
            "search_text",
            postgresql_using="gin",
            postgresql_ops={"search_text": "gin_trgm_ops"},
        ),
    )


class EventLocation(Base):
    __tablename__ = "event_locations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    position: Mapped[int] = mapped_column(SmallInteger)
    geom: Mapped[Any] = mapped_column(Geometry("POINT", srid=4326, spatial_index=False))
    event: Mapped[Event] = relationship(back_populates="locations")

    __table_args__ = (
        Index("ix_event_locations_geom", "geom", postgresql_using="gist"),
        Index("ix_event_locations_event", "event_id"),
    )


class EventCountry(Base):
    __tablename__ = "event_countries"
    event_id: Mapped[str] = mapped_column(
        ForeignKey("events.id", ondelete="CASCADE"), primary_key=True
    )
    country_id: Mapped[str] = mapped_column(ForeignKey("countries.id"), primary_key=True)
    __table_args__ = (Index("ix_event_countries_country", "country_id"),)


class Source(Base):
    __tablename__ = "sources"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(16))
    url: Mapped[str] = mapped_column(Text)
    licence: Mapped[str] = mapped_column(String(32))
    use: Mapped[str] = mapped_column(String(32))
    retrieved: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (Index("ix_sources_event", "event_id"),)


class EventImage(Base):
    """Wikimedia Commons image with everything needed to credit it (SPEC §8).

    Only images whose licence passed the pipeline's policy are imported; the app links Wikimedia's
    own thumbnail (`thumb_url`) and always shows creator + licence + source.
    """

    __tablename__ = "event_images"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    position: Mapped[int] = mapped_column(SmallInteger)
    file: Mapped[str] = mapped_column(Text)
    page_url: Mapped[str] = mapped_column(Text)
    thumb_url: Mapped[str] = mapped_column(Text)
    width: Mapped[int] = mapped_column(Integer)
    height: Mapped[int] = mapped_column(Integer)
    creator: Mapped[str] = mapped_column(Text)
    credit: Mapped[str] = mapped_column(Text)
    licence: Mapped[str] = mapped_column(Text)
    licence_code: Mapped[str] = mapped_column(String(64))
    licence_url: Mapped[str | None] = mapped_column(Text)
    public_domain: Mapped[bool] = mapped_column(Boolean)
    share_alike: Mapped[bool] = mapped_column(Boolean)
    attribution_required: Mapped[bool] = mapped_column(Boolean)
    restrictions: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)
    retrieved: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        Index("ix_event_images_event", "event_id"),
        CheckConstraint(
            "public_domain OR licence_url IS NOT NULL", name="ck_event_images_licence_url"
        ),
        CheckConstraint(
            "thumb_url LIKE 'https://upload.wikimedia.org/%' "
            "OR thumb_url LIKE 'https://thumb.wikimedia.org/%'",
            name="ck_event_images_wikimedia",
        ),
    )


class Collection(Base):
    """A curated collection / guided journey (SPEC §13), from data/collections/collections.toml."""

    __tablename__ = "collections"
    slug: Mapped[str] = mapped_column(String(64), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    title: Mapped[str] = mapped_column(Text)
    subtitle: Mapped[str] = mapped_column(Text)
    intro: Mapped[str] = mapped_column(Text)  # owner-written; empty until then
    status: Mapped[str] = mapped_column(String(16))
    events: Mapped[list[CollectionEvent]] = relationship(
        order_by="CollectionEvent.position", cascade="all, delete-orphan"
    )
    __table_args__ = (CheckConstraint(STATUS_CHECK, name="ck_collections_status"),)


class CollectionEvent(Base):
    __tablename__ = "collection_events"
    collection_slug: Mapped[str] = mapped_column(
        ForeignKey("collections.slug", ondelete="CASCADE"), primary_key=True
    )
    position: Mapped[int] = mapped_column(SmallInteger, primary_key=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    __table_args__ = (Index("ix_collection_events_event", "event_id"),)


class ImportRun(Base):
    """Audit row per seed import (raw seed file → published tables)."""

    __tablename__ = "import_runs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_file: Mapped[str] = mapped_column(Text)
    seed_generated: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    events: Mapped[int] = mapped_column(Integer)
    countries: Mapped[int] = mapped_column(Integer)
