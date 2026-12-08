# Progress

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
Phase 2 — Design (tokens, fonts, UI primitives, static layouts with a labelled fixture dataset).
Phase 2 plan presented; waiting for approval.
