# History Globe — Specification

> The project was renamed **TimeByGlobe** in Phase 14 (ADR-045). This spec keeps its original name.

Read only the sections you need. Rules and fixed decisions live in `/CLAUDE.md`.

## 1. Vision & audience
- Answer for any event: what, where, when, why, significance, and how it relates to other events, places and periods.
- Feel: interactive atlas + encyclopaedia + digital museum. The map is the centre of everything.
- Audience: secondary/university students, teachers, enthusiasts, casual users. Don't assume users can recognise countries by shape — rely on labels, hover and search.

## 2. Visual identity
- Modern cartography + editorial typography + museum-style presentation. Not a SaaS dashboard, not "AI purple".
- Palette direction: muted ocean blues, natural greens, earthy browns, ivory/off-white backgrounds, charcoal text, muted bronze/gold accents, accessible category colours.
- Type: an editorial serif for titles + a readable sans for UI/body. Openly licensed and self-hosted (the same fonts as map glyph PBFs where possible).
- Tokens (in Tailwind `@theme`): colour, type, spacing, borders, radius, shadow, motion, breakpoints. Document them in `docs/DESIGN_SYSTEM.md`.
- Avoid: lots of rounded cards, gradients, glassmorphism, emoji controls, decorative icons, unnecessary modals/stats, card-in-card nesting, heavy animation. Organise with whitespace, alignment and hierarchy.

## 3. Pages
- **Home**: identity, one-line purpose, globe preview, "Start exploring", featured events/collections, a short "how it works". Short — one click to the explorer.
- **Explore** (main app): map, 2D/3D toggle, timeline, markers, country selection, search, filters, event/country panels, map settings.
- **Timeline**: chronological browsing by period/category/region; links back to the map.
- **Collections**: curated topics and guided journeys (e.g. Silk Road, Roman Empire, Industrial Revolution, Space Race, decolonisation).
- **Country page** and **Event page**: shareable, with overview, events, timeline and references.
- **Supporting**: About, Sources & Credits, Data Methodology, Copyright & Licensing, Privacy, Report an Issue.

## 4. Map
- **3D globe**: smooth rotate/zoom, atmosphere, borders, labels, markers; optional idle rotation that stops when the user interacts.
- **2D flat map**: same layers, data, filters and styling.
- **Toggle `2D Map | 3D Globe`**: preserves the centre, an approximately equivalent zoom, selection, filters, time range and appearance; no data reload. Projection animation is limited (zoom-based blending) — expect an instant switch that keeps the view.
- **Basemap content**: soft oceans, natural land tones (optional public-domain Natural Earth shaded relief or NASA Blue Marble raster), coastlines, national borders, country labels, major cities at closer zooms. NO roads, POIs or commerce.
- **Labels**: zoom-dependent, collision-managed, small countries at closer zoom, multi-part countries handled (use Natural Earth label-point fields). Markers must not hide important labels.
- **Hover**: highlight + small accessible tooltip with the name + pointer cursor; never changes the selection.
- **Select** (click/tap): highlight, open the country panel, show its events, "zoom to" and "filter to this country", a clear deselect. Never silently clear existing filters.
- **Country search**: autocomplete, alternative names, keyboard navigation, fly-to, clear no-match state.
- **Settings** (saved in localStorage): style (natural / political / historical atlas once it exists) and toggles for borders, labels, cities, markers, historical layers. Never show unavailable styles as working.
- **Borders**: pick and document a Natural Earth worldview variant; mark disputed areas. Historical boundaries are future work (Phase 9), only from licensed sources, with uncertainty shown.
- **Performance**: WebGL markers (GeoJSON source + circle/symbol layers), clustering, zoom-appropriate detail, debounced handlers, minimal React re-renders, clean up the map on unmount (StrictMode-safe), WebGL-unavailable fallback, clear asset-load error states.

## 5. Explorer layout
- **Desktop**: compact top nav; the map fills most of the screen; collapsible left panel (search, period, categories, region/country, active-filter chips, reset, match count); contextual right panel (country OR event OR collection — one at a time); bottom timeline; floating map controls.
- **Mobile**: full-screen map, bottom sheets, touch targets ≥44px, accessible search, expandable timeline, simple projection toggle. Design it separately — don't just shrink the desktop layout.

## 6. Content model
**Event** (main entity): id, wikidata_id, title, alt names, summary, description, significance, start/end (astronomical year + optional month/day), date precision, uncertainty/disputed flag, categories (primary + related), locations[] (name, geometry, precision, modern country, historical context), historical entities, figures, related events, media, sources, licence, verification status, timestamps.
- Events can have several locations, approximate locations, or none. Never give a broad event a falsely precise point.
- **Categories** (each gets an accessible colour AND an icon — never colour alone): Wars & conflicts; Politics & government; Empires & civilisations; Science & discoveries; Inventions & technology; Exploration & migration; Art & culture; Religion & philosophy; Natural disasters; Economy & trade; Social movements; Space exploration.

