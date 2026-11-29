"""Seed record schema (SPEC §6 subset that Wikidata facts can support honestly).

Validation here is the pipeline's contract with the Phase 5 importer: a record that fails it is
rejected and listed in the report, never silently dropped or "fixed".
"""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

CATEGORY_IDS = (
    "wars",
    "politics",
    "empires",
    "science",
    "inventions",
    "exploration",
    "art",
    "religion",
    "disasters",
    "economy",
    "social",
    "space",
)
Category = Literal[
    "wars",
    "politics",
    "empires",
    "science",
    "inventions",
    "exploration",
    "art",
    "religion",
    "disasters",
    "economy",
    "social",
    "space",
]
Status = Literal["imported", "pending_review", "verified", "disputed", "rejected"]
Precision = Literal[
    "hundred-thousand-years",
    "ten-thousand-years",
    "millennium",
    "century",
    "decade",
    "year",
    "month",
    "day",
]
Continent = Literal[
    "Africa", "Asia", "Europe", "North America", "South America", "Oceania", "Antarctica"
]
QID = re.compile(r"^Q[1-9]\d*$")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class DateValue(Strict):
    year: int  # astronomical (1 BCE = 0)
    month: int | None = Field(default=None, ge=1, le=12)
    day: int | None = Field(default=None, ge=1, le=31)
    precision: Precision
    calendar: Literal["gregorian", "julian", "unknown"]
    approximate: bool = False

    @model_validator(mode="after")
    def parts_match_precision(self) -> DateValue:
        if self.day is not None and (self.month is None or self.precision != "day"):
            raise ValueError("day given without month/day precision")
        if self.month is not None and self.precision not in ("month", "day"):
            raise ValueError("month given with coarser precision")
        return self

    @property
    def sort_key(self) -> tuple[int, int, int]:
        return (self.year, self.month or 0, self.day or 0)


class Linked(Strict):
    """A linked Wikidata item (id + English label at retrieval time)."""

    qid: str
    label: str

    @field_validator("qid")
    @classmethod
    def is_qid(cls, v: str) -> str:
        if not QID.match(v):
            raise ValueError(f"not a QID: {v}")
        return v


class Location(Strict):
    lng: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-90, le=90)
    precision: Literal["point"] = "point"  # only the event's own P625 is used (no fallbacks)
    source: Literal["P625"] = "P625"


class ModernCountry(Strict):
    id: str = Field(pattern=r"^[A-Z0-9]{3}$")  # Natural Earth ADM0_A3
    name: str
    wikidata: str


class Related(Linked):
    relation: Literal["part_of", "follows", "followed_by", "has_part"]


class Source(Strict):
    kind: Literal["wikidata", "wikipedia"]
    url: str = Field(pattern=r"^https://")
    licence: str
    use: Literal["facts", "reference link only"]
    retrieved: str | None = None


class Image(Strict):
    """A Wikimedia Commons image whose licence passed the policy in pipeline/commons.py."""

    file: str = Field(pattern=r"^File:")
    page_url: str = Field(pattern=r"^https://commons\.wikimedia\.org/")
    thumb_url: str = Field(pattern=r"^https://(upload|thumb)\.wikimedia\.org/[^?]+$")
    width: int = Field(ge=0)
    height: int = Field(ge=0)
    creator: str = Field(min_length=1)
    credit: str
    licence: str = Field(min_length=1)
    licence_code: str
    licence_url: str | None
    public_domain: bool
    share_alike: bool
    attribution_required: bool
    restrictions: str
    description: str
    retrieved: str

    @model_validator(mode="after")
    def licence_is_usable(self) -> Image:
        if not self.public_domain and not self.licence_url:
            raise ValueError("a non-PD image needs a licence URL")
        return self


class Event(Strict):
    id: str
    wikidata_id: str
    title: str = Field(min_length=1)
    alt_names: list[str]
    description: str | None  # Wikidata description (CC0)
    summary: None = None  # no prose in Phase 4 (owner decision)
    significance: None = None
    start: DateValue
    end: DateValue | None
    date_property: str
    date_uncertain: bool  # Wikidata holds several different values
    date_variants: list[DateValue]
    earliest: DateValue | None
    latest: DateValue | None
    category: Category
    suggested_categories: list[Category]  # from instance-of mapping, for review
    instance_of: list[Linked]
    locations: list[Location]
    location_names: list[str]
    modern_countries: list[ModernCountry]
    historical_context: list[Linked]
    continent: Continent | None
    period: str
    participants: list[Linked]
    related: list[Related]
    content_notice: bool
    images: list[Image]
    sources: list[Source] = Field(min_length=1)
    licence: Literal["CC0-1.0"]
    status: Status
    retrieved: str

    @model_validator(mode="after")
    def consistent(self) -> Event:
        if not QID.match(self.id) or self.id != self.wikidata_id:
            raise ValueError("id must be the Wikidata QID")
        if self.end is not None and self.end.sort_key < self.start.sort_key:
            raise ValueError("end date is before start date")
        if self.status == "verified":
            raise ValueError("only the owner may set 'verified'")
        if not any(s.kind == "wikidata" and s.use == "facts" for s in self.sources):
            raise ValueError("facts must cite their Wikidata source")
        return self
