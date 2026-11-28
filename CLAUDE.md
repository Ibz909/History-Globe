# History Globe — agent rules

Interactive historical atlas (rebuild of a university CS project): explore world history by place and time on a 2D map / 3D globe with a timeline. Portfolio-grade, educational, read-only. Full spec: `docs/SPEC.md` — read ONLY the sections relevant to the current phase. Progress: `docs/PROGRESS.md`.

## Hard rules (never break)
- Never fabricate historical facts, dates, coordinates, borders, references or image credits.
- Only use data/media whose licence is verified and recorded (prefer CC0 / public domain / CC BY). No scraping of commercial sites, Google Images or social media. Respect API rate limits; identify with a User-Agent.
- AI-drafted prose is allowed only with cited sources and status `pending_review`. **Only the human owner may set `verified`.** Production exposes `verified` content only.
- Never push, deploy, add paid services, or choose a project licence without explicit approval.
- Never commit secrets or real `.env` files. Never rewrite/delete Git history.
- Never claim a test passed or a feature works unless you actually ran/validated it.

## Workflow
- Work one phase at a time (SPEC §Phases). Before a phase: read PROGRESS.md, present a short plan + risks, wait for approval. Within a phase, make routine decisions yourself.
- After a phase: run typecheck, lint, tests, build (as applicable); update PROGRESS.md (done, files, decisions, commands, results, known issues, next step); give a concise summary; STOP and wait.
- Ask before changing: stack, visual identity, architecture, licensing, anything destructive or costly.
- Keep changes focused; no speculative abstractions or empty placeholder files; don't re-read the whole repo.
- Record significant decisions in `docs/ARCHITECTURE.md` (short ADR-style entries).

## Fixed decisions (change only with approval)
- Monorepo: `frontend/` (React 19, TS strict, Vite, Tailwind v4 with tokens in CSS `@theme`, React Router, TanStack Query, Zustand, Motion, Lucide), `backend/` (Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic), `data-pipeline/` (Python, pandas, httpx, SPARQL), `data/`, `docs/`.
- Tooling: Node 24 LTS + npm; Python via `uv`; ESLint + Prettier; Ruff; Vitest + RTL; Playwright; Pytest; Docker Compose (PostgreSQL + PostGIS) for local dev; GitHub Actions CI.
- Map: MapLibre GL JS v5, ONE map instance, switch with `setProjection` (`globe` / `mercator`). Basemap = Natural Earth → vector tiles via tippecanoe → **PMTiles** served statically. Self-hosted glyph PBFs for labels. No paid tiles/keys.
- Dates: store **astronomical integer years** (1 BCE = 0, 2 BCE = −1) + optional month/day + precision + uncertainty. Convert only at display (never show "year 0"). Don't use JS `Date` or SQL `date` for historical dates. Record Wikidata calendar model (Julian/Gregorian).
- State: the **URL is the source of truth** for filters, time range, selection and projection; Zustand holds UI-only state.
- Events are fetched by a **curated list of Wikidata QIDs** (`data/manifests/`), not broad class queries.
- Modern borders are labelled as modern when viewing past periods. Historical borders only from verified licensed datasets.

## Commands
(Fill in during Phase 1: install, dev, typecheck, lint, test, build, db up/migrate/seed.)
