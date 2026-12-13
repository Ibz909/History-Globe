# Architecture decisions

Short ADR-style entries. Newest last. Status is `accepted` unless noted.

## ADR-001 — Monorepo with independent parts (Phase 1)
`frontend/` (npm), `backend/` and `data-pipeline/` (separate `uv` projects, Python 3.13), `data/`, `docs/`.
A root `package.json` only runs tasks; it has no dependencies. No npm/uv workspaces: the parts share
no code yet, so a workspace would add tooling without benefit.

## ADR-002 — Versions (approved 2026-11-28)
- **MapLibre GL JS v6** (6.20.x), not v5. v6 has been the current major since July 2026, and v5 now
  only gets patches. The v6 changes that affect us are an ESM-only build, named imports and an explicit
  worker URL (ADR-006). The globe and `setProjection` APIs are unchanged.
- **TypeScript 6.0.x**, not 7.x. typescript-eslint 8.74 supports only `typescript <6.1`. Revisit
  when typescript-eslint supports TS 7.
- **Node 24 LTS** (maintenance LTS until April 2028), pinned in `.nvmrc` and `engines`.
- React 19.3, Vite 8.4, Tailwind 4.3, React Router 8.5 (library mode), Vitest 5.1, ESLint 10.
- Python 3.13, FastAPI 0.165, Pydantic 2.14, Ruff 0.17, Pytest 9.2. The backend tests use `httpx2`,
  as Starlette's TestClient now recommends.

## ADR-003 — Basemap: Natural Earth → PMTiles, self-hosted (Phase 1)
- Source: Natural Earth 5.1.1, 10m admin-0 countries, land boundary lines, disputed-area lines and
  polygons, and populated places (simple). Public domain. URLs, versions and SHA-256 checksums are
  recorded in `data/reference/natural-earth.json`.
- `data-pipeline/basemap` converts the shapefiles with `pyshp` (no GDAL) into line-delimited GeoJSON
  with only the attributes the map needs. tippecanoe 2.79 then writes **one PMTiles archive** (z0–6,
  about 4 MB) to `frontend/public/map-assets/`. MapLibre overzooms past z6.
- The tile layers are `countries`, `country_labels`, `boundaries`, `disputed_areas` and `cities`.
- Generated assets are **gitignored** and rebuilt with `npm run map:build`. This avoids binary churn
  in Git. Deployment (Phase 11) must build or upload them.
- Country IDs use `ADM0_A3` (unique in this dataset; `ISO_A3` has `-99` gaps). It is promoted to
  the feature id, which is used for feature-state and in the URL.

## ADR-004 — Worldview: Natural Earth default ("de facto") (Phase 1)
- The map uses the default admin-0 layers and default `FEATURECLA`, not one of Natural Earth's
  per-country point-of-view variants.
- Disputed areas are drawn as a lighter fill. Boundary classes other than "International boundary"
  (disputed, indefinite, line of control, claim and breakaway lines and so on) are drawn **dashed**.
- The map attribution says "Modern borders", so borders are labelled as modern when the user is
  viewing past periods.

## ADR-005 — Labels and glyphs (Phase 1; fonts superseded by ADR-010)
- Country labels come from Natural Earth's curated `LABEL_X`/`LABEL_Y` points. This gives one label
  per country, including multi-part countries. `MIN_LABEL` sets the tile minzoom, so small countries
  appear at closer zooms. MapLibre handles collisions, and `labelrank` is the sort key.
- Glyph PBFs are self-hosted. They are built from **Noto Sans Regular/Bold (OFL 1.1)** with
  `fontnik` 0.7.7 (BSD-3, ships a prebuilt macOS arm64 binary) and stored under `public/fonts/`.
- Noto is a **placeholder** until the Phase 2 typography. The fonts are downloaded from a pinned
  commit of the Noto Project's repository.
- The `build_pbf_glyphs` "macos" release turned out to be a Linux binary and was rejected.

## ADR-006 — MapLibre worker under Vite (Phase 1)
- MapLibre v6 loads its worker from a sibling ES module. Vite breaks this in two ways:
  - Dev pre-bundling moves the main module away from the worker file.
  - The dev server injects `/@vite/client` into the worker file, even with `?url` or `?worker&url`.
- Fix: a small plugin in `vite.config.ts` serves the untouched `maplibre-gl-worker.mjs` in dev and
  emits it as `assets/maplibre-gl-worker-<version>.mjs` in builds.
- `src/components/map/maplibreWorker.ts` calls `setWorkerUrl` with the version from `getVersion()`,
  so the plugin and the app always agree on the version.

## ADR-007 — Projection toggle (Phase 1)
- There is one map instance, and `setProjection({ type: 'globe' | 'mercator' })` switches between
  the two. The switch is instant, with no animated morph: MapLibre only blends globe→mercator by
  zoom. Centre, zoom and bearing are shared camera state, so the view is kept and nothing reloads.
- Measured at a 1024×768 viewport: the metres-per-pixel at the centre matched within 0.3% between
  globe and mercator at 0°/z3, 60°N/z3 and 60°N/z5. MapLibre's globe already compensates zoom for
  latitude, so **no extra zoom correction** is applied.

## ADR-008 — URL is the source of truth (Phase 1)
- `?proj=globe|flat&c=<lng>,<lat>&z=<zoom>&sel=<ADM0_A3>`.
- Parsing validates and clamps every value and falls back to defaults. Writing keeps unknown keys,
  so later filters and time params survive. Camera changes are debounced (250 ms) and written with
  `replace`, so they don't fill the history.
