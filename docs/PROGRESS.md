# Progress

## Phase 4 — Data pipeline ✅ built, awaiting approval — 2026-11-28
Branch `feat/phase-4-data-pipeline` (stacked on `feat/phase-3-map-engine`). PRs #1–#3 are
unmerged; nothing is merged into `main`.

### Done
- **Manifest:** 192 curated candidates (`data/manifests/candidates.toml`) were resolved to 176
  QIDs (`events.toml`) with Wikidata's label search.
  - 16 were skipped with reasons: no date on Wikidata, item is a landform, no event item, or
    removed in rebalancing.
  - 6 wrong matches were corrected from the same search's results (a video game, a navy, a cruiser,
    a film, a village, and the wrong siege). Manual choices are checked against the search results.
- **Wikidata client:** User-Agent, ≤ 1 request/s, `maxlag`, backoff with `Retry-After`, redirects,
  missing items, and an on-disk cache per field set.
- **Dates:** astronomical years, the calendar model kept (no conversion), precision down to 100,000
  years, circa and earliest/latest qualifiers, and every conflicting value kept (`date_uncertain`).
- **Places:** only the event's own coordinates are used. Modern countries come via Natural Earth's
  Wikidata ids, with historical states kept separately; continent comes from a point-in-polygon
  test with fallbacks.
- **Categories:** editorial primary category, plus a mapping of 83 Wikidata classes that suggests
  categories and flags 14 differences for review.
- **Validation:** Pydantic schema with closed categories and statuses, no `verified`, no prose,
  end ≥ start, coordinate ranges and a required source. Duplicates are checked by redirect and by
  title + year.
- **Outputs:** `data/seed/events.json` (176 events, all status `imported`, CC0) and
  `data/seed/report.md` (continent by period, continent by category, and review lists).
- **Shared periods:** `data/reference/periods.json`, half-open, now also used by the frontend. This
  fixes the overlap at the year 500.
- **Frontend:** handles the two new coarse precisions ("c. 70,000 BCE").
- **Docs:** `docs/METHODOLOGY.md` (new), ADR-020 and ADR-021, data sources, notices; new root
  commands `data:manifest` and `data:seed`.

### Coverage (from `data/seed/report.md`)
| | Prehist. | Ancient | Medieval | Early mod. | Modern | Contemp. | Total |
|---|---|---|---|---|---|---|---|
| Africa | · | 2 | 3 | 2 | 7 | 6 | 20 |
| Asia | 1 | 9 | 12 | 7 | 4 | 11 | 44 |
| Europe | · | 8 | 6 | 12 | 17 | 3 | 46 (26%) |
| North America | · | · | · | 3 | 11 | 7 | 21 |
| South America | · | · | · | 4 | 5 | 4 | 13 |
| Oceania | · | 1 | · | · | 5 | 5 | 11 |
| unknown | 1 | 2 | 2 | 6 | 4 | 6 | 21 |

Every category is present. Wars is the largest (48), followed by politics (24) and disasters (18).
The smallest are exploration (5), economy (6), space (6), art (8) and science (8).

### Validation (all run 2026-11-28)
| Check | Result |
|---|---|
| Pipeline Pytest | 30/30, on trimmed real Wikidata records (BCE/Julian/uncertain, Julian kept, launch date + unmapped, service entry + point→country, sources/licence, rejections, periods, coverage) and client mocks (retry, maxlag, redirects, missing, cache per field set) |
| Ruff | pass |
| Frontend | Vitest 58/58, typecheck and lint pass |
| Pipeline runs | cold run about 30 Wikidata requests; cached rebuild 0–2, with the same output |

### Known issues and limitations
- **Gaps:** no Americas events before 1500, Oceania thin before 1800, and only 2 prehistoric events
  (Wikidata has few dated ones).
- 61 events have no coordinates on Wikidata and will be unmapped. 21 have no derivable continent.
- Wars make up 27% of events (48). Battles are well dated and located on Wikidata; other kinds of
  events are often missing coordinates.
