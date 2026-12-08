"""Cliopatria (Seshat, CC BY 4.0) -> polity polygons and label points, one row per time slice.

Each Cliopatria row gives one entity's territory for FromYear..ToYear inclusive. Entities nest:
a name in parentheses, e.g. "(Kingdom of England)", is a grouping whose `Components` are listed
again as their own rows with `MemberOf` pointing back to it. Only top-level rows (no `MemberOf`)
are drawn, so no land is painted twice for the same year.
"""

from __future__ import annotations

import json
import re
import zlib
from collections.abc import Iterator
from pathlib import Path
from typing import Any

from shapely.geometry import mapping, shape

from history.years import bce_signed_to_astronomical

COLOURS = 7  # the style reuses the 7 political-map fills; the index is stable per entity
QID = re.compile(r"^Q[1-9][0-9]*$")


def display_name(name: str) -> str:
    """'(Kingdom of England)' -> 'Kingdom of England' (parentheses mark a grouping)."""
    name = name.strip()
    if name.startswith("(") and name.endswith(")"):
        name = name[1:-1].strip()
    return name


def colour_index(key: str) -> int:
    return zlib.crc32(key.encode("utf-8")) % COLOURS


def is_top_level(props: dict[str, Any]) -> bool:
    return not (props.get("MemberOf") or "").strip()


def polity_properties(props: dict[str, Any]) -> dict[str, Any]:
    name = display_name(props["Name"])
    wikidata = (props.get("Wikidata") or "").strip()
    out: dict[str, Any] = {
        "name": name,
        "from": bce_signed_to_astronomical(int(props["FromYear"])),
        "to": bce_signed_to_astronomical(int(props["ToYear"])),
        "c": colour_index(name),
        "area": round(float(props.get("Area") or 0)),
    }
    if QID.match(wikidata):
        out["wd"] = wikidata
    if (props.get("Components") or "").strip():
        out["group"] = 1
    return out


def read_features(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))["features"]


def build(features: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Return (polygons, label points) for the top-level rows with a geometry."""
    polygons: list[dict[str, Any]] = []
    labels: list[dict[str, Any]] = []
    for feature in _top_level(features):
        props = polity_properties(feature["properties"])
        geom = shape(feature["geometry"])
        if geom.is_empty:
            continue
        polygons.append({"type": "Feature", "properties": props, "geometry": feature["geometry"]})
        # Label inside the largest part, so a polity with islands isn't labelled at sea.
        largest = max(getattr(geom, "geoms", [geom]), key=lambda g: g.area)
        point = largest.representative_point()
        labels.append({"type": "Feature", "properties": props, "geometry": mapping(point)})
    return polygons, labels


def _top_level(features: list[dict[str, Any]]) -> Iterator[dict[str, Any]]:
    for feature in features:
        if feature.get("geometry") and is_top_level(feature["properties"]):
            yield feature
