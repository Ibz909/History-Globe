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

PRECISION = {6: "millennium", 7: "century", 8: "decade", 9: "year", 10: "month", 11: "day"}
CALENDARS = {
    "http://www.wikidata.org/entity/Q1985727": "gregorian",
    "http://www.wikidata.org/entity/Q1985786": "julian",
}
_TIME = re.compile(r"^([+-])(\d+)-(\d{2})-(\d{2})T")


@dataclass(frozen=True)
class HistoricalDate:
    year: int  # astronomical
    month: int | None
    day: int | None
    precision: str
    calendar: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def historical_to_astronomical(year: int) -> int:
    """Wikidata JSON year (no year 0; -1 = 1 BCE) -> astronomical (0 = 1 BCE)."""
    if year == 0:
        raise ValueError("Historical numbering has no year 0")
    return year if year > 0 else year + 1


def parse_time(value: dict[str, Any]) -> HistoricalDate | None:
    """Parse a Wikidata JSON time datavalue. Returns None for precisions coarser than millennium."""
    match = _TIME.match(value["time"])
    precision_code = int(value["precision"])
    if not match or precision_code not in PRECISION:
        return None
    sign, year_s, month_s, day_s = match.groups()
    year = int(year_s) * (-1 if sign == "-" else 1)
    if year == 0:  # Wikidata uses year 0 only with coarse precisions; treat as undefined.
        return None
    month = int(month_s) if precision_code >= 10 and int(month_s) > 0 else None
    day = int(day_s) if precision_code >= 11 and int(day_s) > 0 else None
    return HistoricalDate(
        year=historical_to_astronomical(year),
        month=month,
        day=day,
        precision=PRECISION[precision_code],
        calendar=CALENDARS.get(value["calendarmodel"], "unknown"),
    )
