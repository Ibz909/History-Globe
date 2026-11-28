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

## ADR-005 — Labels and glyphs (Phase 1)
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
