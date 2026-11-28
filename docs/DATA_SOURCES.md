# Data sources

| Source | Used for | Licence | How it's fetched | Record |
|---|---|---|---|---|
| Natural Earth 5.1.1 (10m cultural + physical) | Countries, label points, borders, disputed areas, cities, coastline, sea/ocean names, country index (names in 26 languages, regions, boxes) | Public domain | `data-pipeline/basemap` downloads from `naciscdn.org` with a `HistoryGlobe-pipeline/0.1` User-Agent and caches in `data/raw/` | `data/reference/natural-earth.json` (URL, version, SHA-256, retrieval date) |
| Source Serif 4 (4.005R), Source Sans 3 (3.052R) | Web fonts + map label glyphs | SIL OFL 1.1 | `data-pipeline/basemap/fonts.py` from Adobe's GitHub releases | `data/reference/fonts.json` (URL, SHA-256) |
| Wikidata (Phase 2 design fixture, 18 events) | Titles, descriptions, dates, coordinates, countries | CC0 1.0 | `data-pipeline/fixtures/design_fixture.py` (Action API, ≤ 1 req/s, contact User-Agent) | `frontend/src/fixtures/designEvents.json` (QIDs, source URLs, retrieval date) |

Planned: the full Wikidata import (Phase 4), Wikimedia Commons (per-file licences, Phase 8).
No data is queried live from the browser.