- React Router's `useSearchParams` holds the state. The map is uncontrolled for camera movement:
  the initial view comes from the URL, and later moves only write to the URL.
- Hover and tooltip state stays local to the component. Zustand will hold UI-only state once a
  second consumer needs it.

## ADR-009 — Historical years (Phase 1, frontend)
- Years are astronomical integers (1 BCE = 0). `src/utils/years.ts` converts them only for display,
  never shows "year 0", and never uses JS `Date`. It also holds the §7 overlap rule.
- Digit grouping applies only to years of 5+ digits ("10,000 BCE", but "1066 CE").
- The Python counterpart and the handling of Wikidata calendar models and precision come in Phase 4.

## ADR-010 — Fonts: Source Serif 4 + Source Sans 3 (Phase 2, approved 2026-11-28)
- Adobe's OFL 1.1 families, pinned to GitHub release tags (Serif 4.005R, Sans 3.052R).
  `data-pipeline/basemap/fonts.py` downloads them, extracts the needed files and records URL and
  SHA-256 in `data/reference/fonts.json`.
- `npm run fonts` builds map glyph PBFs from static TTFs (fontnik doesn't handle variable fonts):
  Sans Regular/Semibold, Serif Semibold/Italic. It also copies the variable WOFF2 web fonts.
  These outputs are gitignored.
- Glyph stacks use neutral names (`hg-sans-regular` and so on): the PBFs are derived files, and
  the OFL reserves the name "Source" for Adobe.
- Noto Sans (the Phase 1 placeholder) has been removed.
- The web fonts total about 1.1 MB (the serif roman alone is 429 kB, including an optical-size
  axis). Subsetting comes in the Phase 10 performance pass.

## ADR-011 — Tokens are the single source of truth (Phase 2)
- `tokens.css` uses `@theme static`, so every variable is emitted. The map reads its colours from
  the CSS variables at runtime (`readMapColors`), and the category marker images read theirs too,
  so the map and the UI can't drift apart.
- `tests/contrast.test.ts` parses the same file and enforces the WCAG AA pairs.

## ADR-012 — Wikidata year numbering (verified 2026-11-28)
Q31900 (Battle of Marathon) returns different values from the two APIs:
- The **JSON API** gives `-0490-09-12` (precision day, Julian): **historical** numbering (no year 0),
  in the calendar model the date was entered in.
- **SPARQL/RDF** gives `-0489-09-07`: **astronomical** numbering, converted to proleptic Gregorian.

`data-pipeline/wikidata/time.py` parses the JSON form (historical → astronomical: `y ≤ -1 → y + 1`),
keeps the precision, and records the calendar model. It is covered by tests. Any SPARQL ingestion
in Phase 4 must use the astronomical rule instead and must not double-convert.

## ADR-013 — Wikidata access (Phase 2)
- Wikimedia's robot policy rejected a User-Agent without contact details (HTTP 403). The owner
  approved `HistoryGlobe/0.1 (https://github.com/Ibz909/History-Globe) httpx/0.29`.
- The client allows at most one request per second and batches up to 50 entities per call.

## ADR-014 — Design fixture (Phase 2; removed in Phase 5, replaced by API data)
- `data-pipeline/fixtures/design_fixture.py` fetches 18 curated QIDs into
  `frontend/src/fixtures/designEvents.json`. It includes facts only (label, Wikidata description,
  dates, coordinates, countries, location names), all CC0. The UI shows a "Sample data" notice
  wherever this data appears.
- **Categories** in the fixture are our own editorial classification, not Wikidata facts.
- **Date choice:** start of a period (P580), then point in time (P585), opening (P1619),
  launch (P619), and inception (P571) last. When the date property holds several distinct values,
  the event is flagged `dateDisputed`; Marathon, Vesuvius 79, the Haitian Revolution and the
  Congress of Vienna are flagged.
- **No coordinate fallback.** An event without P625 shows as unmapped. A fallback to the location
  item's point was tried and rejected: it would have put the Wall Street crash on the centre of the
  USA (SPEC §6: no falsely precise points).
- Excluded: Q150995 (Peace of Westphalia), because its English label on Wikidata is currently
  truncated ("Peace of Westph").

## ADR-015 — Event markers (Phase 2)
- Markers are a GeoJSON source with a symbol layer. Each category image is a coloured disc with
  a white Lucide icon, drawn from an SVG into an `Image` at load (pixelRatio 2), so a marker is
  never colour alone.
- Only the 12 needed icons are imported from `lucide`; importing the full `icons` map added
  about 500 kB.
- A clicked marker takes priority over the country beneath it.
- Selection uses a ring layer filtered by id. Clustering and collision with labels come in
  Phases 3 and 6.

## ADR-016 — Country index (Phase 3)
- `data-pipeline/basemap/country_index.py` writes `frontend/src/data/countries.json` (258
  countries, 175 kB, 62 kB gzipped; committed because it is derived from public-domain data).
  Each record has the id (`ADM0_A3`), name, long name, aliases, type, sovereign, continent, UN
  region and subregion, Wikidata id, label point and a "zoom to" box.
- **Aliases** come from Natural Earth's own fields: `NAME_LONG`, `FORMAL_EN`, `NAME_ALT`, `ABBREV`
  and so on, plus the 26 `NAME_xx` translations. Names that Natural Earth doesn't carry (e.g.
  "Nippon") won't match; adding them later needs a sourced list, not invented aliases.
