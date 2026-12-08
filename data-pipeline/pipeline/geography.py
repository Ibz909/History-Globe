"""Modern-country and continent lookups from Natural Earth (public domain, default worldview).

* Modern countries: Wikidata P17 values are matched to Natural Earth admin-0 countries through
  Natural Earth's own WIKIDATAID field. P17 values that are not modern countries (e.g.
  "Byzantine Empire") are kept separately as historical context, never mixed in.
* Continent: the event's own point, tested against Natural Earth country polygons. Points at sea
  (naval battles) fall back to the matched modern country's continent, then to Wikidata P30.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import shapefile
from shapely.geometry import Point, shape
from shapely.geometry.base import BaseGeometry
from shapely.strtree import STRtree

# Natural Earth CONTINENT values that are continents in our sense.
CONTINENTS = {"Africa", "Asia", "Europe", "North America", "South America", "Oceania", "Antarctica"}


@dataclass(frozen=True)
class NECountry:
    id: str  # ADM0_A3
    name: str
    wikidata: str
    continent: str


class Geography:
    def __init__(self, countries: list[tuple[NECountry, BaseGeometry]]) -> None:
        self.by_wikidata = {c.wikidata: c for c, _ in countries if c.wikidata}
        self._owners = [c for c, _ in countries]
        self._polygons = [g for _, g in countries]
        self._tree = STRtree(self._polygons)

    @classmethod
    def from_natural_earth(cls, countries_zip: Path) -> Geography:
        countries: list[tuple[NECountry, BaseGeometry]] = []
        with shapefile.Reader(str(countries_zip)) as reader:
            for sr in reader.iterShapeRecords():
                rec = sr.record.as_dict()
                country = NECountry(
                    id=rec["ADM0_A3"],
                    name=rec["NAME"],
                    wikidata=rec["WIKIDATAID"],
                    continent=rec["CONTINENT"],
                )
                countries.append((country, shape(sr.shape.__geo_interface__)))
        return cls(countries)

    def country_at(self, lng: float, lat: float) -> NECountry | None:
        point = Point(lng, lat)
        for index in self._tree.query(point):
            if self._polygons[index].covers(point):
                return self._owners[index]
        return None

    def continent_for(
        self,
        points: list[tuple[float, float]],
        modern: list[NECountry],
        p30_labels: list[str],
        place_countries: list[NECountry] | None = None,
    ) -> str | None:
        """Event point → modern country → Wikidata P30 → the event's location item's country.

        The location-item step only classifies the continent for coverage; it never creates a
        map point for the event.
        """
        for lng, lat in points:
            country = self.country_at(lng, lat)
            if country and country.continent in CONTINENTS:
                return country.continent
        for country in modern:
            if country.continent in CONTINENTS:
                return country.continent
        for label in p30_labels:
            # Wikidata uses "Australia" for the continent in some items.
            name = {"Australia": "Oceania", "Australian continent": "Oceania"}.get(label, label)
            if name in CONTINENTS:
                return name
        for country in place_countries or []:
            if country.continent in CONTINENTS:
                return country.continent
        return None


def split_countries(
    p17: list[dict[str, Any]], geo: Geography, labels: dict[str, str]
) -> tuple[list[NECountry], list[dict[str, str]]]:
    """(modern countries, historical context) from P17 statement values."""
    modern: list[NECountry] = []
    historical: list[dict[str, str]] = []
    for value in p17:
        qid = value["id"]
        if qid in geo.by_wikidata:
            if geo.by_wikidata[qid] not in modern:
                modern.append(geo.by_wikidata[qid])
        elif qid in labels:
            historical.append({"qid": qid, "label": labels[qid]})
    return modern, historical
