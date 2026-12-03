"""Pleiades (CC BY 3.0) -> dated points for ancient settlements.

A place's years come from its dated locations and names (`year_after_which`..`year_before_which`,
proleptic Julian, no year zero). Attestations that start in 1500 or later are modern-name records
("Rome", 1700-2100), so they are left out: the label covers the place's ancient attested span.
Only settlements with a precise location and at least one dated attestation are kept.
"""

from __future__ import annotations

import csv
from collections import defaultdict
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any

from history.years import bce_signed_to_astronomical

PLACE_TYPES = frozenset({"settlement"})
MODERN_FROM = 1500
DATED_FILES = ("location_points.csv", "location_polygons.csv", "names.csv")


def read_csv(path: Path) -> Iterator[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as fh:
        yield from csv.DictReader(fh)


def spans(rows: Iterable[dict[str, str]]) -> dict[str, list[tuple[int, int]]]:
    """place_id -> list of (after, before) spans in the source convention, modern ones dropped."""
    out: dict[str, list[tuple[int, int]]] = defaultdict(list)
    for row in rows:
        after, before = row.get("year_after_which", ""), row.get("year_before_which", "")
        if not after or not before:
            continue
        a, b = int(after), int(before)
        if a >= MODERN_FROM or a > b:
            continue
        out[row["place_id"]].append((a, b))
    return out


PLACES_MIN_TILE_ZOOM = 3


def place_feature(
    place: dict[str, str], place_spans: list[tuple[int, int]]
) -> dict[str, Any] | None:
    lat, lng = place.get("representative_latitude"), place.get("representative_longitude")
    if not place_spans or not lat or not lng or place.get("location_precision") != "precise":
        return None
    return {
        "type": "Feature",
        # The map shows ancient places from zoom 3.5 (basemapStyle.ts), so leave them out of the
        # world-scale tiles, which carry every era at once and are the heaviest.
        "tippecanoe": {"minzoom": PLACES_MIN_TILE_ZOOM},
        "properties": {
            "name": place["title"].strip(),
            "from": bce_signed_to_astronomical(min(a for a, _ in place_spans)),
            "to": bce_signed_to_astronomical(max(b for _, b in place_spans)),
            "pid": place["id"],
            # How often the place is attested: used only to pick which labels show first.
            "n": len(place_spans),
        },
        "geometry": {"type": "Point", "coordinates": [round(float(lng), 5), round(float(lat), 5)]},
    }


def build(raw_dir: Path) -> list[dict[str, Any]]:
    typed = {
        r["place_id"]
        for r in read_csv(raw_dir / "places_place_types.csv")
        if r["place_type"] in PLACE_TYPES
    }
    dated: dict[str, list[tuple[int, int]]] = defaultdict(list)
    for name in DATED_FILES:
        for pid, s in spans(read_csv(raw_dir / name)).items():
            dated[pid].extend(s)
    features = []
    for place in read_csv(raw_dir / "places.csv"):
        if place["id"] not in typed:
            continue
        feature = place_feature(place, dated.get(place["id"], []))
        if feature:
            features.append(feature)
    return features
