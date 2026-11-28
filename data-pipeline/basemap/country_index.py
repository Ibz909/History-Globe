"""Country index for search, panels and "zoom to" (Natural Earth admin-0, public domain).

One record per country with names (incl. 26 translations, used as alternative names for search),
region, label point and a "zoom to" bounding box. Pure functions; I/O lives in build.py.
"""

from __future__ import annotations

from typing import Any

Ring = list[tuple[float, float]]

# Natural Earth name fields used as search aliases (translations + alternatives).
LANG_FIELDS = [
    "NAME_AR",
    "NAME_BN",
    "NAME_DE",
    "NAME_EN",
    "NAME_ES",
    "NAME_FA",
    "NAME_FR",
    "NAME_EL",
    "NAME_HE",
    "NAME_HI",
    "NAME_HU",
    "NAME_ID",
    "NAME_IT",
    "NAME_JA",
    "NAME_KO",
    "NAME_NL",
    "NAME_PL",
    "NAME_PT",
    "NAME_RU",
    "NAME_SV",
    "NAME_TR",
    "NAME_UK",
    "NAME_UR",
    "NAME_VI",
    "NAME_ZH",
    "NAME_ZHT",
]
ALIAS_FIELDS = ("NAME_LONG", "FORMAL_EN", "NAME_ALT", "NAME_SORT", "BRK_NAME", "GEOUNIT", "ABBREV")


def _outer_rings(geometry: dict[str, Any]) -> list[Ring]:
    if geometry["type"] == "Polygon":
        return [[(x, y) for x, y in geometry["coordinates"][0]]]
    if geometry["type"] == "MultiPolygon":
        return [[(x, y) for x, y in poly[0]] for poly in geometry["coordinates"]]
    return []


def _area(ring: Ring) -> float:
    """Planar shoelace area in degrees² (only used to compare parts of one country)."""
    return abs(
        sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1], strict=True))
        / 2
    )


def _bbox(ring: Ring) -> tuple[float, float, float, float]:
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return min(xs), min(ys), max(xs), max(ys)


def zoom_bbox(geometry: dict[str, Any], near_factor: float = 1.5) -> list[float]:
    """Bounding box for "zoom to": the largest part plus parts close to it.

    Far-flung parts (e.g. France's overseas departments) are left out so "zoom to France" shows
    metropolitan France rather than half the planet. Parts on the other side of the antimeridian
    are shifted by 360° so Russia or Fiji get a tight box; east may then exceed 180 (MapLibre
    accepts that in fitBounds).
    """
    rings = _outer_rings(geometry)
    if not rings:
        raise ValueError("geometry has no polygons")
    main = max(rings, key=_area)
    mx0, my0, mx1, my1 = _bbox(main)
    cx, cy = (mx0 + mx1) / 2, (my0 + my1) / 2
    reach = max(mx1 - mx0, my1 - my0, 2.0) * near_factor

    boxes = []
    for ring in rings:
        x0, y0, x1, y1 = _bbox(ring)
        # Compare across the antimeridian by choosing the closer of x and x±360.
        shift = min((0.0, 360.0, -360.0), key=lambda s: abs((x0 + x1) / 2 + s - cx))
        x0, x1 = x0 + shift, x1 + shift
        if abs((x0 + x1) / 2 - cx) <= reach and abs((y0 + y1) / 2 - cy) <= reach:
            boxes.append((x0, y0, x1, y1))

    west = min(b[0] for b in boxes)
    east = max(b[2] for b in boxes)
    if west < -180:  # keep west in [-180, 180)
        west, east = west + 360, east + 360
    return [
        round(west, 3),
        round(min(b[1] for b in boxes), 3),
        round(east, 3),
        round(max(b[3] for b in boxes), 3),
    ]


def aliases(rec: dict[str, Any]) -> list[str]:
    """Alternative and translated names, without duplicates of the main name."""
    seen = {rec["NAME"].casefold()}
    out: list[str] = []
    for field in (*ALIAS_FIELDS, *LANG_FIELDS):
        value = rec.get(field)
        if isinstance(value, str) and value.strip() and value.casefold() not in seen:
            seen.add(value.casefold())
            out.append(value.strip())
    return out


def country_record(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": rec["ADM0_A3"],
        "name": rec["NAME"],
        "nameLong": rec["NAME_LONG"],
        "aliases": aliases(rec),
        "type": rec["TYPE"],
        "sovereign": rec["SOVEREIGNT"],
        "continent": rec["CONTINENT"],
        "region": rec["REGION_UN"],
        "subregion": rec["SUBREGION"],
        "wikidata": rec["WIKIDATAID"] or None,
        "label": [round(rec["LABEL_X"], 4), round(rec["LABEL_Y"], 4)],
        "bbox": zoom_bbox(geometry),
    }