- Category choices are editorial. Please review the 14 differences listed in the report and the
  manifest itself.
- The app still shows the Phase 2 fixture; it switches to this seed through the API in Phases 5–6.
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Phase 4 approval (including your review of `data/manifests/events.toml` and
`data/seed/report.md`), then permission to merge PRs #1–#4, then the Phase 5 (backend) plan.


## Phase 3 — Map engine ✅ approved 2026-11-28
Branch `feat/phase-3-map-engine` (stacked on `feat/phase-2-design`). PR #1 and PR #2 are still
unmerged; nothing is merged into `main`.

### Done
- **Country index** (258 countries): names plus Natural Earth's 26 translations as aliases,
  region, Wikidata id, label point, and a "zoom to" box that handles the antimeridian and
  far-flung territories. Tested in both the pipeline (4) and the frontend (3).
- **Map style:**
  - Natural and Political (MAPCOLOR7, 7 contrast-tested tints).
  - 10m coastline, and 295 sea and ocean names in serif italic.
  - Larger labels for larger countries; borders darkened to ≥ 3.5:1.
  - Markers sit below labels, so they never hide them.
- **Interaction:** hover and select as before. "Zoom to" now works (tested with Germany and Fiji
  across the date line), plus a "Reset view" button, a keyboard hint on focus, and Escape to close
  menus without clearing the selection.
- **Country search:** accessible combobox (keyboard, live result count, no-match message) that
  matches main and alternative names, accents and 3-letter codes. Choosing a result selects the
  country and fits the view. It is in the left panel on desktop and behind the top-bar search
  button on mobile.
