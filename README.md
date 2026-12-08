# History Globe

An interactive historical atlas for exploring world history by place and time, on a 3D globe or a 2D
map with a timeline. It is a portfolio rebuild of a university CS project. It is educational and
read-only.

> **Status:** MVP complete (Phases 1–7 approved). Phase 8a (dataset + images) approved; Phase 8b (pages, collections, journeys) approved; Phase 9 (historical borders, ancient places) approved; Phase 10a (end-to-end and accessibility tests) approved; Phase 10b (performance, caching, dependencies) approved; Phase 11a (static site for GitHub Pages) awaiting approval; Phase 11b (launch) next. See `docs/PROGRESS.md`.

## Stack
React 19 + TypeScript + Vite + Tailwind v4 · MapLibre GL JS v6 with a self-hosted PMTiles basemap
(Natural Earth) · FastAPI (Python 3.13, uv) · data pipeline in Python. Details and rationale are in
`docs/ARCHITECTURE.md`.

## Prerequisites (macOS)
```bash
brew install node@24 uv tippecanoe colima docker docker-compose
```
Node 24 must be first on your `PATH` (`node -v` should print v24). For example:
`export PATH="/opt/homebrew/opt/node@24/bin:$PATH"`.

## Setup
```bash
npm ci --prefix frontend
(cd backend && uv sync) && (cd data-pipeline && uv sync)
npm run map:build      # downloads Natural Earth + fonts; builds PMTiles, glyphs, web fonts
cp .env.example .env   # then set a local HG_DB_PASSWORD (and the same in the two URLs)
colima start && npm run db:up && npm run db:migrate && npm run db:seed
npm run data:export    # the database → static JSON the site reads (frontend/public/data)
npm run dev            # http://localhost:5173
npm run api            # optional: the API itself, http://localhost:8000/api/v1/docs
```

## Checks
```bash
npm run typecheck && npm run lint && npm test && npm run build
npm run test:e2e       # builds for GitHub Pages and tests it on a local stand-in
```

## Repository layout
```
frontend/        React app (map POC in src/components/map)
backend/         FastAPI + SQLAlchemy/PostGIS API (read-only), Alembic migrations, seed importer
db/              local PostGIS image (postgres:18 + PostGIS from PGDG; multi-arch)
data-pipeline/   basemap build (Natural Earth → PMTiles) and the Wikidata seed pipeline
data/manifests/  curated event list (names → QIDs)
data/seed/       seed dataset (CC0) + coverage report
data/reference/  recorded source metadata, shared periods, category mapping
docs/            spec, architecture decisions, progress, data sources and licences
```

## Data and credits
Map data © Natural Earth (public domain). Event facts: Wikidata (CC0). Fonts: Source Serif 4 and Source Sans 3 (SIL OFL 1.1). Icons: Lucide (ISC). See
`THIRD_PARTY_NOTICES.md` and `docs/DATA_LICENSES.md`. Borders shown are **modern** borders.

The project licence has not been chosen yet.
