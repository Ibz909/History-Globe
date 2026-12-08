"""Natural Earth (public domain) -> line-delimited GeoJSON for tippecanoe.

Worldview: the default Natural Earth "de facto" admin-0 layers (see docs/ARCHITECTURE.md).
Only the attributes the map needs are kept, to keep tiles small.
"""

from __future__ import annotations

import hashlib
import json
from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx
import shapefile
from shapely.geometry import shape
from shapely.ops import polylabel

BASE_URL = "https://naciscdn.org/naturalearth"
USER_AGENT = "HistoryGlobe-pipeline/0.1 (educational, non-commercial)"

# Highest tile zoom we build. MapLibre overzooms beyond it.
MAX_TILE_ZOOM = 6


@dataclass(frozen=True)
class Dataset:
    name: str  # e.g. ne_10m_admin_0_countries
    scale: str  # 10m | 50m | 110m
    theme: str  # cultural | physical

    @property
    def url(self) -> str:
        return f"{BASE_URL}/{self.scale}/{self.theme}/{self.name}.zip"


DATASETS: tuple[Dataset, ...] = (
    Dataset("ne_10m_admin_0_countries", "10m", "cultural"),
    Dataset("ne_10m_admin_0_boundary_lines_land", "10m", "cultural"),
    Dataset("ne_10m_admin_0_boundary_lines_disputed_areas", "10m", "cultural"),
    Dataset("ne_10m_admin_0_disputed_areas", "10m", "cultural"),
    Dataset("ne_10m_populated_places_simple", "10m", "cultural"),
    Dataset("ne_10m_geography_marine_polys", "10m", "physical"),
    Dataset("ne_10m_coastline", "10m", "physical"),
)


def download(dataset: Dataset, raw_dir: Path, client: httpx.Client) -> Path:
    """Download a dataset zip once; later runs reuse the cached file."""
    target = raw_dir / f"{dataset.name}.zip"
    if target.exists():
        return target
    raw_dir.mkdir(parents=True, exist_ok=True)
    response = client.get(dataset.url, follow_redirects=True, timeout=120)
    response.raise_for_status()
    tmp = target.with_suffix(".part")
    tmp.write_bytes(response.content)
    tmp.rename(target)
    return target


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_version(zip_path: Path) -> str:
    """Natural Earth zips ship a <name>.VERSION.txt file."""
    import zipfile

    with zipfile.ZipFile(zip_path) as zf:
        name = next(n for n in zf.namelist() if n.endswith(".VERSION.txt"))
        return zf.read(name).decode().strip()


def _feature(
    geometry: dict[str, Any], properties: dict[str, Any], minzoom: int | None = None
) -> dict[str, Any]:
    feature: dict[str, Any] = {"type": "Feature", "geometry": geometry, "properties": properties}
    if minzoom is not None:
        feature["tippecanoe"] = {"minzoom": max(0, min(minzoom, MAX_TILE_ZOOM))}
    return feature


def _zoom(value: float | None) -> int:
    """Natural Earth zoom fields are floats and occasionally null (treated as 0)."""
    return int(value) if value is not None else 0


def read_records(zip_path: Path) -> Iterator[tuple[dict[str, Any], dict[str, Any]]]:
    with shapefile.Reader(str(zip_path)) as reader:
        for shape_record in reader.iterShapeRecords():
            yield shape_record.shape.__geo_interface__, shape_record.record.as_dict()


def country_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return _feature(
        geometry,
        {
            "adm0_a3": rec["ADM0_A3"],
            "name": rec["NAME"],
            "name_long": rec["NAME_LONG"],
            "type": rec["TYPE"],
            "sovereignt": rec["SOVEREIGNT"],
            "wikidata": rec["WIKIDATAID"],
            "mapcolor7": rec["MAPCOLOR7"],
        },
    )