- **Zoom box:** the largest part plus parts within 1.5× its size. Far-flung parts (French Guiana)
  are left out. Parts across the antimeridian are shifted ±360°, so Fiji and Russia get tight
  boxes, and east may exceed 180, which MapLibre's `fitBounds` handles (verified with Fiji:
  174.9°–183.2°). The box for the USA still spans Alaska to Maine, which is correct.
- The panel and search read names from this index, so the Phase 1/2 problem of names depending on
  loaded tiles is gone.
- It is loaded with a dynamic import (its own chunk) on first use.

## ADR-017 — Map style and settings (Phase 3)
- **Styles:** *Natural* (single land tone) and *Political* (Natural Earth `MAPCOLOR7`, which never
  gives two neighbours the same class, mapped to 7 muted tokens `--color-pol-1…7`). Every style
  token is contrast-tested. Atlas and terrain styles are Phase 9 and are not offered until they
  exist.
- **New layers:** a 10m coastline, and 295 sea and ocean names (Natural Earth marine polygons, placed
  with `shapely.ops.polylabel`, so always inside the water) in serif italic.
- **Settings** (Zustand `persist`, localStorage key `hg-map-settings`, version 1): style plus
  toggles for borders, labels, cities and markers. They are applied in place with
  `setLayoutProperty`/`setPaintProperty`, with no style or data reload. Invalid stored values are
  ignored on load. Settings are preferences, so they are deliberately not part of the shareable URL.
- **Markers vs labels:** markers are inserted *below* city and country labels and use
  `icon-ignore-placement`, so they never hide labels.
- **Camera:** the page drives the map through an imperative handle (`fitBounds`, `flyTo`), since the
  URL holds the camera but the map stays uncontrolled. Animations are skipped under
  `prefers-reduced-motion`.

## ADR-018 — Performance (Phase 3, measured 2026-11-28)
| | Before | After |
|---|---|---|
| Main JS | 1,428 kB (410 kB gzip) | **323 kB (102 kB gzip)** |
| MapLibre + map code | in main | own chunk, 1,102 kB (307 kB gzip) |
| CSS | 104 kB | 33 kB main + 71 kB with the map chunk |
| Country index | own chunk, 171 kB (62 kB gzip) | unchanged |
| Basemap PMTiles | 4.2 MB | 5.8 MB (coastline + sea labels; fetched by range, not whole) |

- Explorer renders: 2 on load and 2 for a burst of 60 camera moves. These are counted in dev, where
  StrictMode doubles renders, so it is 1 logical render each. The URL write is debounced at 250 ms.
- Not measured: load time and frame rate. The in-app browser pane throttles background tabs, so
  numbers from it would be misleading. Real profiling comes in Phase 10 (Playwright).

## ADR-019 — CI triggers
`push` runs only on `main`; branches are covered by their pull-request run. This avoids running
every check twice.

## ADR-020 — Seed pipeline (Phase 4)
- **Flow:** `manifest.resolve` (curated names → QIDs, written to `data/manifests/events.toml`), then
  `pipeline.build`. The build fetches entities, linked labels and location items, then runs
  normalise, dates, places, categories, dedupe, licence check and validation (Pydantic `Event`).
  Output is `data/seed/events.json` plus `data/seed/report.md`. Full method: `docs/METHODOLOGY.md`.
- **Wikidata access:** JSON Action API only (no SPARQL needed so far), batches of 50, ≤ 1 request/s,
  `maxlag=5`, exponential backoff with `Retry-After` on 429/5xx/maxlag, and redirect resolution.
  Responses are cached on disk per *field set* (a labels-only copy once stood in for full claims; now
  fixed and tested). Empty search answers are never cached. A cached rebuild makes 0–2 requests;
  a cold run about 30.
- **Committed outputs:** the manifest, the seed JSON (CC0 facts) and the report. Raw responses
  stay in gitignored `data/raw/`.
- **Seed (2026-11-28):** 176 events from 192 candidates (16 skipped with reasons, 0 rejected,
  0 duplicates). Europe 26%. All 6 periods and 12 categories present; 21 events have no derivable
  continent, mostly voyages, space flights and documents. 61 events are unmapped (no P625).
- **Schema:** `pipeline/schemas.py`. The pipeline can't emit `verified` or prose, end dates must not
  precede start dates, coordinates must be in range, categories come from a closed set, and Wikidata
  facts must cite their source.

## ADR-021 — Shared reference data
`data/reference/periods.json` (half-open ranges, so the year 500 is Medieval only) and
`category_classes.json` are read by both the pipeline and, for periods, the frontend. This removes
the Phase 2 overlap at 500 and stops the two sides drifting apart.

## ADR-022 — Local database (Phase 5)
- **Colima** (MIT) runs Docker on macOS. `docker-compose.yml` runs one `db` service, bound to
  127.0.0.1 only, with a named volume and a healthcheck. Credentials come from the repo-root `.env`,
  which is gitignored; `.env.example` holds placeholders only.
- **Image:** the upstream `postgis/postgis` image is amd64-only. Locally, `db/Dockerfile` builds the
  official multi-arch `postgres:18-bookworm` plus `postgresql-18-postgis-3` from PGDG (verified:
  PostgreSQL 18, PostGIS 3.7.0). CI (amd64) uses `postgis/postgis:18-3.7` as a service container.
  Same major versions on both.

