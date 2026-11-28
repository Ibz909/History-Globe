"""Build the basemap: Natural Earth -> GeoJSONSeq -> tippecanoe -> PMTiles.

Usage (from data-pipeline/):  uv run python -m basemap.build
Requires `tippecanoe` (>= 2.17, writes .pmtiles directly) on PATH.
"""

from __future__ import annotations

import datetime as dt
import json
import shutil
import subprocess
import sys
from pathlib import Path

import httpx

from basemap.country_index import country_record
from basemap.fonts import download_fonts
from basemap.natural_earth import (
    DATASETS,
    MAX_TILE_ZOOM,
    USER_AGENT,
    build_layers,
    download,
    read_records,
    read_version,
    sha256,
    write_geojsonseq,
)

ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / "data" / "raw" / "natural-earth"
FONT_DIR = ROOT / "data" / "raw" / "fonts"
BUILD_DIR = ROOT / "data" / "build" / "basemap"
REFERENCE_FILE = ROOT / "data" / "reference" / "natural-earth.json"
FONTS_REFERENCE_FILE = ROOT / "data" / "reference" / "fonts.json"
COUNTRY_INDEX = ROOT / "frontend" / "src" / "data" / "countries.json"
OUTPUT = ROOT / "frontend" / "public" / "map-assets" / "basemap.pmtiles"


def main() -> int:
    if shutil.which("tippecanoe") is None:
        print("tippecanoe not found on PATH (brew install tippecanoe)", file=sys.stderr)
        return 1

    with httpx.Client(headers={"User-Agent": USER_AGENT}) as client:
        zips = {d.name: download(d, RAW_DIR, client) for d in DATASETS}
        font_records = download_fonts(FONT_DIR, client)

    sources = [
        {
            "dataset": d.name,
            "url": d.url,
            "version": read_version(zips[d.name]),
            "sha256": sha256(zips[d.name]),
            "retrieved": dt.date.fromtimestamp(zips[d.name].stat().st_mtime).isoformat(),
            "licence": "Public domain (Natural Earth terms of use)",
            "licence_url": "https://www.naturalearthdata.com/about/terms-of-use/",
        }
        for d in DATASETS
    ]

    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    layer_args: list[str] = []
    for layer, features in build_layers(RAW_DIR).items():
        target = BUILD_DIR / f"{layer}.geojsonl"
        count = write_geojsonseq(features, target)
        print(f"{layer:16} {count:6} features")
        layer_args += ["-L", f"{layer}:{target.relative_to(ROOT)}"]

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "tippecanoe",
        "-o",
        str(OUTPUT.relative_to(ROOT)),
        "--force",
        "--read-parallel",
        "-Z0",
        f"-z{MAX_TILE_ZOOM}",
        "-r1",  # never drop points by density: label/city visibility is decided in the style
        "--detect-shared-borders",
        "--no-tile-size-limit",
        "--name=History Globe basemap",
        "--attribution=Natural Earth (public domain)",
        "--quiet",
        *layer_args,
    ]
    subprocess.run(cmd, check=True, cwd=ROOT)  # relative paths keep local dirs out of metadata

    REFERENCE_FILE.parent.mkdir(parents=True, exist_ok=True)
    REFERENCE_FILE.write_text(
        json.dumps(
            {"worldview": "default (de facto)", "max_tile_zoom": MAX_TILE_ZOOM, "sources": sources},
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    countries = sorted(
        (country_record(g, r) for g, r in read_records(RAW_DIR / "ne_10m_admin_0_countries.zip")),
        key=lambda c: c["name"],
    )
    COUNTRY_INDEX.parent.mkdir(parents=True, exist_ok=True)
    COUNTRY_INDEX.write_text(
        json.dumps(
            {
                "source": "Natural Earth 5.1.1 admin-0 countries (public domain), "
                "default worldview",
                "countries": countries,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"country index: {len(countries)} countries")
    FONTS_REFERENCE_FILE.write_text(json.dumps(font_records, indent=2) + "\n", encoding="utf-8")
    size_mb = OUTPUT.stat().st_size / 1_000_000
    print(f"wrote {OUTPUT.relative_to(ROOT)} ({size_mb:.1f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
