# Data sources

| Source | Used for | Licence | How it's fetched | Record |
|---|---|---|---|---|
| Natural Earth 5.1.1 (10m cultural + physical) | Countries, label points, borders, disputed areas, cities, coastline, sea/ocean names, country index (names in 26 languages, regions, boxes) | Public domain | `data-pipeline/basemap` downloads from `naciscdn.org` with a `HistoryGlobe-pipeline/0.1` User-Agent and caches in `data/raw/` | `data/reference/natural-earth.json` (URL, version, SHA-256, retrieval date) |
| Source Serif 4 (4.005R), Source Sans 3 (3.052R) | Web fonts + map label glyphs | SIL OFL 1.1 | `data-pipeline/basemap/fonts.py` from Adobe's GitHub releases | `data/reference/fonts.json` (URL, SHA-256) |
| Wikidata (seed dataset, 176 events; Phase 4) | Titles, aliases, descriptions, dates, coordinates, countries, participants, related events | CC0 1.0 | `data-pipeline/pipeline/build.py` (Action API, ≤ 1 req/s, maxlag, retries, on-disk cache) from the curated `data/manifests/events.toml` | `data/seed/events.json` (per-record Wikidata URL + retrieval time) and `data/seed/report.md` |
| Wikidata (Phase 2 design fixture, 18 events; removed in Phase 5) | Titles, descriptions, dates, coordinates, countries | CC0 1.0 | `data-pipeline/fixtures/design_fixture.py` (Action API, ≤ 1 req/s, contact User-Agent) | `frontend/src/fixtures/designEvents.json` (QIDs, source URLs, retrieval date) |

| Wikimedia Commons (event images, Phase 8a) | One image per event where Wikidata links one and its licence passes the policy | Per file: PD, CC0, CC BY, CC BY-SA | `pipeline/commons.py` via the Commons API (same User-Agent, rate limit, backoff; cached per file) | `images[]` in `data/seed/events.json` (creator, licence, URL, source page, retrieval time) |

English Wikipedia article URLs are stored as reference links only (CC BY-SA 4.0); no text is copied.
Planned: Wikimedia Commons images (per-file licences, Phase 8).
No data is queried live from the browser.