## ADR-023 — Schema (Phase 5)
- **Tables:** `categories`, `countries` (Natural Earth index: label point, zoom box, aliases, trigram
  index), `events`, `event_locations` (Point 4326, GiST), `event_countries`, `sources`,
  `import_runs`. Only what Phase 5 needs; collections, histories and boundaries come later.
- **Events:** dates are integer columns (start/end year, month, day, precision, calendar,
  approximate), never SQL `date`. B-tree indexes on `start_year` and on
  `COALESCE(end_year, start_year)` serve the overlap rule. A check constraint enforces end ≥ start,
  and another the allowed statuses.
- **Search:** `search_text` (title, aliases, description, place names) with a `tsvector` column
  (GIN) and a trigram GIN index.
- **Migrations:** Alembic, starting at revision `0001`. The tests run downgrade-to-base then
  upgrade every session, to prove the migration reverses cleanly.

## ADR-024 — Seed import (Phase 5)
- `python -m app.importer` is command-line only, never an HTTP endpoint. It validates the seed with
  strict Pydantic models (unknown fields fail), then loads categories, countries and events in one
  transaction.
- Re-runs are idempotent. Events missing from the seed are removed.
- **Review decisions survive re-imports.** An event whose status is `verified`, `disputed`,
  `pending_review` or `rejected` keeps that status and any reviewed prose. Tested.

## ADR-025 — API (Phase 5)
- **Endpoints:** `/api/v1` health, metadata, categories, countries (list, detail, events), events
  (list, geojson, detail, related), search (grouped) and timeline/density. OpenAPI is at
  `/api/v1/docs`.
- **Filters:** `from`/`to` use the SPEC §7 overlap rule; also `country`, `continent`, `category`
  (repeatable), `q` (full-text + substring + trigram) and `bbox`. A bbox with west > east is split
  at 180°.
- **Limits and safety:** `limit` ≤ 200 (≤ 5000 for geojson), `q` ≤ 100 characters, query string
  ≤ 2 KB (414), GET only, CORS restricted, parameterised queries only, and one error shape
  `{error: {code, message, details}}`. Internal details are never exposed outside development.
- **Caching:** `Cache-Control: public, max-age=300` on GET responses; `/health` is `no-store`.
  Consequence: after a re-import, a browser may show the old data for up to 5 minutes.
- **Visibility:** `HG_VISIBLE_STATUSES` decides what is served. Development shows unverified
  imports, with an "Unverified data" notice in the app. **Production refuses to start unless it is
  `["verified"]`** (CLAUDE.md), so nothing is public until the owner verifies it.

## ADR-026 — Frontend data (Phase 5)
- TanStack Query hooks (`services/queries.ts`) over a small fetch client that maps the API error
  shape to `ApiError`. Adapters convert API records to the UI's event type, so components stay
  data-source agnostic.
- Markers use `/events/geojson`, one feature per location, updated in place with `setData`.
- The Vite dev and preview servers proxy `/api` to port 8000.
- The Phase 2 fixture and its script are removed.
- The timeline keeps its fixed range until Phase 7; events before it are counted as "+N earlier".

## ADR-027 — Filters in the URL (Phase 6)
- `features/filters/filterUrlState.ts`: `from`/`to` (astronomical, inclusive), `cat`
  (comma-separated, canonical order), `cont`, `in` (country filter, separate from the selected
  country `sel`) and `q`.
- Defaults are omitted and invalid values ignored, never guessed; an impossible range is dropped.
  Unrelated keys are kept.
- Filter changes **push** history entries (Back undoes a filter). Camera moves and selection
  **replace** them.
- Period presets map half-open periods to inclusive ranges (Medieval → 500–1499), and a range
  matching a preset is shown as that preset.
- **Year entry:** a whole year plus BCE/CE, never a signed number. Year 0 and backwards ranges are
  rejected with an inline message.
- **Data:** every list, map and count query keys on the filters. `placeholderData: keepPreviousData`
  keeps the last results on screen while new ones load. Category counts come from the unfiltered
  dataset.

## ADR-028 — Clustered markers (Phase 6)
- The GeoJSON source clusters (radius 36 px) up to zoom 4. Clusters are ink circles with white
  counts, below the labels like markers; clicking one zooms to its expansion zoom.
- The selection ring ignores clusters. Selecting an event from the list, timeline or search flies
  to zoom ≥ 5, so its cluster has opened.

## ADR-029 — Global search (Phase 6)
- One combobox (WAI-ARIA 1.2, grouped listbox) in the top nav on desktop and behind the top-bar
  button on mobile.
- **Countries:** the local index, instant, with alternative names. **Events:** `/api/v1/search`,
  debounced by 200 ms, at least 2 characters.
- Choosing a country fits its box and selects it; choosing an event selects it and flies there
  (events without a point open without moving the map). It replaces Phase 3's country-only search.

## ADR-030 — Camera moves after layout changes (Phase 6)
- Opening the side panel narrows the map. A `flyTo`/`fitBounds` computed before MapLibre noticed
  the resize landed off-centre: measured 200 px, half the panel width.
- Fix: moves are queued until after the next render, and the map handle calls `map.resize()`
  before moving.
- Verified: after searching for Hastings, its point projects to the exact centre of the visible
  map.

