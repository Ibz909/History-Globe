# TimeByGlobe (formerly History Globe) — agent rules

Interactive historical atlas (rebuild of a university CS project): explore world history by place and time on a 2D map / 3D globe with a timeline. Portfolio-grade, educational, read-only. Full spec: `docs/SPEC.md` — read ONLY the sections relevant to the current phase. Progress: `docs/PROGRESS.md`.

## Hard rules (never break)
- Never fabricate historical facts, dates, coordinates, borders, references or image credits.
- Only use data/media whose licence is verified and recorded (prefer CC0 / public domain / CC BY). No scraping of commercial sites, Google Images or social media. Respect API rate limits; identify with a User-Agent.
- AI-drafted prose is allowed only with cited sources and status `pending_review`. **Only the human owner may set `verified`.** Production exposes `verified` content only. *Owner-approved exception (2026-12-08):* the public GitHub Pages site is a labelled **preview** that also shows imported/pending content, always marked "Unverified"; switching to verified-only is one export setting.
- Never push, deploy, add paid services, or choose a project licence without explicit approval.
- Never commit secrets or real `.env` files. Never rewrite/delete Git history.
- Never claim a test passed or a feature works unless you actually ran/validated it.

## Workflow
- Work one phase at a time (SPEC §Phases), each on its own branch `feat/phase-N-<name>`. Push the branch and open a PR (stacked on the previous phase branch while that is unmerged). Merge into `main` only with the owner's explicit permission (phase approval ≠ merge permission); the phase-approval question also asks to merge, and merges use merge commits. Before a phase: read PROGRESS.md, present a short plan + risks, wait for approval. Within a phase, make routine decisions yourself.
- After a phase: run typecheck, lint, tests, build (as applicable); update PROGRESS.md (done, files, decisions, commands, results, known issues, next step); give a concise summary; STOP and wait.
- Ask before changing: stack, visual identity, architecture, licensing, anything destructive or costly.
- Keep changes focused; no speculative abstractions or empty placeholder files; don't re-read the whole repo.
- Record significant decisions in `docs/ARCHITECTURE.md` (short ADR-style entries).

## Fixed decisions (change only with approval)
- Monorepo: `frontend/` (React 19, TS strict (TypeScript 6.0.x until typescript-eslint supports 7), Vite, Tailwind v4 with tokens in CSS `@theme`, React Router, TanStack Query, Zustand, Motion, Lucide), `backend/` (Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic), `data-pipeline/` (Python, pandas, httpx, SPARQL), `data/`, `docs/`.
- Tooling: Node 24 LTS + npm; Python via `uv`; ESLint + Prettier; Ruff; Vitest + RTL; Playwright; Pytest; Docker Compose (PostgreSQL + PostGIS) for local dev; GitHub Actions CI.
- Map: MapLibre GL JS v6 (approved 2026-11-28; was v5), ONE map instance, switch with `setProjection` (`globe` / `mercator`). Basemap = Natural Earth → vector tiles via tippecanoe → **PMTiles** served statically. Self-hosted glyph PBFs for labels (fontnik from OFL fonts). No paid tiles/keys.
- Dates: store **astronomical integer years** (1 BCE = 0, 2 BCE = −1) + optional month/day + precision + uncertainty. Convert only at display (never show "year 0"). Don't use JS `Date` or SQL `date` for historical dates. Record Wikidata calendar model (Julian/Gregorian).
- State: the **URL is the source of truth** for filters, time range, selection and projection; Zustand holds UI-only state.
- Events are fetched by a **curated list of Wikidata QIDs** (`data/manifests/`), not broad class queries.
- Modern borders are labelled as modern when viewing past periods. Historical borders only from verified licensed datasets.

## Commands
Node 24 must be first on PATH (`export PATH="/opt/homebrew/opt/node@24/bin:$PATH"`). Run from the repo root.
- Install: `npm ci --prefix frontend && (cd backend && uv sync) && (cd data-pipeline && uv sync)`
- Map + font assets (Natural Earth → PMTiles; Cliopatria + Pleiades → history.pmtiles; Source Serif/Sans → glyph PBFs + renamed WOFF2 subsets HG Serif/Sans, which also regenerates `frontend/src/styles/fonts.css`; gitignored except that CSS): `npm run map:build` (parts: `map:data`, `map:history`, `map:fonts`)
- Brand icons (favicons, header icon; resized from `docs/brand/`, owner's artwork, never redrawn): `uv run --script data-pipeline/brand/icons.py`
- Seed data (Wikidata, ≤1 req/s, cached in data/raw): `npm run data:manifest` (names → QIDs → data/manifests/events.toml) then `npm run data:seed` (→ data/seed/events.json + report.md; add `-- --refresh` to re-fetch)
- Design fixture (Phase 2, Wikidata): `cd data-pipeline && uv run python -m fixtures.design_fixture` → `frontend/src/fixtures/designEvents.json`
- Local DB (Colima + Docker, PostGIS): `colima start` once per boot, then `npm run db:up` (needs repo-root `.env` from `.env.example`) → `npm run db:migrate` → `npm run db:seed` (events + `data/collections/collections.toml`); stop with `npm run db:down`
- Event text and review status: edit `data/reviews/events.toml` (how-to at the top; only the owner sets `verified`), then `npm run db:seed` and `npm run data:export`
- Static data (the site reads it, not the API; rerun after seeding): `npm run data:export` → `frontend/public/data/` (gitignored)
- Dev server: `npm run dev` → http://localhost:5173 · API (optional, for its docs and the perf timings): `npm run api` → http://localhost:8000/api/v1/docs
- Typecheck: `npm run typecheck`
- Lint/format check: `npm run lint` (ESLint + Prettier + Ruff); fix: `npm run format --prefix frontend`, `uv run ruff format .`
- Tests: `npm test` (Vitest + both Pytest suites; backend tests need the DB up and `HG_TEST_DATABASE_URL`)
- End-to-end + accessibility (Playwright + axe; also in CI, `.github/workflows/site.yml`): `npm run test:e2e` (needs `data:export` and map assets; builds for Pages and serves it under /History-Globe/ itself)
- Live site (https://ibz909.github.io/History-Globe/, deployed by `.github/workflows/site.yml` from `main`; see docs/DEPLOYMENT.md): `npm run test:live` runs the e2e suite against it · screenshots + link-preview image: `node frontend/scripts/screenshots.mjs`
- Performance baselines (Phase 10b; same prerequisites): `PERF_LABEL=<name> npm run perf` → tables in the output and `frontend/perf-results/<name>.json`
- Licence check of shipped npm packages: `npm run licences`
- Build: `npm run build` · for GitHub Pages: `npm run build:pages --prefix frontend`, then `npm run serve:pages --prefix frontend` → http://127.0.0.1:4173/History-Globe/

