# TimeByGlobe

**Explore the world through time.**

TimeByGlobe is an interactive historical atlas: explore world history by place and time, on a 3D
globe or a 2D map with a timeline. It is educational and read-only, and a portfolio rebuild of a
university computer science project. It was called History Globe until Phase 14; the repository
and the site's address still use that name.

**Live site: https://ibz909.github.io/History-Globe/**. This is a public **preview**. Its 433 events
are imported from Wikidata and not yet reviewed by the editor, and the site labels them "Unverified".

![Explorer on the 3D globe, with the Battle of Hastings selected](docs/screenshots/explorer-globe.png)

> **Status:** Phases 1–14 approved and merged; the site is deployed. See `docs/PROGRESS.md`.

## Features
- **One map, two projections:** a 3D globe and a flat 2D map, switched without losing the view.
- **Timeline and playback:** events on a zoomable timeline from prehistory to today, played back
  "during period" or "cumulative", with BCE/CE dates handled correctly (there is no year 0).
- **Filters and search:** period presets or a custom BCE/CE range, categories, continent and
  country, word search in titles and descriptions, and a typo-tolerant search for countries and
  events.
- **Events and countries:** a side panel and a full page for each event, with its date, calendar
  (Julian or Gregorian), place, the states involved, a credited image, sources and related events;
  a page for each country.
- **Historical borders and ancient places:** an optional layer showing polities around the selected
  year, with modern borders dimmed and labelled as modern.
- **Events list:** every event in order of time, grouped by period and century, with the same
  filters as the map; a way to browse without the map, and links to and from it.
- **Collections and guided journeys:** six curated sets (for example, the Roman world and the
  Crusades) that you can step through on the map.
- **Shareable state:** filters, time range, selection and projection live in the URL.
- **Accessible:** keyboard use throughout, tested against WCAG 2.2 AA with axe; a phone layout with
  a bottom sheet; reduced motion respected.
- **Private by design:** no accounts, trackers, ads or cookies. The host, GitHub Pages, keeps its
  own server logs; the site's Privacy page explains this.

| Historical borders (2D map) | Event page | Phone |
|---|---|---|
| ![2D map with historical borders around 1066](docs/screenshots/explorer-borders.png) | ![Battle of Hastings event page](docs/screenshots/event-page.png) | ![Explorer on a phone](docs/screenshots/mobile.png) |

Screenshot credits: `docs/screenshots/README.md`.

## How it works
Events come from a curated list of Wikidata items, never from broad queries. A Python pipeline
fetches them (at most one request a second, cached) into a committed seed file. A FastAPI +
PostGIS backend imports and serves that data. For the public site, the API's answers are
exported to static JSON, and the browser does the filtering and search itself, so the site runs on
free static hosting. Map tiles are self-hosted PMTiles built from Natural Earth, Cliopatria and
Pleiades; no tile service or API key is used.

```mermaid
flowchart LR
  WD["Wikidata (CC0)"] -->|pipeline| SEED["seed JSON"] --> DB[("PostGIS")] --> API["FastAPI"]
  API -->|export| JSON["static JSON"]
  GEO["Natural Earth · Cliopatria · Pleiades"] -->|tippecanoe| PMT["PMTiles"]
  JSON & PMT --> SITE["React site"] -->|GitHub Actions| PAGES["GitHub Pages"]
```

More: `docs/DEPLOYMENT.md` (full diagram, CI and hosting), `docs/ARCHITECTURE.md` (decisions),
`docs/METHODOLOGY.md` (how data is selected, dated and checked).

## Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Zustand
  and Lucide icons. The map is MapLibre GL JS v6 with PMTiles.
- **Backend:** Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, and PostgreSQL + PostGIS
  (Docker).
- **Data pipeline:** Python with httpx (the Wikidata API), Pydantic, pyshp and Shapely, tippecanoe
  for the tiles, and fontTools for the web fonts.
- **Quality:** ESLint and Prettier, Ruff, Vitest + Testing Library, Pytest, Playwright + axe, and
  GitHub Actions.