**Country profile**: every country in the dataset can be selected. Name, alt names, region, geometry, overview, periods, events, figures, entities, media, sources. Keep three things separate: the modern state, events within its present-day borders, and earlier polities on that land. Empty sections show "Detailed historical information for this region is currently being expanded." Never pad content.

**Event panel**: title, date, location, category, image (with credit), summary, significance, sources, a link to the full page, related events.

## 7. Timeline
- Single year or range; start/end inputs; BCE/CE formatting; approximate dates ("c. 500 BCE").
- Period presets (Prehistory, Ancient, Medieval, Early modern, Modern, Contemporary), labelled as approximate and region-dependent.
- Adaptive ticks (millennia → years), zoomable, event-density strip, clear selection marker, synced with the map and filters. Use D3 scales only where they help.
- Playback: play, pause, restart, speed, step forward/back, chosen range. Two clearly labelled modes: **During period** and **Cumulative (up to date)**. Keeps active filters, avoids request floods (filter client-side from cached data), has a reduced-motion alternative.
- Overlap rule: an event matches a range [a,b] if start ≤ b AND (end ?? start) ≥ a.

## 8. Data sources & licensing
- **Wikidata** (CC0): events, dates, coordinates, countries, figures, entities. Store QIDs and source URLs. Never query live from the browser. Watch out: SPARQL/RDF years may be astronomical while the JSON uses historical numbering — verify, and normalise to the internal convention. Handle precision codes and the calendar model.
- **Natural Earth** (public domain): countries, labels, coastlines, cities, shaded relief.
- **Wikimedia Commons**: licences vary per file. Record title, creator, source URL, licence + URL, attribution text, PD status, modifications, retrieval date and restrictions. Prefer PD/CC0/CC BY; CC BY-SA only when its terms are met; skip unknown licences.
- **Wikipedia** (CC BY-SA 4.0): use as research and reference. If text is reused or adapted, attribute it, keep it share-alike, and keep it marked separately from original text.
- **Prose policy**: Wikidata gives no paragraphs. Summaries and significance are drafted from cited sources, stored as `pending_review`, and published only after the owner sets `verified`.
- **Docs to maintain**: `docs/DATA_SOURCES.md`, `docs/DATA_LICENSES.md`, `docs/ATTRIBUTIONS.md`, `docs/METHODOLOGY.md`, root `THIRD_PARTY_NOTICES.md`.
- **Attribution in the UI**: map credits on the map itself, image captions, event/country pages, and the Sources & Credits page (a credits page doesn't replace credits on the map).

## 9. Data pipeline (`data-pipeline/`)
Stages: acquire → store raw → normalise → dates → locations → categories → dedupe → licence check → enrich → validate → review → import.
- Input: curated QID manifests. httpx with timeouts, retries with exponential backoff, rate limiting, User-Agent, on-disk cache, resumable runs, retrieval metadata.
- Validate: unique ids, lat/lng ranges, required fields, date consistency/precision, duplicates, country codes, categories, source URLs, licence metadata. Keep uncertain records when the uncertainty can be represented.
- Statuses: `imported`, `pending_review`, `verified`, `disputed`, `rejected`.
- Initial dataset: 100–200 events covering every inhabited continent, all major periods and all categories; avoid a Europe/North America skew. Produce a coverage report (continent × period × category). Expand to 500+ only once the pipeline is reliable.

## 10. Database (PostgreSQL + PostGIS)
Add tables only as phases need them. Candidates: countries, country_histories, events, event_locations (geometry, GiST index), categories, event_categories, historical_entities, figures, sources, event_sources, media, collections (ordered events), historical_boundaries (geometry, valid range, source, licence, uncertainty — reserved).
- Foreign keys, B-tree indexes on start/end year, spatial indexes, Alembic migrations, transactional idempotent imports, raw vs published separation, schema ready for multilingual content later (not implemented now).

## 11. API (FastAPI, `/api/v1`)
- `health`, `metadata`
- `countries`, `countries/{id}`, `countries/{id}/history`, `countries/{id}/events`
- `events`, `events/{id}`, `events/{id}/related`, `events/geojson`
- `search`, `timeline`, `timeline/density`, `categories`, `collections`, `collections/{id}`, `sources`
- Filters: start/end year (overlap rule), country, region, category, q, bbox, status (internal only).
- Pydantic schemas, pagination, a consistent error shape, OpenAPI docs, env-based config, restricted CORS, request limits, caching headers, parameterised queries, sanitised external text, no internal errors exposed in production, no open URL-fetch endpoints, import jobs not public.
- The frontend can run on static seed JSON until Phase 5, then switches to the API.

## 12. Search & filters
- One global search with grouped results: countries, events, places, figures, entities, collections. Debounced, keyboard-navigable, matches alternative names, clear empty state.
- Selecting a result does the right thing: country → fly-to + profile; event → fly-to + details; collection → open it.
- Filters combine, show as chips, reset individually or all at once, and are kept in the URL.

## 13. Collections & journeys (Phase 8)
- Intro, context, ordered events, locations, images, references, timeline, reading time.
- A journey step moves the map, sets the period and opens the event; shows progress; back/next; exit to free exploration.

## 14. Accessibility & privacy
- Target WCAG 2.2 AA: semantic HTML, labels, visible focus, full keyboard use, correct ARIA, contrast, reduced motion, accessible tooltips/dialogs/panels.
- **Non-map alternative**: an accessible list/search view with the same events.
- Neutral, sourced framing; mark disputed interpretations; content notices for atrocities; care with colonial history and territorial disputes.
- No accounts, trackers or ads, and no unnecessary cookies. localStorage only for preferences. Reassess UK GDPR/PECR if personal data is ever collected.
- Issue reporting: a link to GitHub Issues with templates (inaccuracy, geography, attribution, copyright, broken link).

## 15. Future AI (Phase 12 — proposal only)
Optional, server-side, behind a provider abstraction; no keys in the frontend; retrieval from verified DB content only; structured filter output validated against a schema; no SQL or code execution; retrieved text treated as untrusted; uncertainty stated; cost limits. The core app must work without it.

## 16. Repo layout
```
frontend/{public/{fonts,map-assets},src/{app,components/{ui,layout,map,timeline,filters,search,countries,events,collections},pages,features,hooks,services,store,types,styles,utils},tests}
backend/{app/{api,core,models,schemas,repositories,services,database},migrations,tests}
data-pipeline/{queries,importers,processors,validators,tests}
data/{seed,reference,manifests}
docs/  .github/workflows/  docker-compose.yml  .env.example  THIRD_PARTY_NOTICES.md  README.md
```
A starting point — simplify where justified; don't create empty folders.

## Phases
Each phase has its own plan, validation and approval stop.

1. **Foundation**: inspect/initialise the repo; Vite + React + TS + Tailwind; ESLint/Prettier; Python projects (uv, Ruff, Pytest); `.gitignore`, `.env.example`; docs (README, ARCHITECTURE, DEVELOPMENT_PLAN, PROGRESS); cost estimate; Git workflow (feature branches, conventional commits). **Map proof of concept**: Natural Earth → PMTiles + self-hosted glyphs, globe ↔ mercator toggle keeping the view, hover/click on one layer. *Accept*: dev server runs; typecheck and lint pass; the POC proves both projections, labels and switching; no secrets.
2. **Design**: tokens, fonts, UI primitives, static layouts for Home, Explorer 3D, Explorer 2D, country panel, event panel, timeline, mobile — using a clearly labelled fixture dataset. *Accept*: distinctive atlas look, map-first, readable panels, workable mobile. **Stop for design approval.**
3. **Map engine**: full custom style, borders, labels, hover, select, zoom/reset, country search, settings, attribution, performance pass. *Accept*: both projections work; countries identifiable; search flies to the right country; mobile gestures work; no paid services.
4. **Data pipeline**: schemas, categories, date model, QID manifest, SPARQL, cache/retry, normalise, dedupe, licence metadata, statuses, validation tests, seed dataset + coverage report. *Accept*: repeatable runs; BCE correct; no unlicensed or fabricated content; diverse coverage.
5. **Backend**: Docker Compose PostGIS, SQLAlchemy models, Alembic, seed import, endpoints, filters, pagination, spatial queries, search, tests, OpenAPI. *Accept*: migrations and seed run; filters correct (including overlap); bad input handled; frontend reads real data.
6. **Map + data**: TanStack Query, category-styled clustered markers, event/country panels, global search, category/region filters, related events, loading/empty/error states, state kept across projections. *Accept*: correct placement and info; filters update the map; references shown.
7. **Timeline + playback** (see §7). *Accept*: ancient → modern works; multi-year events correct; playback is controllable; no year 0; keyboard accessible. **= MVP.**
8. **Pages & collections**: country and event pages, figures, related events, Commons imagery with attribution, collections, journeys, shareable URLs, bigger dataset.
9. **Advanced geography**: terrain/atlas styles, historical boundaries, routes and entities — only with licensed data; otherwise document the blocker and defer.
10. **QA**: architecture and dependency review, a11y, performance baselines (measure, don't guess), caching, Vitest/Pytest/Playwright. E2E coverage: open site, switch projection, search/select a country, select an event, change dates, filter a category, play/pause, open sources, mobile, API failure, missing map assets.
11. **Deploy**: compare free/cheap hosts (pricing, PostGIS, cold starts, limits, bandwidth), HTTPS, CORS, production migrations, CI, deployment docs, screenshots, architecture diagram, README (features, stack, setup, env, DB, methodology, sources, licences, tests, limitations, roadmap, university origins). **Approval before any cost or public launch.**
12. **AI (optional)**: proposal only (§15).