## ADR-031 — Timeline scale (Phase 7)
- **Scale:** linear and zoomable (`features/timeline/scale.ts`, no D3). The visible span is page-level
  UI state, opening on 3000 BCE – 2030 CE, or on the chosen range.
- **Navigation:** wheel zooms around the cursor; Shift + wheel or trackpad sideways pans; the buttons
  are −, +, fit the selected range, and show all of time; keys are ←/→ pan, +/− zoom and Home for all
  of time. "+N earlier" and "+N later" jump the view to events outside it.
- **Ticks:** "nice" steps (1, 2 or 5 × 10^k years) placed on round *historical* years on both sides of
  the era boundary (500 BCE = −499, 500 CE = 500), plus "1 CE" when there is room. A test sweeps 8
  spans × 8 centres and finds no year-0 label.
- **Events:** multi-year events are bars from start to end in their own lane; single dates are dots.
  Each mark is a button named with its title, date and category.

## ADR-032 — Choosing a time range on the timeline (Phase 7)
- Dragging across the track chooses a range. Two handles (WAI-ARIA sliders, `aria-valuetext` like
  "500 BCE") adjust it by pointer or keyboard (arrows, PageUp/Down, Home/End).
- It writes the same URL `from`/`to` as the filter panel, so the two always agree. Ends at the
  timeline's limits are stored as open.
- Keyboard changes commit after 600 ms or on blur, so holding a key adds one history entry, not one
  per press.

## ADR-033 — Playback (Phase 7)
- **Logic:** pure functions in `features/timeline/playback.ts`; temporary state in a Zustand store
  (the playhead is not in the URL, by owner decision).
- **Range:** the chosen `from`/`to`, or, if none, the visible span ("play what you see"). The range is
  fixed when playback starts, so zooming doesn't change the steps.
- **Steps:** about 30 per range, on round years. CE steps sit on multiples (1900, 1905…), BCE steps on
  round historical years. The BCE side ends "200 BCE – 1 BCE", followed by "1 CE – 199 CE" and then
  "200 CE …". Tests prove every year of a range is covered exactly once and that no step starts at
  year 0.
- **Modes:** *During period* (overlap rule against the step) and *Cumulative* (started by the end of
  the step). A test compares the client-side rule with the API's overlap rule on the real seed.
- **No request floods:** map points, the list and the counts are filtered client-side from the data
  already loaded for the current filters. Any filter change stops playback.
- **Accessibility:** buttons with names, a speed select (½×–4×), a mode radiogroup and a large
  readout. The step is announced politely only when paused or stepped, never on every automatic step.
- **Reduced motion:** playback never moves the camera, map flights are instant, and CSS durations are
  0. Play remains available because it is user-started and pausable; stepping offers the same content
  without auto-advance.
- **Mobile:** the compact timeline has step/play/step and the readout; mode and speed are in the
  expanded bottom sheet.

## ADR-034 — Bigger seed with linked groups (Phase 8a)
- **Manifest:** grown to 479 candidates and **433 events**. The new names come in linked groups (wars
  with their battles, crusades, the Space Race, revolutions, independence movements), with the
  parent events included, so Wikidata's part-of / has-part / follows / followed-by links connect
  inside the dataset. **74 events** now have related events.
- **Resolver fixes:**
  - Search hits whose descriptions mark them as media (video game, film, painting, album,
    article, coin, episode…) are never picked. This happened for Antietam, the Battle of Britain,
    Pearl Harbor and the Space Race.
  - Wikidata's `cirrussearch-too-busy-error` and `ratelimited` are retried with backoff, like
    `maxlag`.
- 45 candidates are skipped with a reason in the file: no date on Wikidata, no event item, a
  duplicate, or rebalancing.

## ADR-035 — Images from Wikimedia Commons (Phase 8a)
- **Source:** each event's Wikidata P18 file, with its licence read from that file's own Commons
  metadata.
- **Policy** (`pipeline/commons.py`): PD/CC0, CC BY and CC BY-SA are accepted; CC licences also
  need a named creator and a licence URL; everything else is rejected with a reason in the report.
  Commons HTML metadata becomes plain text.
- **Thumbnails:** Wikimedia's own, linked rather than copied (owner decision). Two hosts are accepted
  (`upload.wikimedia.org`, and the newer `thumb.wikimedia.org`, which the first build wrongly
  rejected), and `utm_*` tracking parameters are stripped.
- **Storage:** `event_images` (migration `0002`) holds the full credit record. Database checks
  require a licence URL unless public domain, and a Wikimedia host.
- **UI:** `ImageFigure` shows the image with lazy loading and fixed dimensions, plus creator ·
  licence (linked) · Wikimedia Commons (linked), a share-alike notice for BY-SA, and any
  restrictions.
- **Result:** 377 of 384 linked images kept (72 CC BY-SA). The 6 rejected are 2 CC files with no
  named creator, "No restrictions", GFDL, "Copyrighted free use" and GODL-India.

## ADR-036 — Collections as an owner-edited file (Phase 8b)
- **Source of truth:** `data/collections/collections.toml` (slug, title, subtitle, status, intro,
  ordered QIDs). The owner edits it to write intros and to verify. The importer replaces the
  `collections` / `collection_events` tables on every run, inside the seed transaction, and refuses
  unknown or duplicate events.
- **Review:** drafted selections are `pending_review`; the API serves a collection only if its
  status is in `HG_VISIBLE_STATUSES`, and its events only if they are visible too, so production
  shows verified collections of verified events.
