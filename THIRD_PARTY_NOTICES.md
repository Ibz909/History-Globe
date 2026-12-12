# Third-party notices

Licences were checked from package metadata or the publisher's site on 2026-11-28.

## Data and fonts
- **Natural Earth**: public domain. https://www.naturalearthdata.com/
- **Source Serif 4, Source Sans 3**: SIL Open Font License 1.1, © Adobe (Reserved Font Name "Source"). Served as renamed, trimmed WOFF2 subsets (HG Serif, HG Sans) and as map glyph PBFs under neutral names; see `docs/DATA_LICENSES.md`.
- **Space Grotesk** 2.0.0: SIL Open Font License 1.1, © The Space Grotesk Project Authors (no Reserved Font Name). Served as a SemiBold subset holding only the letters of the TimeByGlobe wordmark; see `docs/DATA_LICENSES.md`. https://github.com/floriankarsten/space-grotesk
- **Wikidata**: CC0 1.0 (seed dataset facts).
- **Cliopatria** v0.2.2 (Seshat Global History Databank): CC BY 4.0. Historical borders, modified (see `docs/DATA_LICENSES.md`). https://github.com/Seshat-Global-History-Databank/cliopatria
- **Pleiades** (ISAW, NYU), `pleiades.datasets` v4.1: CC BY 3.0. Ancient place names, modified (see `docs/DATA_LICENSES.md`). https://pleiades.stoa.org/
- **Wikimedia Commons images**: each under its own licence (public domain, CC0, CC BY or CC BY-SA), credited next to the image with creator, licence and source. The full list is in `data/seed/events.json` (`images[]`).

## Frontend runtime (shipped to browsers)
- MapLibre GL JS 6.20: BSD-3-Clause
- pmtiles 4.5 (JS): BSD-3-Clause
- React / React DOM 19.3: MIT
- React Router 8.5: MIT
- Tailwind CSS 4.3 (generated CSS): MIT
- Lucide icons (`lucide`, `lucide-react` 1.83): ISC
- Zustand 5.1: MIT
- TanStack Query 5.108: MIT

## Backend runtime
- FastAPI: MIT · Starlette: BSD-3-Clause · Pydantic / pydantic-settings: MIT · Uvicorn: BSD-3-Clause
- SQLAlchemy 2.1, Alembic 1.20, GeoAlchemy2 0.21: MIT
- psycopg 3.3: LGPL-3.0 (used unmodified as a library; not redistributed)

## Database (server software, run locally; not distributed)
- PostgreSQL 18: PostgreSQL Licence · PostGIS 3.7: GPL-2.0-or-later
- Local runtime: Colima (MIT), Docker CLI and Compose (Apache-2.0)

## Build tools (not shipped)
- tippecanoe 2.79: BSD-2-Clause
- fontnik 0.7.7: BSD-3-Clause
- pyshp 3.1: MIT · httpx 0.29: BSD-3-Clause · shapely 2.2: BSD-3-Clause · Pydantic 2.14: MIT
- Playwright 1.65 (`@playwright/test`, and the Chromium it downloads for tests): Apache-2.0
- fontTools 4.69 (MIT), with Brotli (MIT) and Zopfli (Apache-2.0) for WOFF2: build-time only, to make the web font subsets
- axe-core / `@axe-core/playwright` 4.14: MPL-2.0. Test-only (accessibility checks); never shipped to visitors, not modified (owner approved 2026-12-03)
- Vite, TypeScript, ESLint, Prettier, Vitest, Ruff, Pytest: see each package's licence
