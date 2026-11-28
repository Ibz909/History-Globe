# Data sources

| Source | Used for | Licence | How it's fetched | Record |
|---|---|---|---|---|
| Natural Earth 5.1.1 (10m cultural) | Countries, label points, borders, disputed areas, cities | Public domain | `data-pipeline/basemap` downloads from `naciscdn.org` with a `HistoryGlobe-pipeline/0.1` User-Agent and caches in `data/raw/` | `data/reference/natural-earth.json` (URL, version, SHA-256, retrieval date) |
| Noto Sans Regular / Bold | Map label glyphs | SIL OFL 1.1 | `data-pipeline/basemap/fonts.py`, pinned commit of `notofonts/notofonts.github.io` | `NOTO_COMMIT` in `fonts.py` |

Planned (not yet used): Wikidata (CC0, Phase 4), Wikimedia Commons (per-file licences, Phase 8).
No data is queried live from the browser.