- **Why a file, not DB edits:** collections are editorial, small and reviewed in Git like the
  manifest, so their history stays in pull requests.

## ADR-037 — Journeys in the URL, and two explorer fixes (Phase 8b)
- **URL:** `?journey=<slug>&step=<n>` (1-based). Each step is applied once, after render: select its
  event, set `from`/`to` to the event's period preset (other filters cleared, so the event can't
  be filtered out), zoom the timeline, fly. The step change is the history entry; the applied
  fields replace it, so Back walks steps. Changes made afterwards are left alone.
- **`useUrlParams`:** React Router's functional `setSearchParams` receives the params of the last
  render. The explorer now builds each write on the latest URL it wrote, so a journey step and a
  camera update in the same frame no longer overwrite each other.
- **Queued camera moves:** `MapView` holds `fitBounds` / `flyTo` / `focusEvent` until the style
  has loaded and the projection is set (setting it cancelled earlier flights), keeping the latest.

## ADR-038 — Pages around the explorer (Phase 8b)
- Event, country, collection and supporting pages are lazy routes (`App.tsx`) in a shared
  `PageShell` (top bar, skip link, footer). Map previews reuse `MapView` non-interactively
  (`inert`, `initialBounds`), so the page text carries everything the map shows.
- Image credits appear wherever an image does, including collection covers; `/credits` lists them
  all for the Sources page.


## ADR-039 — Historical borders and ancient places as one optional layer (Phase 9)
- **Data:** Cliopatria v0.2.2 (CC BY 4.0) for polities, Pleiades v4.1 (CC BY 3.0) for ancient
  places; non-commercial and copyleft sets were rejected (DATA_SOURCES). `npm run map:history`
  (`data-pipeline/history/`) → `frontend/public/map-assets/history.pmtiles` (17.3 MB, z0–6, layers
  `polities`, `polity_labels`, `ancient_places`), separate from the basemap so either can be rebuilt
  alone. Tiles load only while the layer is on.
- **Years:** both sources use signed years without a year 0; converted once, in the pipeline, to
  astronomical years (`history/years.py`). Cliopatria's README says "negative for BCE" and its
  known dates agree (Han from −206, Augustus from −27); its few rows ending at 0 are kept as 1 BCE.
- **No dropped features:** each row is one polity for a span of years, so tippecanoe may simplify
  geometry (`--low-detail=10` below z6) but never drop rows; a dropped row would silently erase a
  state. Low-zoom tiles hold every era at once (~1 MB each); accepted because they load only on
  demand.
- **Nesting:** only rows without `MemberOf` are drawn; a grouping such as "(Kingdom of England)"
  covers its members, so no land is painted twice in one year.
- **One year at a time:** the selected event's start year, else the playback year, else the range
  start; nothing chosen → nothing drawn and the legend asks for a year. A MapLibre filter
  (`from ≤ year ≤ to`) switches years in place, with no tile reload.
- **Modern vs historical:** while on, modern land is blank (paper), modern names and cities hide,
  modern borders stay at 35 % opacity; the legend says "Modern borders, dimmed". A click names the
  polity (span, Wikidata) and keeps the modern country one click away.
- **State:** the layer is in the URL (`hist=1`), not the localStorage settings, so shared links and
  journeys keep it (CLAUDE.md: the URL is the source of truth).