## Run it locally (macOS)
```bash
brew install node@24 uv tippecanoe colima docker docker-compose
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"   # node -v should print v24

npm ci --prefix frontend
(cd backend && uv sync) && (cd data-pipeline && uv sync)
npm run map:build      # downloads Natural Earth, Cliopatria, Pleiades and fonts; builds tiles and fonts
cp .env.example .env   # then set a local HG_DB_PASSWORD (and the same in the two URLs)
colima start && npm run db:up && npm run db:migrate && npm run db:seed
npm run data:export    # the database → static JSON the site reads (frontend/public/data)
npm run dev            # http://localhost:5173
npm run api            # optional: the API itself, http://localhost:8000/api/v1/docs
```

**Environment** (`.env`, from `.env.example`, never committed):
- `HG_DB_PASSWORD`, `HG_DATABASE_URL`: the local PostGIS database.
- `HG_TEST_DATABASE_URL`: a separate database for the backend tests.
- `HG_VISIBLE_STATUSES` (optional): which review statuses are shown.

The seed data is committed, so `data:seed` (re-fetching from Wikidata) is needed only to change the
event list.

## Tests
```bash
npm run typecheck && npm run lint && npm test && npm run build
npm run test:e2e       # builds for GitHub Pages and tests it on a local stand-in
npm run test:live      # the same suite against the deployed site
npm run perf           # performance baselines (see ADR-041)
```
- **Unit and component tests:** Vitest. These include a parity test showing that browser search and
  filters return the same results as the database.
- **Backend:** Pytest against a real PostGIS database.
- **Pipeline:** Pytest.
- **End to end:** Playwright, covering the main flows and failure cases plus axe accessibility
  checks on every page at desktop and phone sizes.

CI runs all of them on every pull request. The site is deployed from `main` and then tested live.

## Data, sources and licences
- **Event facts:** Wikidata, CC0. Each event links its Wikidata item; Wikipedia is linked as a
  reference only, and no text is copied.
- **Images:** Wikimedia Commons, each credited with its creator, licence and source.
- **Basemap and modern borders:** Natural Earth, public domain.
- **Historical borders:** Cliopatria (Seshat), CC BY 4.0. **Ancient places:** Pleiades, CC BY 3.0.
- **Fonts:** Source Serif 4 and Source Sans 3 by Adobe, SIL OFL 1.1, served as renamed subsets.
- **Code libraries:** permissive licences only (MIT, ISC, BSD, Apache), checked by `npm run licences`.

Details are in `docs/DATA_LICENSES.md`, `docs/DATA_SOURCES.md` and `THIRD_PARTY_NOTICES.md`.

**Content policy:** event facts come from Wikidata, never from AI. Summaries are drafted
with AI from cited public-domain and reference sources, labelled as AI-drafted, and kept in
[data/reviews/events.toml](data/reviews/events.toml). Only the editor can mark an event verified.

**Project licence:** none chosen yet, so the code is all rights reserved for now. The data and
media keep their own licences, listed above.

## Limitations
- No event is verified yet. 15 events (the Roman world collection) have a drafted summary; the rest
  show recorded facts only.
- 433 events is a curated sample, not a complete history. Coverage is measured in
  `data/seed/report.md`.
- 191 of the 433 events have no coordinates on Wikidata, so they are not drawn on the map; the
  events list and the event pages still show them.
- Event locations are single points; borders are approximate and the historical layer is
  coarse at world scale.
- Deep links are served by GitHub Pages' 404 page, so search engines may not index them.

## Roadmap
- Review the drafted summaries, add more in small batches, and write introductions for the
  collections.
- Fill data gaps: coordinates for unmapped events, and more events from the Americas before 1500.
- Optional AI, as a proposal only (`docs/AI_PROPOSAL.md`): first a plain-English search that needs
  no AI, then drafting help for the editor, and visitor-facing AI only once content is verified.

## Repository layout
```
frontend/        React app; e2e/ (Playwright), perf/, scripts/ (Pages stand-in, screenshots)
backend/         FastAPI + SQLAlchemy/PostGIS API (read-only), migrations, importer, static export
db/              local PostGIS image
data-pipeline/   map tiles and fonts, the Wikidata seed pipeline
data/            manifests (curated event list), seed data, collections, recorded source metadata
docs/            spec, architecture decisions, deployment, methodology, progress, licences
.github/         CI and Site workflows, issue templates
```

Found a mistake? [Report an issue](https://github.com/Ibz909/History-Globe/issues/new/choose).
There are templates for inaccuracies, geography, attribution, copyright and broken links.