def country_label_feature(rec: dict[str, Any]) -> dict[str, Any]:
    """One label point per country from Natural Earth's curated LABEL_X/LABEL_Y.

    This handles multi-part countries (one label, placed on the main part) and
    small countries (MIN_LABEL is the zoom at which the label should appear).
    """
    return _feature(
        {"type": "Point", "coordinates": [rec["LABEL_X"], rec["LABEL_Y"]]},
        {
            "adm0_a3": rec["ADM0_A3"],
            "name": rec["NAME"],
            "min_label": rec["MIN_LABEL"],
            "max_label": rec["MAX_LABEL"],
            "labelrank": rec["LABELRANK"],
        },
        minzoom=_zoom(rec["MIN_LABEL"]),
    )


def boundary_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return _feature(
        geometry,
        {
            "featurecla": rec["FEATURECLA"],
            "disputed": rec["FEATURECLA"] != "International boundary (verify)",
        },
        minzoom=_zoom(rec["MIN_ZOOM"]),
    )


def disputed_line_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return _feature(
        geometry,
        {"featurecla": rec["FEATURECLA"], "disputed": True},
        minzoom=_zoom(rec["MIN_ZOOM"]),
    )


def disputed_area_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return _feature(
        geometry,
        {"name": rec["NAME"], "featurecla": rec["featurecla"], "note": rec["NOTE_BRK"]},
    )


def city_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any] | None:
    min_zoom = round(rec["min_zoom"] or 0)
    if min_zoom > MAX_TILE_ZOOM:
        return None
    return _feature(
        geometry,
        {
            "name": rec["name"],
            "adm0_a3": rec["adm0_a3"],
            "capital": rec["adm0cap"] == 1,
            "min_zoom": rec["min_zoom"],
            "scalerank": rec["scalerank"],
            "pop_max": rec["pop_max"],
        },
        minzoom=min_zoom,
    )


def marine_label_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any] | None:
    """Sea/ocean name at the polygon's pole of inaccessibility (always inside the water body)."""
    name = rec["name"]
    if not name:
        return None
    polygon = shape(geometry)
    if polygon.geom_type == "MultiPolygon":
        polygon = max(polygon.geoms, key=lambda g: g.area)
    point = polylabel(polygon, tolerance=0.05)
    return _feature(
        {"type": "Point", "coordinates": [round(point.x, 4), round(point.y, 4)]},
        {
            "name": rec["label"] or name,
            "featurecla": rec["featurecla"],
            "scalerank": rec["scalerank"],
            "min_label": rec["min_label"],
        },
        minzoom=_zoom(rec["min_label"]),
    )


def coastline_feature(geometry: dict[str, Any], rec: dict[str, Any]) -> dict[str, Any]:
    return _feature(geometry, {}, minzoom=_zoom(rec["min_zoom"]))


def build_layers(raw_dir: Path) -> dict[str, list[dict[str, Any]]]:
    """Return {tile_layer_name: features}."""

    def path(name: str) -> Path:
        return raw_dir / f"{name}.zip"

    countries_zip = path("ne_10m_admin_0_countries")
    layers: dict[str, list[dict[str, Any]]] = {
        "countries": [country_feature(g, r) for g, r in read_records(countries_zip)],
        "country_labels": [country_label_feature(r) for _, r in read_records(countries_zip)],
        "boundaries": [
            boundary_feature(g, r)
            for g, r in read_records(path("ne_10m_admin_0_boundary_lines_land"))
        ]
        + [
            disputed_line_feature(g, r)
            for g, r in read_records(path("ne_10m_admin_0_boundary_lines_disputed_areas"))
        ],
        "disputed_areas": [
            disputed_area_feature(g, r)
            for g, r in read_records(path("ne_10m_admin_0_disputed_areas"))
        ],
        "marine_labels": [
            f
            for g, r in read_records(path("ne_10m_geography_marine_polys"))
            if (f := marine_label_feature(g, r)) is not None
        ],
        "coastline": [coastline_feature(g, r) for g, r in read_records(path("ne_10m_coastline"))],
        "cities": [
            f
            for g, r in read_records(path("ne_10m_populated_places_simple"))
            if (f := city_feature(g, r)) is not None
        ],
    }
    return layers


def write_geojsonseq(features: Iterable[dict[str, Any]], target: Path) -> int:
    count = 0
    with target.open("w", encoding="utf-8") as fh:
        for feature in features:
            fh.write(json.dumps(feature, ensure_ascii=False, separators=(",", ":")))
            fh.write("\n")
            count += 1
    return count
