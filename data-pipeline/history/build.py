"""Build the historical geography tiles: Cliopatria + Pleiades -> GeoJSONSeq -> history.pmtiles.

Usage (from data-pipeline/):  uv run python -m history.build
Requires `tippecanoe` (>= 2.17) on PATH. Downloads are cached in data/raw/{cliopatria,pleiades}.
"""

from __future__ import annotations

import datetime as dt
import json
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import httpx

from basemap.natural_earth import sha256, write_geojsonseq
from history import cliopatria, pleiades

ROOT = Path(__file__).resolve().parents[2]
CLIO_DIR = ROOT / "data" / "raw" / "cliopatria"
PLEIADES_DIR = ROOT / "data" / "raw" / "pleiades"
BUILD_DIR = ROOT / "data" / "build" / "history"
REFERENCE_FILE = ROOT / "data" / "reference" / "historical-geography.json"
OUTPUT = ROOT / "frontend" / "public" / "map-assets" / "history.pmtiles"
MAX_TILE_ZOOM = 6
USER_AGENT = "HistoryGlobe/0.1 (https://github.com/Ibz909/History-Globe) httpx/0.29"

CLIO_VERSION = "v0.2.2"
CLIO_BASE = (
    f"https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/{CLIO_VERSION}"
)
CLIO_FILES = ("cliopatria.geojson.zip", "LICENSE.md")
PLEIADES_VERSION = "v4.1"
PLEIADES_BASE = (
    f"https://raw.githubusercontent.com/isawnyu/pleiades.datasets/{PLEIADES_VERSION}/data/gis"
)
PLEIADES_FILES = (
    "places.csv",
    "places_place_types.csv",
    *pleiades.DATED_FILES,
    "README.md",
)


def fetch(url: str, target: Path, client: httpx.Client) -> Path:
    if target.exists():
        return target
    target.parent.mkdir(parents=True, exist_ok=True)
    print(f"downloading {url}")
    with client.stream("GET", url, follow_redirects=True, timeout=120) as resp:
        resp.raise_for_status()
        tmp = target.with_suffix(target.suffix + ".part")
        with tmp.open("wb") as fh:
            for chunk in resp.iter_bytes():
                fh.write(chunk)
        tmp.rename(target)
    return target


def source(dataset: str, url: str, path: Path, version: str, licence: str, licence_url: str):
    return {
        "dataset": dataset,
        "url": url,
        "version": version,
        "sha256": sha256(path),
        "retrieved": dt.date.fromtimestamp(path.stat().st_mtime).isoformat(),
        "licence": licence,
        "licence_url": licence_url,
    }


def main() -> int:
    if shutil.which("tippecanoe") is None:
        print("tippecanoe not found on PATH (brew install tippecanoe)", file=sys.stderr)
        return 1

    with httpx.Client(headers={"User-Agent": USER_AGENT}) as client:
        clio = {f: fetch(f"{CLIO_BASE}/{f}", CLIO_DIR / f, client) for f in CLIO_FILES}
        pl = {f: fetch(f"{PLEIADES_BASE}/{f}", PLEIADES_DIR / f, client) for f in PLEIADES_FILES}

    geojson = CLIO_DIR / "cliopatria.geojson"
    if not geojson.exists():
        with zipfile.ZipFile(clio["cliopatria.geojson.zip"]) as zf:
            geojson.write_bytes(zf.read("cliopatria.geojson"))

    polygons, labels = cliopatria.build(cliopatria.read_features(geojson))
    places = pleiades.build(PLEIADES_DIR)

    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    layer_args: list[str] = []
    for layer, features in (
        ("polities", polygons),
        ("polity_labels", labels),
        ("ancient_places", places),
    ):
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
        # Never drop a feature: each row is one polity in one span of years, and a dropped row
        # would silently erase a state for those years. Simplify geometry instead.
        "-r1",
        "--no-feature-limit",
        "--no-tile-size-limit",
        "--detect-shared-borders",
        "--simplification=4",
        # Low zooms carry every era at once, so their tiles are the heaviest: 512-unit detail there
        # cut the largest world tile from about 1.1 MB to 0.7 MB (with ancient places from zoom
        # 3) and looked the same on screen (Phase 10b).
        "--low-detail=9",
        "--name=History Globe historical geography",
        "--attribution=Cliopatria (Seshat, CC BY 4.0); Pleiades (CC BY 3.0)",
        "--quiet",
        *layer_args,
    ]
    subprocess.run(cmd, check=True, cwd=ROOT)

    reference = {
        "max_tile_zoom": MAX_TILE_ZOOM,
        "years": "astronomical in the tiles (1 BCE = 0); sources use signed years, no year zero",
        "sources": [
            source(
                "Cliopatria cliopatria.geojson",
                f"{CLIO_BASE}/cliopatria.geojson.zip",
                clio["cliopatria.geojson.zip"],
                CLIO_VERSION,
                "CC BY 4.0",
                "https://creativecommons.org/licenses/by/4.0/",
            ),
            *(
                source(
                    f"Pleiades {f}",
                    f"{PLEIADES_BASE}/{f}",
                    pl[f],
                    PLEIADES_VERSION,
                    "CC BY 3.0",
                    "https://creativecommons.org/licenses/by/3.0/",
                )
                for f in PLEIADES_FILES
                if f.endswith(".csv")
            ),
        ],
    }
    REFERENCE_FILE.write_text(json.dumps(reference, indent=2) + "\n", encoding="utf-8")
    size_mb = OUTPUT.stat().st_size / 1_000_000
    print(f"wrote {OUTPUT.relative_to(ROOT)} ({size_mb:.1f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
