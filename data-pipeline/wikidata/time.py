"""Wikidata time values -> internal date model.

Verified 2026-11-28 on Q31900 (Battle of Marathon, 490 BCE):
  * the JSON API (wbgetentities / EntityData) uses HISTORICAL year numbering: "-0490-..." = 490 BCE,
    and keeps the date in the calendar model it was entered in (here Julian, Q1985786);
  * SPARQL/RDF returns "-0489-09-07": ASTRONOMICAL numbering, converted to proleptic Gregorian.
This module reads the JSON form. Internally, years are astronomical (1 BCE = 0).
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from typing import Any

# Wikidata precision codes we keep. Coarser than 100,000 years is geology, not history.
PRECISION = {
    4: "hundred-thousand-years",
    5: "ten-thousand-years",
    6: "millennium",
    7: "century",
    8: "decade",
    9: "year",
    10: "month",
    11: "day",
}
CALENDARS = {
    "http://www.wikidata.org/entity/Q1985727": "gregorian",
    "http://www.wikidata.org/entity/Q1985786": "julian",
}
CIRCA = "Q5727902"  # P1480 "sourcing circumstances" = circa
_TIME = re.compile(r"^([+-])(\d+)-(\d{2})-(\d{2})T")


@dataclass(frozen=True)
class HistoricalDate:
    year: int  # astronomical
    month: int | None
    day: int | None
    precision: str
    calendar: str
    approximate: bool = False

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @property
    def sort_key(self) -> tuple[int, int, int]:
        return (self.year, self.month or 0, self.day or 0)


def historical_to_astronomical(year: int) -> int:
    """Wikidata JSON year (no year 0; -1 = 1 BCE) -> astronomical (0 = 1 BCE)."""
    if year == 0:
        raise ValueError("Historical numbering has no year 0")
    return year if year > 0 else year + 1


def parse_time(value: dict[str, Any], approximate: bool = False) -> HistoricalDate | None:
    """Parse a Wikidata JSON time datavalue. None for unsupported precision or year 0."""
    match = _TIME.match(value["time"])
    precision_code = int(value["precision"])
    if not match or precision_code not in PRECISION:
        return None
    sign, year_s, month_s, day_s = match.groups()
    year = int(year_s) * (-1 if sign == "-" else 1)
    if year == 0:  # not valid in historical numbering
        return None
    month = int(month_s) if precision_code >= 10 and int(month_s) > 0 else None
    day = int(day_s) if precision_code >= 11 and int(day_s) > 0 else None
    return HistoricalDate(
        year=historical_to_astronomical(year),
        month=month,
        day=day,
        precision=PRECISION[precision_code],
        calendar=CALENDARS.get(value["calendarmodel"], "unknown"),
        # Anything coarser than a millennium is inherently approximate.
        approximate=approximate or precision_code <= 5,
    )


def _qualifier_ids(claim: dict[str, Any], prop: str) -> list[str]:
    return [
        q["datavalue"]["value"]["id"]
        for q in claim.get("qualifiers", {}).get(prop, [])
        if q.get("snaktype") == "value"
    ]


def _qualifier_time(claim: dict[str, Any], prop: str) -> HistoricalDate | None:
    for q in claim.get("qualifiers", {}).get(prop, []):
        if q.get("snaktype") == "value" and (d := parse_time(q["datavalue"]["value"])):
            return d
    return None


@dataclass(frozen=True)
class DateClaim:
    date: HistoricalDate
    rank: str
    earliest: HistoricalDate | None  # P1319 qualifier
    latest: HistoricalDate | None  # P1326 qualifier


def parse_time_claim(claim: dict[str, Any]) -> DateClaim | None:
    """A full time statement: value + rank + circa / earliest / latest qualifiers."""
    snak = claim["mainsnak"]
    if snak.get("snaktype") != "value" or claim.get("rank") == "deprecated":
        return None
    circa = CIRCA in _qualifier_ids(claim, "P1480")
    date = parse_time(snak["datavalue"]["value"], approximate=circa)
    if date is None:
        return None
    return DateClaim(
        date=date,
        rank=claim.get("rank", "normal"),
        earliest=_qualifier_time(claim, "P1319"),
        latest=_qualifier_time(claim, "P1326"),
    )
