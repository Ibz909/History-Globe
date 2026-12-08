"""Repository paths used by the pipeline."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
RAW_WIKIDATA = DATA / "raw" / "wikidata"
MANIFESTS = DATA / "manifests"
CANDIDATES = MANIFESTS / "candidates.toml"
MANIFEST = MANIFESTS / "events.toml"
REFERENCE = DATA / "reference"
SEED = DATA / "seed"
NATURAL_EARTH_RAW = DATA / "raw" / "natural-earth"