- **Settings:** style and toggles for borders, labels, cities and markers, saved in localStorage
  and applied without reloading the map. "Historical borders" is shown disabled ("available
  later").
- **Country panel:** name, full name, region and Natural Earth status, all from the index.
- **Home:** the globe slowly rotates (off under reduced motion; preview is inert).
- **Performance:** MapLibre and the design-system page are split into their own chunks. Main JS
  went from 1,428 kB to 323 kB (102 kB gzipped). Render counts were measured (ADR-018).
- **CI:** push builds run only on `main`; PRs run the checks.

### Validation (all run 2026-11-28)
| Check | Result |
|---|---|
| `npm run typecheck` / `npm run lint` | pass |
| `npm test` | Vitest 57/57, backend Pytest 1/1, pipeline Pytest 11/11 |
| `npm run build` | pass (chunk sizes in ADR-018) |
| Browser, desktop | globe and flat; sea names; Political style persists after reload; search "Deutschland" → Germany selected and framed; "Fiji" framed across 180°; settings panel; reset view |
| Browser, mobile 375×812 | search overlay ("brasil" → Brazil, "Also: Brasil"); sheet; map credit visible |
| Accessibility checks | combobox labelled "Find a country"; category checkboxes no longer have doubled names; Home preview canvas not focusable |

### Known issues and limitations
- **Mobile gestures:** pinch-zoom and rotate use MapLibre's built-in touch handlers, but they could
  not truly be tested here (the pane emulates touch with a mouse). This needs a check on a real
  phone.
- **Load time and frame rate are not measured** (the pane throttles background tabs). Profiling
  comes in Phase 10.
- Search covers only names that Natural Earth provides (e.g. "Nippon" doesn't match Japan).
- Very small island states are hard to click on the map; search covers them.
- "Filter to this country", event search, filters and playback are still disabled (Phases 6 and 7).
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Phase 4 (see above).


## Phase 2 — Design ✅ approved 2026-11-28
Branch `feat/phase-2-design` (based on `feat/phase-1-foundation`). Nothing merged into `main`;
nothing pushed.

### Done
- **Git workflow:** `main` holds only the original `CLAUDE.md` + `docs/`. Each phase gets its own
  branch, merged only with the owner's permission. This is recorded in CLAUDE.md and
  DEVELOPMENT_PLAN.
- **Fonts:** Source Serif 4 + Source Sans 3 (OFL, pinned releases with checksums), self-hosted as
  variable WOFF2. The map glyphs are built from the same families under neutral names because of
  the OFL Reserved Font Name.
- **Tokens:** `src/styles/tokens.css` covers colour, type, spacing, radius, shadow, motion (with
  reduced motion) and breakpoints. A contrast test reads the token file (32 WCAG checks).
  Documented in `docs/DESIGN_SYSTEM.md`.
- **Categories:** 12 colours, each paired with a Lucide icon and a label. Every colour reaches
  ≥ 4.5:1 on paper, ≥ 3:1 on the map, and ≥ 5:1 behind a white icon.
- **Components:** Button, IconButton, SegmentedControl (arrow-key radiogroup), SearchField,
  ToggleChip, FilterChip, CategoryBadge, Eyebrow, PlaceholderText, EmptyState, SampleDataNotice.
- **Layouts:**
  - Home: hero, inert globe preview, featured events, "How it works", credits.
  - Explorer desktop: nav, collapsible filter panel, map with projection toggle and controls,
    one right panel for a country *or* an event, bottom timeline.
  - Explorer mobile: top bar, bottom sheet with peek, compact timeline, details or the
    chronological event list.
  - A `/design-system` reference page.
- **Map:** the basemap is repainted from the tokens (serif caps for country labels, sans for
  cities; the globe sits on paper). Event markers are category icon discs. Clicking a marker
  selects the event (`?event=QID`), with a ring on the map and on the timeline; the event wins over
  the country underneath.
- **Fixture:** 18 real events from Wikidata (CC0), from 490 BCE to 1961 CE, covering Europe,
  Africa, Asia and the Americas.
  - Facts only; the categories are an editorial fixture classification.
  - Summary and significance are labelled placeholders.
  - Disputed dates are flagged "sources differ".
  - 6 events have no coordinates and show as unmapped, with no approximate fallback point.
- **Wikidata findings:** the JSON API uses historical year numbering while SPARQL uses astronomical
  (verified on Q31900). `wikidata/time.py` parses the JSON form and has tests (ADR-012). Wikimedia
  requires contact details in the User-Agent; the owner approved the repo URL (ADR-013).

### Validation (all run 2026-11-28)
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` (ESLint + Prettier + Ruff ×2) | pass |
| `npm test` | Vitest 46/46 (including 32 contrast checks), backend Pytest 1/1, pipeline Pytest 7/7 |
| `npm run build` | pass; JS 1.41 MB (404 kB gzip) |
| Browser, desktop 1440×900 | Home, Explorer (globe and flat), event selection → panel, map ring and timeline highlight, design-system page |
| Browser, mobile 375×812 | top bar, bottom sheet peek/expand, event details, compact timeline, map credit above the sheet |
| Console | no errors |

### Known issues and limitations
- Filters, search, period presets, playback, "Zoom to" and "Filter to this country" are
  **intentionally disabled** and say so. They come in Phases 3, 6 and 7.
- Markers overlap in dense areas (London, the eastern Mediterranean); clustering comes in Phase 6.
  Markers can also cover country labels.
- Country panel sections show empty states. Events are matched to a country by its Wikidata
  country name, which won't always match Natural Earth's name.
- The web fonts are about 1.1 MB, unsubset (Phase 10).
- The design wasn't tested with a screen reader or in real touch-gesture use, and load timing
  wasn't measured (the browser pane was hidden).
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.
- CI's first run failed before it started: `astral-sh/setup-uv@v10` doesn't exist as a tag. It is now
  pinned to `v10.4.0`.

### Next step
Phase 3 (see above).


## Phase 1 — Foundation + map proof of concept ✅ approved 2026-11-28

### Done
- **Repo:** `git init` on `main`, with `origin` = github.com/Ibz909/History-Globe (private, empty
  remote). **Nothing committed or pushed.**
- **Tooling:** Node 24.22 (Homebrew `node@24`, keg-only), uv 0.13, tippecanoe 2.79 and the pmtiles
  CLI installed with Homebrew.
- **Frontend:** Vite 8 + React 19.3 + TS 6.0 strict + Tailwind 4.3 (placeholder `@theme` tokens) +
  React Router 8. Linting is ESLint 10 (typescript-eslint strict-type-checked, react-hooks) with
  Prettier; tests are Vitest + RTL.
- **Backend:** FastAPI app with `GET /api/v1/health`, settings via pydantic-settings (`HG_` env
  prefix), CORS (GET only), Ruff, and Pytest.
- **Data pipeline:**
  - `basemap/` downloads Natural Earth 5.1.1 (cached, User-Agent set) and records URL, version,
    SHA-256 and date for each file.
  - It converts with pyshp, then builds `basemap.pmtiles` (4.2 MB, z0–6) with tippecanoe.
  - It also downloads Noto Sans from a pinned commit.
  - Tests cover the feature builders.
- **Glyphs:** `npm run glyphs` builds Noto Sans Regular/Bold PBFs with fontnik (4.3 MB).
- **Map POC:**
  - One MapLibre v6 map with a `2D Map | 3D Globe` toggle (radiogroup).
  - Country fills, solid international borders, dashed disputed/indefinite lines, disputed-area
    fill, collision-managed country labels (Natural Earth label points) and cities from z3.
  - Hover highlight with a tooltip and pointer cursor; click to select, with a name panel, a
    "Clear selection" button and Escape to deselect.
  - Natural Earth credit on the map.
  - A WebGL-unavailable fallback and an asset-load error banner.
- **URL state:** `proj`, `c`, `z` and `sel` are validated, clamped and restored on reload. Camera
  writes are debounced and use `replace`.
- **Dates:** `src/utils/years.ts` handles astronomical years ↔ BCE/CE display ("c." prefix, no year 0)
  and the §7 overlap rule.
- **Docs:** README, ARCHITECTURE (ADR-001…009), DEVELOPMENT_PLAN (Git workflow, costs),
  DATA_SOURCES, DATA_LICENSES, THIRD_PARTY_NOTICES, and the Commands section in CLAUDE.md.
  CLAUDE.md's fixed decisions were updated for MapLibre v6 and the TS 6 pin, as approved.

### Validation (all run 2026-11-28)
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` (ESLint + Prettier + Ruff ×2) | pass |
| `npm test` | Vitest 9/9, backend Pytest 1/1, pipeline Pytest 3/3 |
| `npm run build` | pass; worker emitted as `assets/maplibre-gl-worker-6.20.0.mjs` |
| Browser (dev + `vite preview`) | globe and flat both render; labels; hover tooltip; click select; toggle keeps centre/zoom/selection; reload restores URL state; error banner shown when the PMTiles file is missing |
| Projection scale check | metres/px at the centre: globe vs mercator within 0.3% (0°/z3, 60°N/z3, 60°N/z5) |
| Secrets | none: no keys needed; `.env*` gitignored except `.env.example` |

### Known issues and limitations
- **Your default `node` (Homebrew node@22) is broken.** Installing node@24 upgraded `simdjson`, and
  node@22 links against the old version. Fix: `brew reinstall node@22`, or use Node 24 as default
  with `brew unlink node@22 && brew link --overwrite node@24`.
- JS bundle is 1.36 MB (388 kB gzip), mostly MapLibre. Code-splitting the map comes in the Phase 3
  performance pass.
- Load timing was **not measured**: the in-app browser pane was hidden, which throttles rendering.
- Labels near the globe's limb can be partly clipped. Mobile gestures and keyboard map navigation
  have not been tested yet (Phase 3).
- The selected-country name comes from loaded tiles; a country far off-screen shows its code until
  its tile loads. This will be replaced by API data in Phase 6.
- The styling is a neutral placeholder; the space around the globe is the ocean colour.
- No CI workflow yet. Docker isn't installed, but it isn't needed until Phase 5.

### Next step
Phase 2 (see below).
