# Data sources

| Source | Used for | Licence | How it's fetched | Record |
|---|---|---|---|---|
| Natural Earth 5.1.1 (10m cultural + physical) | Countries, label points, borders, disputed areas, cities, coastline, sea/ocean names, country index (names in 26 languages, regions, boxes) | Public domain | `data-pipeline/basemap` downloads from `naciscdn.org` with a `HistoryGlobe-pipeline/0.1` User-Agent and caches in `data/raw/` | `data/reference/natural-earth.json` (URL, version, SHA-256, retrieval date) |
| Source Serif 4 (4.005R), Source Sans 3 (3.052R) | Web fonts + map label glyphs | SIL OFL 1.1 | `data-pipeline/basemap/fonts.py` from Adobe's GitHub releases | `data/reference/fonts.json` (URL, SHA-256) |
| Wikidata (seed dataset; 433 events since Phase 8a) | Titles, aliases, descriptions, dates, coordinates, countries, participants, related events | CC0 1.0 | `data-pipeline/pipeline/build.py` (Action API, ≤ 1 req/s, maxlag, retries, on-disk cache) from the curated `data/manifests/events.toml` | `data/seed/events.json` (per-record Wikidata URL + retrieval time) and `data/seed/report.md` |
| Wikidata (Phase 2 design fixture, 18 events; removed in Phase 5) | Titles, descriptions, dates, coordinates, countries | CC0 1.0 | `data-pipeline/fixtures/design_fixture.py` (Action API, ≤ 1 req/s, contact User-Agent) | `frontend/src/fixtures/designEvents.json` (QIDs, source URLs, retrieval date) |

| Wikimedia Commons (event images, Phase 8a) | One image per event where Wikidata links one and its licence passes the policy | Per file: PD, CC0, CC BY, CC BY-SA | `pipeline/commons.py` via the Commons API (same User-Agent, rate limit, backoff; cached per file) | `images[]` in `data/seed/events.json` (creator, licence, URL, source page, retrieval time) |

English Wikipedia article URLs are stored as reference links only (CC BY-SA 4.0); no text is copied.
No data is queried live from the browser.

## Historical geography candidates (Phase 9, checked 2026-12-02)
Each licence was read on the project's own site or licence file. Policy (owner, 2026-12-02):
non-commercial and copyleft datasets are rejected, as for images. **Used (owner, 2026-12-02):**
Cliopatria and Pleiades; files and checksums in `data/reference/historical-geography.json`.

| Dataset | What it is | Licence (where checked) | Verdict |
|---|---|---|---|
| [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) v0.2.2 (Seshat) | ~1,600 polities, ~14K rows of polygons, 3400 BCE–2024 CE; per row: name, FromYear/ToYear, area, Wikipedia page, Wikidata id. Peer-reviewed description: [Scientific Data 2025](https://doi.org/10.1038/s41597-025-04516-9). 47 MB zipped GeoJSON | **CC BY 4.0** (`LICENSE.md` in the repository) | **Acceptable.** The authors say the maps are "only one version" of past territory and borders are uncertain, so they must be labelled approximate. Years checked 2026-12-02: negative = BCE with no year 0 (README; Han from −206, Augustus from −27); a few rows end at 0 before rows starting at 1 |
| [Pleiades](https://pleiades.stoa.org/downloads) (ISAW NYU) | Gazetteer of ancient places (points, names, time periods); quarterly numbered releases | **CC BY 3.0** (download page and the `pleiades.datasets` README; GitHub reports the licence file as non-standard) | **Acceptable** for ancient place labels; cite the numbered release |
| [OpenHistoricalMap](https://www.openhistoricalmap.org/copyright) | Community-mapped historical features and boundaries with start/end dates | **CC0**, except individual features tagged CC BY / CC BY-SA | **Acceptable**, but coverage is community-made and uneven; not measured yet |
| [historical-basemaps](https://github.com/aourednik/historical-basemaps) (A. Ourednik) | World borders at selected years | **GPL-3.0** (repository licence) | **Rejected:** copyleft. The README also says it was compiled from varied sources (some only via the Wayback Machine) and should be verified before academic use |
| [CShapes 2.0](https://icr.ethz.ch/data/cshapes/) (ETH Zurich) | State borders and capitals 1886–2019 (Europe from 1816) | **CC BY-NC-SA 4.0** (project page) | **Rejected:** non-commercial |
| Routes (e.g. the Silk Road) | — | No licensed dataset found | Deferred |