- Pleiades names show only to AD 640 (Pleiades' end of Late Antiquity), one symbol per place so dot
  and name collide together.

## ADR-040 — End-to-end and accessibility testing (Phase 10a)
- **Playwright** against the production build (`vite preview`, which proxies `/api`) and the real
  API with the seeded database: the tests exercise what visitors get, not dev-only code. Projects:
  desktop Chromium (1280×800) and a Pixel 7 profile for `@mobile` tests. Local only for now
  (owner, 2026-12-03); CI needs the generated map assets and a seeded PostGIS, planned for Phase 11.
- **Waiting on the map, not on time:** MapView writes `data-map-state` (`loading` → `busy` /
  `idle`) on its container from MapLibre's own events. Tests wait for `idle`; no fixed sleeps.
- **axe-core** (MPL-2.0, test-only, owner-approved) checks WCAG 2.0–2.2 A/AA rules on every page
  and the explorer's main states, at desktop and phone size. Assertions list the violations.
- **Lists fetch every page:** the API caps a page at 200; `api.events` / `countryEvents` now fetch
  the first page and the rest in parallel. Fine for hundreds of events; a much larger dataset
  needs a paged UI.
- **Keyboard patterns:** the timeline's events are one Tab stop (roving tabindex; arrows move
  between events, the track's own arrows pan). On the focused map, Enter acts on the centre like a
  click (event, polity card, or country); focus moves into the card and back on Escape.

## ADR-041 — Performance baselines, caching and dependencies (Phase 10b, measured 2026-12-03)
- **Measured, not guessed:** `npm run perf` (Playwright, new headless Chromium, which renders
  WebGL on the GPU) loads seven pages from an empty cache (5 runs desktop, 3 runs phone-sized with
  the CPU slowed 4×; medians), measures frame rate during playback and dragging, and times every API
  endpoint 30 times. Network speed is not simulated (CDP throttling misses MapLibre's worker), so
  bytes stand in for slow connections. Page loads use reduced motion so the home globe settles.
- **Results (desktop, cold cache, KB received):**

  | Page | Before | After | Main change |
  |---|---|---|---|
  | Explorer (globe) | 1,673 | **1,100** | fonts 585 → 186, API 201 → 25 |
  | Explorer + historical borders | 3,525 | **2,477** | borders tiles 1,425 → 951 |
  | Home | 1,618 | **1,042** | fonts, API |
  | Event page | 1,686 | **1,288** | fonts |
  | Sources page | 1,009 | **534** | credits API 294 → 72 (gzip) |

  Unchanged and fine: 60 fps in all four motion tests on an M2; first paint 80–90 ms on desktop,
  around 200 ms on the slowed phone; main-thread blocking at most 88 ms on the slowed phone;
  API medians 3–19 ms locally.
- **Fonts:** renamed, trimmed subsets (HG Serif / HG Sans, OFL; see DATA_LICENSES): weights
  400–700 only, split into core Latin and the rest by `unicode-range`, so most pages fetch two
  files (186 KB) and pages with Greek, Cyrillic or Vietnamese text add the second file. Both core
  files are preloaded.
- **Historical tiles:** ancient places start at tile zoom 3 (shown from 3.5) and low zooms use
  512-unit detail; the heaviest world tile fell from 1.1 MB to 0.7 MB with no visible change.
- **API:** gzip over 1 KB, and a weak ETag on every cacheable GET, so after the 5-minute
  `max-age` a repeat request is a 304 without a body.
- **Caching rules for hosting (applied in Phase 11, once the host is chosen):**
  - `/assets/*` (file names carry a content hash): `public, max-age=31536000, immutable`
  - `/map-assets/*.pmtiles`, `/fonts/**`: `public, max-age=86400` plus ETag/Last-Modified
    (names don't change between builds; range requests then revalidate cheaply). Without such
    headers Chrome re-fetched the basemap ranges on reload (237 KB in the preview server).
  - `index.html` and other routes: `no-cache` (always revalidate, so new builds show at once)
  - `/api/*`: as the API sends (`public, max-age=300` + ETag; `/health` `no-store`)
- **Dependencies:** npm audit 0 (a dev-only `cross-spawn` advisory fixed); pip-audit 0 for backend
  and pipeline; patch updates applied (vite, plugin-react, lucide, globals, pyshp, httpx2).
  TypeScript stays on 6 and `@types/node` on 24 (CLAUDE.md). `npm run licences` fails if a
  shipped npm package leaves the permissive allow-list (40 packages: MIT, ISC, BSD, Apache).
  Server side, `psycopg` is LGPL-3.0, used unmodified as a library and never sent to visitors
  (the owner's no-copyleft rule is about datasets); pipeline-only `certifi` is MPL-2.0.
- **Architecture review:** no TODOs, no unused locals; one dead component removed
  (`ProjectionToggle`, Phase 1). The largest modules are `ExplorerPage.tsx` (744 lines) and
  `MapView.tsx` (703); they read top to bottom and are covered by tests, so they are left as they
  are rather than split speculatively. The MapLibre chunk (1.1 MB, 309 kB gzipped) loads only with
  a map; the warning limit is raised to 1,150 kB with that reason.

## ADR-042 — Static site for GitHub Pages (Phase 11a, 2026-12-08)
- **Why static:** the data is read-only and small (433 events), so the owner chose free GitHub
  Pages over hosting the API and a database (2026-12-08). The API, database and importer stay as
  the source of truth and the local tool; the site no longer needs them at run time.
- **Export:** `npm run data:export` (`backend/app/export.py`) calls the real API in-process
  (`TestClient`) against the seeded database and writes its answers to `frontend/public/data/`
  (gitignored, 2.5 MB, 433 event files, about 5 s): `events.json` (every visible summary plus its
  country codes and search text), `points.json`, `events/<id>.json` (detail plus related),
  `countries.json`, `collections*.json`, `metadata`, `categories`, `credits`. Because the files are
  the API's own answers, the shapes cannot drift; a backend test compares them.
- **Filters and search in the browser** (`services/staticFilters.ts`), ported from the SQL: period
  overlap, category/continent/country filters, PostgreSQL `websearch_to_tsquery`-style word
  matching (AND, `or`, `-word`) plus substring matching, and pg_trgm `similarity` for ranking and
  typo-tolerant search. A parity test runs 22 filter and 9 search cases recorded from the API
  (`app.export --parity` → `tests/fixtures/static-parity.json`) and requires identical ids in
  identical order. Ties are broken by id on both sides (the API's search ordering gained the same
  tiebreak). `services/api.ts` keeps its function names and return shapes, so components did not
  change.
- **Base path:** Pages serves the project at `/History-Globe/`. Vite's `base` comes from
  `HG_BASE` (`npm run build:pages`); the router's `basename`, the map's asset URLs and the licence
  links use `import.meta.env.BASE_URL`. Local dev and builds keep `/`.
- **Deep links:** Pages has no rewrites, so the build copies `index.html` to `404.html`; a deep link
  (`/History-Globe/events/Q83224`) gets the app with status 404 and the router shows the page.
  Crawlers see the 404 status; acceptable for a preview, revisit if search indexing matters.
- **Testing like Pages:** `npm run serve:pages` (`scripts/serve-pages.mjs`) serves `dist/` under
  `/History-Globe/` with Range requests, the 404 fallback and Pages' `max-age=600`. The e2e suite
  now runs against it (no API needed); specs use relative paths so the base is exercised.
- **Caching:** Pages sends `Cache-Control: max-age=600` and ETags for every file and allows no
  custom headers, so ADR-041's longer rules for hashed assets cannot be applied there; revalidation
  by ETag keeps repeat visits cheap. Data files are gzipped by Pages (explorer data about 45 KB).
- **CI** (`.github/workflows/site.yml`): builds tippecanoe (cached), the map assets, a throwaway
  PostGIS service, migrates, seeds from committed files, exports, builds for Pages and runs the e2e
  and axe suite. Pull requests stop there. On `main` it deploys with `actions/deploy-pages` only
  when the repository variable `PAGES_ENABLED` is `true` (set by the owner at launch, Phase 11b).
- **Visibility:** the export shows what `HG_VISIBLE_STATUSES` allows. The site is a labelled preview
  showing imported and pending content marked "Unverified" (owner-approved exception, CLAUDE.md,
  2026-12-08); setting the variable to `["verified"]` in the workflow makes it verified-only.

## ADR-043 — AI is proposed, not built (Phase 12, 2026-12-10)
- **Decision:** Phase 12 delivers `docs/AI_PROPOSAL.md` only (SPEC §15). No AI code, provider
  account, key or dependency is added; the site is unchanged.
- **Why staged:** the site is static (ADR-042), so visitor-facing AI needs a new hosted service and
  a budget; and no event is verified yet, so verified-only retrieval has nothing to use.
- **Proposed order:** (1) a deterministic plain-English search parser in the browser that outputs
  the existing filters (no AI, free); (2) local-only drafting help behind a provider interface,
  output always `pending_review`; (3) visitor-facing AI on a separate endpoint, off by default,
  only after verification and an owner-set spending cap. Each stage needs its own approval.

## ADR-044 — Events list page (Phase 13, 2026-12-10)
- **Decision:** a separate page, `/events`, rather than a list tab in the explorer's side panel. It
  serves both SPEC §14 (a non-map list of the same events) and §3 (a Timeline page), loads without
  the map (useful where WebGL fails) and keeps the explorer uncluttered.
- **Shared state:** it reads and writes the explorer's filter keys and reuses `FilterPanel`, so a
  link moves between list and map with the same filters (`filterSearch()`); the URL stays the
  source of truth.
- **Grouping:** period presets (`data/reference/periods.json`), then centuries, by start year;
  prehistory is not split. Done in the browser (`features/events/eventGroups.ts`); no export change.
- **Header on phones:** below `md` the main navigation wraps to its own row and the data notice
  uses its short form; desktop is unchanged.

## ADR-045 — Rebrand to TimeByGlobe (Phase 14, 2026-12-12)
- **Decision:** the visible name becomes **TimeByGlobe** (tagline "Explore the world through
  time."), with the owner's icon as favicon and header icon and a Space Grotesk SemiBold wordmark.
  Colours, layouts and the rest of the type are unchanged.
- **Kept on purpose:** the repository name and Pages path (`/History-Globe/`), database and Docker
  names (`history_globe`), the `hg-` prefixes (including the saved-settings key
  `hg-map-settings`, so nobody loses their settings), the `HG Serif`/`HG Sans` font names and
  internal plugin and logger names. Renaming these would break links, data or settings for no
  visible gain. The pipeline's User-Agent now says TimeByGlobe and still gives the repository URL.
- **Font:** a 2 KB subset of Space Grotesk (OFL, no Reserved Font Name) holding only the wordmark's
  letters, built by the existing font pipeline and preloaded.
- **Icons:** resized from the unchanged master by `data-pipeline/brand/icons.py` (Pillow via
  `uv run --script`, no project dependency). A minimal web app manifest (name and icons; no
  service worker) gives Android home screens the icon.

## ADR-046 — Event text and review in one file (2026-12-12)
- **Decision:** `data/reviews/events.toml` is the source of truth for written event text and for
  review status, like `collections.toml` (ADR for Phase 8b). The public site is rebuilt from the
  repository with a throwaway database, so a decision stored only in a database could never reach it.
- **Replaces** the importer rule that kept a status already in the database: an event without an
  entry now always has the seed's status (`imported`) and no text.
- **Shape:** text is a list of sentences, each citing named sources with an optional locator. The
  importer numbers citations per event; `summary`, `significance` and `citations` are JSONB columns
  (migration 0004) and lists in the API. `ai_drafted` drives the label on the site.
- **Display:** events without text show no Summary or "Why it matters" section (the placeholder
  boxes are gone). Citation numbers link straight to the source.

## ADR-047 — Date corrections in the review file (2026-12-13)
- **Decision:** an entry in `data/reviews/events.toml` may hold an `[events.date]` block (start,
  optional end, calendar, note, cited sources) that replaces Wikidata's date. It lives in the
  review file for the same reason as the text (ADR-046): the deploy rebuilds from the repository.
- **Format:** dates are written as people write them ("24 August 79", "June 313", "c. 202 BCE");
  the importer turns them into astronomical years with day, month or year precision and refuses
  anything it can't read, a day that doesn't exist, an end before the start or a missing source.
- **Effect:** the start and end columns hold the editor's date, so map, timeline, filters and
  lists use it. `date_uncertain`, the Wikidata variants and earliest/latest are cleared, and
  `date_correction` (JSONB, migration 0005) keeps the note, its citation numbers and the date it
  replaced. The event views show "Wikidata gives …" with the note and sources next to the date.
- **Not changed:** Wikidata itself. Fixing a date there as well is up to the owner.

