# Progress

## Date corrections in the review file
Branch `feat/date-corrections` (from `main`). Asked for 2026-12-13 ("add a way to correct dates in
the review file").

### Done
- **Review file:** an optional `[events.date]` block (start, end, calendar, note, cite) replaces
  Wikidata's date; how-to at the top of `data/reviews/events.toml` (ADR-047).
- **Importer:** reads dates like "24 August 79" or "c. 202 BCE" into astronomical years and
  refuses unreadable dates, impossible days, an end before the start and uncited corrections.
- **Site:** the event page and explorer panel say what Wikidata gives and why the date differs,
  with numbered sources; the corrected date is used on the map, timeline and lists.
- Migration 0005 (`date_correction`).
- No date has been changed: which of the four doubtful dates to correct is the owner's decision.

### Validation
- Typecheck and lint OK; Vitest 195/195; backend 68/68 (incl. migration up and down); pipeline
  52/52; e2e + axe 46/46.
- Browser, with a temporary Vesuvius date block (not committed): the event page and explorer panel
  show the new date and "Wikidata gives 24 October 79 CE" with the note; no console errors.

### Next step
The owner decides on the four doubtful dates (Zama, Vesuvius, Edict of Milan, Lake Trasimene) and
adds a date block where Wikidata is wrong.

## Event text and review, first batch ✅ approved 2026-12-12
Branch `feat/event-reviews` (from `main`). Plan approved 2026-12-12 ("yes, build it"). Approved
for the public preview 2026-12-12 ("Yes, PR and merge"); the 15 texts stay `pending_review`.

### Done
- **Review file** `data/reviews/events.toml`: text, citations and status per event, with a how-to
  and `CHECK` notes. Strictly validated by the importer (ADR-046).
- **15 drafts** (the Roman world collection), all `pending_review` and `ai_drafted`. Sources read:
  Polybius, Plutarch, Suetonius, Tacitus, Pliny, Eusebius, Socrates Scholasticus, Ammianus,
  Jordanes, Procopius and Augustine in public-domain translations; the 1911 Britannica; Wikipedia
  (exact versions, reference only).
- **Site:** cited text in the explorer panel and event page, with a label saying it is AI-drafted
  and unchecked; a "Verified by the editor" badge for later; no placeholder boxes on events. About
  and Data methodology updated (About also wrongly said historical borders were still to come).
- Migration 0004 (sentence lists, citations, `ai_drafted`).

### Validation
- Typecheck and lint OK; Vitest 193/193; backend 63/63 (migration up and down); pipeline 52/52;
  Pages build and e2e + axe 46/46 (event page with written text added, desktop and mobile).
- Browser: Cannae (desktop) and Vesuvius (375 px, no overflow) show text, citations and label;
  Marathon (no entry) shows no empty boxes.
- Not checked by a person: the drafts themselves.

### Known issues
- Dates the owner should check: Zama (exact day), Vesuvius (August or autumn), Edict of Milan
  (February or June), Lake Trasimene (21 or 22 June). Date blocks in the review file can now
  correct them (see above).

### Next step
The owner checks the drafts one at a time in `data/reviews/events.toml` and sets `verified`.

## Phase 14 — Rebrand to TimeByGlobe ✅ approved 2026-12-12
Branch `feat/phase-14-rebrand` (from `main`). Reviewed and approved 2026-12-12 ("Approve and
merge"); committed only after that review, as the owner asked. Plan approved 2026-12-12 ("Approve as recommended"): icon recorded as the
owner's, all rights reserved; a minimal web app manifest; meta description says "guided
collections" (the site has no "stories"); screenshots and link preview retaken.

### Done
- **Name and tagline:** TimeByGlobe everywhere visible (header, explorer phone bar, tab titles,
  About, Licensing, Privacy, API title, map style name, tile metadata, pipeline User-Agent).
  "Explore the world through time." is the home heading and opens About. Home tab title
  "TimeByGlobe — Interactive World History"; other pages "<Page> — TimeByGlobe".
- **Wordmark:** owner's icon + "TimeBy" (ink) "Globe" (bronze) in Space Grotesk 600; one link named
  "TimeByGlobe", icon `alt=""`. The xl-only "An atlas of world history" label is gone.
- **Icons:** `data-pipeline/brand/icons.py` resizes the unchanged master
  (`docs/brand/TimeByGlobe-historical-favicon.png`) into favicon.ico (16/32/48), 16 and 32 PNGs,
  Apple touch icon (180, corners filled navy), icon-192/512 and brand-icon.webp (96).
- **Font:** Space Grotesk 2.0.0 (OFL, no Reserved Font Name) added to the font pipeline; a 2 KB
  subset of the wordmark letters at 600, preloaded; licence served and credited.
- **Metadata:** title, description, Open Graph, application name, manifest (`site.webmanifest`,
  no service worker). npm and Python package names renamed (`timebyglobe*`), lockfiles refreshed
  (names only).
- **Header fit (found while testing):** the icon made the 768 px header 33 px too wide, and the
  explorer header at 1024 px already overflowed by 136 px on the live site. The short data notice
  now shows below lg (below xl when the header holds search), and the explorer search is w-80
  below xl. No header overflows at 375, 768, 1024 or 1280.
- **Docs:** README, CLAUDE.md, ADR-045, DESIGN_SYSTEM (Type, Brand), DATA_LICENSES,
  THIRD_PARTY_NOTICES, DATA_SOURCES, METHODOLOGY, AI_PROPOSAL, SPEC note, screenshots.

### Kept on purpose
Repository name and `/History-Globe/` path, `history_globe` database and Docker names, `hg-`
prefixes (settings key `hg-map-settings`), HG Serif/HG Sans, internal plugin and logger names.

### Validation (all run 2026-12-12)
- Typecheck, lint (ESLint, Prettier, Ruff) OK; Vitest 190/190 (new wordmark test); backend 56/56;
  pipeline 52/52; `build:pages` OK; e2e + axe 44/44 (re-run after the header fixes).
- Browser (local Pages stand-in): Space Grotesk 600 loaded; icons, manifest and font return 200
  under `/History-Globe/`; titles correct; only 404s are deep-link documents (Pages' fallback).

### Known issues and limitations
- At 16×16 the icon reads as a blue-and-gold disc; landmarks, hand and arrow are lost. Kept as
  supplied; a simplified small-size version needs the owner's approval.
- icon-512.png is 367 KB (detailed artwork); only fetched by Android home-screen installs.
- The browser tab favicon was checked as served files, not viewed in a real tab strip.

### Next step
Merge and deploy; update the repo About description. The owner uploads the GitHub social
preview image (`frontend/public/social-preview.png`) in the repo settings.

## Phase 13 — Events list ✅ approved 2026-12-10
Branch `feat/phase-13-list-view` (from `main`). Plan approved 2026-12-10 ("Approve"). Closes the
SPEC §14 gap (an accessible, non-map list of the same events; desktop had none) and the SPEC §3
Timeline page, which was never built.

**Approved and merged 2026-12-10** ("Approve and merge"): PR #16 merged after all checks passed
(merge commit `6fd6370`); the Site workflow's build, deploy and live check passed (run
48620709769). Afterwards the README screenshots and the link-preview image were retaken from the
live site (they now show "Events" in the navigation and the home page's list link).

**Follow-up fix (2026-12-11):** the Privacy page still said the site was not publicly hosted. It now
names GitHub Pages as the host, says what GitHub's documentation says about visitor IP logging, and
links the GitHub Privacy Statement (owner: "Yes, fix it").

### Done
- **Events page** (`/events`, `pages/EventsPage.tsx`, its own 2.7 kB gzipped chunk, no map code):
  every event in date order, grouped by period (h2, with counts and a jump list) and century (h3;
  prehistory is not split). Each row: title linking to the event page, date, category, a content
  notice where set, and "Show on map" (opens the explorer with the event selected).
- **Same filters as the map:** the explorer's filter panel and URL keys (`from`, `to`, `cat`,
  `cont`, `in`, `q`), so a filtered list is shareable. "View these events on the map" carries the
  filters to the explorer; the explorer's filter panel has "View these events as a list" back.
  Phones: filters open on demand ("Show filters", `aria-expanded`). Desktop: a sticky panel that
  scrolls on its own.
- **Accessibility:** headings and ordered lists, "Skip to results", the filter panel's live result
  count, keyboard-only use, accessible names for every "Show on map" link.
- **Ways in:** "Events" in the top navigation; "Or browse events as a list" on the home page.
- **Header on phones (fix):** the top navigation ran off the screen below 768 px on every page with
  it (on the live site a 375 px phone laid the page out 687 px wide). The links now take their own
  row there, with the short "Unverified data" notice; desktop is unchanged, and About now shows on
  phones too.
- **Code:** `features/events/eventGroups.ts` (period/century grouping, date order),
  `filterSearch()` in `filterUrlState.ts` (replacing a stray comment), `ordinal` exported from
  `eventDates.ts`.
- **Tests:** unit tests for centuries (BCE/CE, no year 0), grouping and ordering, `filterSearch`;
  page tests (grouping, links, filters in the URL, empty state); e2e: list ↔ map with filters kept,
  an event from the list on the map, keyboard-only use, phone filters, and axe on the page
  (desktop, filtered, phone). The phone axe checks now wait for the page to load (they compared
  against `/explore` and never waited).

### Validation (all run 2026-12-10)
- `npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅
- `npm test` ✅ — Vitest 188/188, backend 56/56, pipeline 52/52
- `npm run test:e2e` ✅ — 44/44 (was 37)
- Browser (Pages build): desktop 1280/1440 and phone 375; filter panel scroll; no MapLibre or tile
  requests on `/events`; header width 375 px on a 375 px phone.

### Known issues and limitations
- No screen-reader session (VoiceOver/NVDA) yet; axe and the keyboard tests cover only part of WCAG.
- Events are listed under the year they began; a long event does not repeat in later centuries.
- The phone screenshot shows the explorer, which has its own top bar, so it never showed the header
  fixed here; it was left as it was.

### Next step
The backlog: verifying events, or stage 1 of the AI proposal (the no-AI search parser).

## Phase 12 — AI proposal ✅ approved 2026-12-10
Branch `feat/phase-12-ai-proposal` (from `main`). Plan approved 2026-12-10 ("Approve"). SPEC §15:
proposal only, so nothing is built, no provider account or key exists and the site is unchanged.

**Approved and merged 2026-12-10** ("Approve and merge"): PR #15 merged after all checks passed
(merge commit `d447f23`); the Site workflow's build, deploy and live check passed (run 48578877745).

### Done
- **`docs/AI_PROPOSAL.md`:** use cases and non-goals; how each SPEC §15 rule is met (server-side
  keys, provider interface with a disabled default, verified-only retrieval, schema-validated
  filter output mirroring `EventFilters`, no SQL or code, untrusted retrieved text, stated
  uncertainty, cost limits, works without AI); the hosting problem for a static site, with three
  options; privacy (UK GDPR); testing (golden query set, prompt injection, grounding, failure,
  accessibility); risks; decisions for the owner; rollout.
- **Recommendation:** stage 1 a no-AI plain-English search parser in the browser (free, static);
  stage 2 local-only drafting help for the owner (always `pending_review`); stage 3 visitor-facing
  AI only after enough events are verified and with an owner-set budget.
- **ADR-043** in `docs/ARCHITECTURE.md`. **Docs catch-up:** Phase 11b recorded as approved, merged
  and deployed; repo metadata recorded; README status and roadmap updated.

### Validation (run 2026-12-10)
- Docs only (no code changed). `npm run lint` ✅. Facts in the proposal checked against the code:
  the filter keys and `EventFilters` shape, the 12 category ids, 433 events all `imported`
  (none verified), the existing privacy page.
- No prices or free-tier limits are quoted: they change, and are left to confirm at decision time.

### Known issues and limitations
- Visitor-facing AI is blocked until events are verified (none are yet).
- Hosting AI for visitors needs a new service and possibly costs: owner decision.

### Next step
Done: see the approval note above.

## Phase 11b — Launch documentation ✅ approved 2026-12-10
Branch `feat/phase-11b-launch` (from `main`), PR #14. Plan approved 2026-12-09 ("Approve"). The site
went live during 11a's merge (2026-12-08); 11b documents and checks it.

**Approved and merged 2026-12-10** ("Approve and merge"): PR #14 merged after all checks passed
(merge commit `5413a96`); the Site workflow deployed it and its first `live-check` passed, 37/37
(run 48554309384). The live page carries the Open Graph tags and `social-preview.png`. On the
owner's "Yes, set them", the GitHub repository's description, homepage link (the live site) and
topics (history, maplibre, pmtiles, react, wikidata) were set.

### Done
- **Live checks:** `npm run test:live` runs the full e2e + axe suite against the deployed site
  (`playwright.live.config.ts`, `HG_LIVE_URL` for another URL). The Site workflow now does the same
  after every deploy (`live-check` job), so a broken deploy fails the run.
- **Screenshots** (`docs/screenshots/`, with credits): globe explorer, 2D map with historical
  borders, event page, home, phone. They are captured from the live site by
  `node frontend/scripts/screenshots.mjs`, and the only photograph is public domain.
- **Deployment guide** (`docs/DEPLOYMENT.md`): an architecture diagram (Mermaid); the Site workflow
  step by step; the settings it needs; deploying, rolling back, pausing and unpublishing;
  verified-only; caching, deep links, HTTPS/CORS and limits.
- **README rewritten:** live link, screenshots, features, how it works (diagram), stack, local setup
  and environment, tests, data sources and licences, content policy, project-licence status,
  limitations, roadmap, layout, issue link.
- **Link previews:** meta description and Open Graph / Twitter tags, plus a 1200×630
  `social-preview.png` of the home page.
- **Docs catch-up:** 11a recorded as approved, merged and launched.

### Validation (all run 2026-12-09)
- `npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅
- `npm test` ✅ — Vitest 171/171, backend 56/56, pipeline 52/52
- `npm run test:e2e` ✅ — 37/37 (local Pages stand-in)
- `npm run test:live` ✅ — 37/37 against https://ibz909.github.io/History-Globe/
- Checked each screenshot and the preview image by eye; README claims checked against the code
  (stack line corrected: no Motion or pandas dependency is used)
- The `live-check` job runs for the first time after this PR is merged

### Known issues and limitations
- University origins: the README says only that this is a rebuild of a university CS project. Details
  (university, year, what the original did) need the owner.
- No favicon yet (browsers show a default icon).
- No project licence (owner: "not now").
- Desktop list view (SPEC §14) remains on the backlog.

### Next step
Done: see the approval note above.

## Phase 11a — Static site for GitHub Pages ✅ approved 2026-12-08
Branch `feat/phase-11a-static` (from `main`), PR #13. Owner decisions (2026-12-08): host on free
GitHub Pages as a static site ("Yes, plan static Pages"); Phase 11 split into 11a (static site, CI)
and 11b (launch); the public site is a labelled preview that also shows unverified content
("Approve, preview"; exception recorded in CLAUDE.md). At PR time nothing was public.

**Approved and launched 2026-12-08:** owner made the repository public, enabled Pages (source:
GitHub Actions) and approved the merge; PR #13 merged after all checks passed (merge commit
`3d15afc`; CI ran the e2e suite, 37/37). On the owner's "Yes, set it", `PAGES_ENABLED=true` was set
and the Site workflow deployed to https://ibz909.github.io/History-Globe/ (run 48100515743);
checked in the browser: a deep link loads the map, tiles and event card with no failed requests.
Project licence: not chosen yet (owner: "not now").

### Done
- **Export** (`backend/app/export.py`, `npm run data:export`): the real API's answers written as
  JSON to `frontend/public/data/` (433 events, 6 collections, 258 countries; 2.5 MB, ~5 s).
- **Static client:** `services/api.ts` reads those files (same functions and shapes);
  `services/staticFilters.ts` does period, category, continent and country filtering, word search
  and trigram similarity in the browser, matching the API exactly on 31 recorded cases.
- **Base path and deep links:** builds for `/History-Globe/` (`npm run build:pages`); router,
  map assets and licence links follow the base; `404.html` fallback for deep links.
- **Pages stand-in** (`npm run serve:pages`): serves `dist/` the way Pages does (base, Range,
  404 fallback, `max-age=600`). The e2e suite runs against it; two new tests (deep link to an
  event, unknown event).
- **CI and deploy workflow** (`.github/workflows/site.yml`): map assets, throwaway PostGIS, seed,
  export, Pages build, e2e + axe on every PR; deploy step on `main` gated by `PAGES_ENABLED`.
- **Smaller changes:** API search ties broken by id (deterministic order); Vite's `/api` proxies
  removed (nothing calls them); perf harness counts `/data/` bytes; ADR-042.

### Files
`backend/app/export.py`, `backend/app/api/meta.py`, `backend/tests/test_export.py`;
`frontend/src/services/{api,staticFilters}.ts`, `src/features/filters/filterUrlState.ts`,
`src/main.tsx`, `src/components/map/MapView.tsx`, `src/pages/info/LicensingPage.tsx`,
`vite.config.ts`, `scripts/serve-pages.mjs`, `playwright{,.perf}.config.ts`, `e2e/*`,
`perf/measure.spec.ts`, `tests/{api,filters,globalSearch,pages,staticParity}.test.ts(x)`,
`tests/fixtures/static-parity.json`, package files; `.github/workflows/site.yml`; `.gitignore`,
`frontend/.prettierignore`; docs (ADR-042, CLAUDE.md, README, DEVELOPMENT_PLAN).

### Validation (all run 2026-12-08)
- `npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅ · `npm run build:pages` ✅
- `npm test` ✅ — Vitest 171/171 (33 parity tests new), backend 56/56 (2 new: export),
  pipeline 52/52
- `npm run test:e2e` ✅ — 37/37 against the Pages stand-in (2 new)
- Verified-only export (`HG_VISIBLE_STATUSES='["verified"]'`): 0 events, 0 collections, as
  expected today
- Browser check of the stand-in: deep link `/History-Globe/explore?…&event=Q83224` loads with
  status 404 (the fallback), the map, tiles (206 Range responses) and the event card; no failed
  requests
- The Site workflow itself runs for the first time on this PR

### Known issues and limitations
- Deep links answer with status 404 (Pages has no rewrites); pages still work for visitors.
- Pages allows no custom cache headers (10 minutes for everything, ETag revalidation).
- The explorer downloads all event summaries at once (about 45 KB gzipped); fine at this size.
- The site is a preview of unverified content until the owner verifies events.
- Desktop list view (SPEC §14) remains on the backlog.

### Next step
Owner: approve and merge PR #13. Then Phase 11b (launch) needs the owner's decisions: make the
repository public (free Pages needs it), choose a project licence, enable Pages and set
`PAGES_ENABLED=true`; then the first deploy, deployment docs, screenshots and the README.

## Phase 10b — Performance, caching, dependencies ✅ approved 2026-12-03
Branch `feat/phase-10b-perf` (stacked on `feat/phase-10a-qa`), PR #12 (stacked on #11). Plan
approved with the recommended options, including renamed font subsets (owner, 2026-12-03).

### Done
- **Baselines** (`npm run perf`, `frontend/perf/measure.spec.ts`): page loads (bytes by kind,
  first paint, largest paint, map ready, blocking time) on desktop and a 4×-slowed phone profile,
  frame rate on the GPU, API timings. Tables in ADR-041.
- **Fonts:** renamed subsets HG Serif / HG Sans (`data-pipeline/basemap/webfonts.py`, run by
  `npm run map:fonts`, which also writes `src/styles/fonts.css`): weights 400–700, core Latin plus
  a second file loaded only for other characters; licence files served next to them; credits on
  Footer, About, Sources and Licensing updated; core files preloaded. 585 → 186 KB on most pages.
- **Historical tiles:** ancient places from tile zoom 3, low-zoom detail 512; largest tile
  1.1 → 0.7 MB; borders view 3,525 → 2,477 KB; compared on screen, no visible difference.
- **API:** gzip (over 1 KB) and ETag revalidation (304 without a body). Explorer API data
  201 → 25 KB; the credits list 294 → 72 KB.
- **Caching rules** for the future host written down (ADR-041); TanStack Query already keeps data
  5 minutes and doesn't refetch on focus.
- **Dependencies:** npm audit fixed (dev-only `cross-spawn`), pip-audit clean, patch updates,
  `npm run licences` allow-list check (40 shipped packages, all permissive).
- **Review:** removed the unused `ProjectionToggle`; MapLibre chunk warning limit set with reason.

### Files
`data-pipeline/basemap/webfonts.py`, `tests/test_webfonts.py`, `history/{build,pleiades}.py`,
`tests/test_history.py`, `pyproject.toml`/`uv.lock` (fontTools[woff]); `backend/app/main.py`,
`tests/test_api.py`; `frontend/perf/`, `playwright.perf.config.ts`, `scripts/{build-fonts,
licences}.mjs`, `index.html`, `vite.config.ts`, `src/styles/{fonts,tokens}.css`, font credits in
`SiteFooter`, `About`, `Sources`, `Licensing`; package files; docs (ADR-041, DATA_LICENSES,
THIRD_PARTY_NOTICES, CLAUDE.md, README, DEVELOPMENT_PLAN).

### Validation (all run 2026-12-03)
- `npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅ (no chunk warning now)
- `npm test` ✅ — Vitest 137/137, backend 54/54 (2 new: ETag 304, gzip), pipeline 52/52 (4 new)
- `npm run test:e2e` ✅ — 35/35 with the new fonts and tiles
- `npm run perf` ✅ — before and after runs; checked in the dev server that pages use HG Serif /
  HG Sans, fetch only the two core files, and fetch the second file when Greek text appears

### Known issues and limitations
- Timings come from one Mac (M2) without network throttling; bytes are the portable measure.
- Caching headers for static files depend on the host (Phase 11); the preview server sends none,
  so on reload the basemap ranges were downloaded again.
- Turning on historical borders still costs about 1 MB of tiles at world view (all eras share the
  low-zoom tiles). Splitting tiles by era would cut it further but changes how the layer loads;
  not done.
- Desktop list view (SPEC §14) remains on the backlog (owner, 2026-12-03).

### Next step
Plan Phase 11 (deployment: host comparison and costs first) and wait for approval. No cost or
public launch without the owner's explicit approval.

## Phase 10a — End-to-end and accessibility tests ✅ approved 2026-12-03
Branch `feat/phase-10a-qa` (stacked on `feat/phase-9-geography`), PR #11 (stacked on #10). Phase 10
split in two (owner, 2026-12-03): 10a tests and accessibility, 10b performance, caching and
dependencies. End-to-end tests run locally; CI in Phase 11 (owner). axe-core (MPL-2.0) approved as a
test-only tool.

### Done
- **Playwright suite** (`frontend/e2e/`, `npm run test:e2e`): runs the production build and the
  real API; checks the database and map assets first and says how to fix them. SPEC §10 flows:
  open the site, switch projection (view kept), search and select a country, search and select an
  event and see its sources, a BCE date range (URL `from=-499&to=0`), a category filter, play and
  pause, the Sources page, mobile, API failure (map still works), missing map assets (message
  shown). Also: a guided journey (Next, Back, exit), historical borders following the event, and
  two keyboard tests.
- **Map-ready signal:** `data-map-state` on the map container (`loading` / `busy` / `idle`).
- **axe** (WCAG 2.0–2.2 A/AA) on all 17 pages and explorer states at desktop size, and 3 at
  phone size: all pass after the fixes below.
- **Keyboard walkthrough** (scripted Tab through the explorer, an event page and home): every stop
  has a visible focus style and a sensible order.

### Bugs found and fixed
- **Lists were missing events.** The API returns at most 200 per page and the app read only the
  first, so since Phase 8a (433 events) the explorer's timeline, event list, category counts and
  event search, and country pages, silently left out 233 events (e.g. "Wars & conflicts 90"
  while filtering gave 151). The client now fetches every page. Unit test + e2e test (the count
  shown must equal the filtered total).
- **Small targets (WCAG 2.5.8):** timeline bars were 10 px buttons; now 24 px buttons centred on the
  bar (bars keep their true length, via `cqw` units). Credit links on Sources are 24 px tall.
- **Timeline Tab trap:** every event was a Tab stop (433 presses to pass the timeline). Now one
  stop (the selected event, else the earliest shown); Left/Right move between events, Home/End to
  the ends; the track keeps its arrow keys for panning.
- **Polity card was mouse-only:** Enter on the focused map now acts on its centre like a click;
  the card takes focus and Escape returns it to the map. The key hint says so.

### Files
`frontend/playwright.config.ts`, `frontend/tsconfig.e2e.json`, `frontend/e2e/{global-setup,helpers,
explorer,failures,journeys,mobile,a11y}*.ts`, `frontend/src/services/api.ts`,
`frontend/src/components/map/MapView.tsx`, `frontend/src/components/explorer/Timeline.tsx`,
`frontend/src/pages/info/SourcesPage.tsx`, `frontend/tests/api.test.ts`, package files, docs
(ADR-040, THIRD_PARTY_NOTICES, CLAUDE.md, README, DEVELOPMENT_PLAN).

### Validation (all run 2026-12-03)
- `npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅ (existing MapLibre chunk warning)
- `npm test` ✅ — Vitest 137/137 (1 new), backend 52/52, pipeline 48/48
- `npm run test:e2e` ✅ — 35/35 (15 flows, 20 axe checks, 2 keyboard tests; ~1.6 min). The first
  13 were also run 3× each in parallel (39/39) with no flaky result.

### Known issues and limitations
- **No list view on desktop.** SPEC §14 asks for a non-map list/search view with the same events;
  the explorer has one only in the mobile sheet. Desktop has search and the timeline (now keyboard
  friendly), but no list. Owner (2026-12-03): add it in a later phase, not in 10a.
- Overlapping timeline bars still overlap as targets where their dates overlap; axe passes, but a
  list view would be the cleaner equivalent.
- axe catches only part of WCAG; there was no screen-reader session (VoiceOver/NVDA), and touch
  gestures still need a real phone.
- Checkboxes controlled by the URL settle a moment after the click (the URL write is async); not
  visible to users, but tests click and then wait.

### Next step
Plan Phase 10b (performance, caching, dependencies) and wait for approval. The desktop list view
(SPEC §14) stays on the backlog for a later phase.

## Phase 9 — Advanced geography ✅ approved 2026-12-03
Branch `feat/phase-9-geography` (stacked on `feat/phase-8b-pages`), PR #10 (stacked on #9).
Terrain style dropped (owner, 2026-12-02: optional, large, mostly cosmetic). Nothing is merged.

### Done
- **Licences checked** on each project's own site: Cliopatria (CC BY 4.0) and Pleiades (CC BY 3.0)
  used; historical-basemaps (GPL-3.0) and CShapes 2.0 (CC BY-NC-SA) rejected; OpenHistoricalMap
  acceptable but not used; routes deferred (no licensed dataset). `docs/DATA_SOURCES.md`.
- **Historical borders layer** in the explorer (not a separate view), off by default. Switched on
  in Map settings; kept in the URL (`hist=1`), so shared links and journeys keep it.
  - Shows the states of **one year**: the selected event's start year, else the playback step,
    else the start of the time range. With none: "Choose a year on the timeline to see borders".
    Outside 3400 BCE – 2024 CE it says Cliopatria has nothing for that year.
  - Legend: "Borders c. 1066 CE (approximate)", where the year came from, "Modern borders,
    dimmed", and a link to Sources. Bottom-left on desktop (above a journey bar), under the
    projection toggle on mobile.
  - Modern land turns blank, modern names and cities hide, modern borders dim to 35 %. Hovering a
    polity names it with its span; land with no recorded state says "Modern country · no state
    recorded here for this year".
  - Clicking a polity opens a small card: name, years of that territory, Wikidata link, and the
    modern country under the click (opens its panel). Closes on Escape, ×, or when the map moves.
- **Ancient place names** (Pleiades): 11,337 settlements, each for the span of its dated
  attestations, shown up to AD 640 from zoom 3.5; dot and name are one symbol, so dense areas thin
  out.
- **Pipeline** `npm run map:history` (`data-pipeline/history/`): downloads with the project
  User-Agent into `data/raw/{cliopatria,pleiades}` (gitignored), records URLs, versions and SHA-256
  in `data/reference/historical-geography.json`, converts years, keeps top-level Cliopatria rows
  (10,515 of 13,246), and builds `history.pmtiles` with tippecanoe. Also part of `map:build`.
- **Docs:** DATA_LICENSES (both datasets, with every change made), THIRD_PARTY_NOTICES, Sources,
  Methodology and Licensing pages, METHODOLOGY §9, ADR-039, CLAUDE.md commands.

### Decisions
- **Year conventions (checked against the data):** Pleiades documents "There is no year zero";
  Cliopatria's README says "negative for BCE" and its dates agree (Han from −206 = 206 BCE,
  Augustus from −27). Both are converted with BCE − 1 to astronomical years. Cliopatria has five
  rows that end at 0 right before rows starting at 1; 0 is kept as 1 BCE, so the spans stay
  contiguous.
- **Nesting:** Cliopatria lists groupings ("(Kingdom of England)" = England + Normandy + Maine in
  1066) and their members again with `MemberOf`. Only top-level rows are drawn.
- **No dropped rows** in the tiles (a dropped row would erase a state for its years); geometry is
  coarser below z6 instead (`--low-detail=10`).
- Ancient places stop at AD 640 because Pleiades ends Late Antiquity there; many of its places are
  attested later, which would put Roman names on medieval maps.

### Files
`data-pipeline/history/{__init__,years,cliopatria,pleiades,build}.py`,
`data-pipeline/tests/test_history.py`, `data/reference/historical-geography.json`,
`frontend/src/features/map/historicalBorders.ts`,
`frontend/src/components/explorer/HistoricalLegend.tsx`, changes in `basemapStyle.ts`,
`MapView.tsx`, `MapSettingsMenu.tsx`, `ExplorerPage.tsx`, `mapUrlState.ts`, the three info pages,
`frontend/tests/{historicalBorders,historicalLegend}.test.*`, `mapUrlState.test.ts`, `package.json`.

### Validation (all run 2026-12-02)
- `npm run typecheck` ✅ · `npm run lint` ✅ (ESLint, Prettier, Ruff)
- `npm test` ✅ — Vitest 136/136 (22 files, 4 new), backend Pytest 52/52, pipeline Pytest 48/48
  (7 new)
- `npm run build` ✅ (only the existing MapLibre chunk-size warning)
- `npm run map:history` ✅ — 10,515 polity rows, 11,337 places, `history.pmtiles` 17.3 MB
- Browser (desktop and 375 px), with the API and DB running:
  - 1066 range over Europe: Kingdom of England, Holy Roman Empire, Duchy of Aquitaine "nominally
    subject to Kingdom of France", Castile, Aragon, Papal States, Pisa, Genoa …; modern names
    hidden, borders dimmed.
  - 44 BCE: Roman Republic, Ptolemaic Kingdom, Parthian Empire (data confirmed in the build);
    Pleiades names (Col. Lugdunum, Poseidonia/Paestum, Carthago Nova …) thinned by collision.
    Clicking Greece (and a scripted click on Italy) opened the Roman Republic card (c. 44 BCE –
    43 BCE, Wikidata Q17167, "Greece today").
  - Fall of Constantinople selected → "Borders c. 1453 CE"; Crusades journey step 3 with `hist=1` →
    "Borders c. 1099 CE", flies to Jerusalem, legend above the journey bar.
  - Map settings toggle off → `hist` removed, layers hidden, modern names and land colour back.
  - Mobile: legend under the projection toggle; the settings panel now scrolls (it was cut off by
    the bottom sheet once the new row was added).

### Known issues and limitations
- Low-zoom tiles are about 1 MB each (every era is in them); a world view with the layer on loads
  several MB once. Splitting tiles by era would cut this if it matters (Phase 10 performance).
- Polity fills reuse the 7 pale political-map colours; neighbours can share a colour (unlike
  Natural Earth, Cliopatria has no map-colouring classes), so outlines carry the separation.
- Cliopatria coverage varies: some land has no state for a year (e.g. north-west Italy in 44 BCE),
  shown blank. These are the dataset's choices, not corrected here.
- Pleiades place titles are its own (mostly ancient, a few modern, e.g. "Wasserbillig"); ranks
  for label priority use the number of dated attestations, a display order only.
- The polity card is mouse/touch only; the same facts (name, years) are not yet reachable by
  keyboard, though the legend and event panel are.

### Next step
Approved by the owner 2026-12-03 (merge not yet permitted). Next: Phase 10 — plan and risks first,
then wait for approval.

## Phase 8b — Pages, collections and journeys ✅ approved — 2026-12-02
Branch `feat/phase-8b-pages` (stacked on `feat/phase-8a-data`). PRs #1–#8 are unmerged; nothing is
merged into `main`.

### Done
- **Event pages** (`/events/Q83224`): date (with calendar and disputed dates), places with links to
  today's countries, image with credit, map preview, Wikidata description, summary and significance
  placeholders, people and states involved, related events as a small timeline, and sources. The
  explorer's event panel links to it ("Full page").
- **Country pages** (`/countries/EGY`): name, region, status, other names, map of the country, its
  events as a dated list and timeline, and placeholders for "the modern state" and "earlier states
  and peoples" (kept separate, SPEC §6). Natural Earth and Wikidata sources. Linked from the
  country panel.
- **Collections** (`/collections`, `/collections/roman-world`): 6 collections in
  `data/collections/collections.toml` — the Roman world, the Crusades, independence in Latin
  America, the industrial age, decolonisation in Asia and Africa, and the Space Race (10–15 events
  each, all already in the dataset). Each page has the intro (owner-written; a placeholder for
  now), the events in order as a timeline, a map, a cover image with its credit, span, counts and a
  reading time once there is an intro.
  - The selection and titles were drafted by Claude, so each collection is `pending_review` and the
    page says so. Production (`verified` only) shows none until you verify them in the TOML file.
- **Guided journeys** (`/explore?journey=crusades&step=3`): each step selects its event, sets the
  time range to its period (other filters cleared), zooms the timeline and flies the map there.
  Progress bar, Back/Next/Finish, exit (×), Browser Back works, and a link back to the collection.
  Steps without a mapped point say so.
- **Supporting pages:** About, Sources & credits (all 378 image credits, from a new `/credits`
  endpoint), Data methodology, Copyright & licensing, Privacy (discloses that images load from
  Wikimedia's servers, what Wikimedia receives, and the one localStorage key), Report an issue.
  Shared footer with links to all of them; "Collections" and "About" are in the top bar; the
  design-system page moved to the footer. A not-found page, and page titles in the browser tab.
- **GitHub issue forms** (`.github/ISSUE_TEMPLATE/`): inaccuracy, geography, attribution,
  copyright, broken link. The Report page notes the repository is private for now.
- **Backend:** `collections` + `collection_events` tables (migration `0003`); the importer loads
  the TOML in the same transaction and refuses collections that name events not in the seed;
  `GET /collections`, `/collections/{slug}`, `/credits`, all filtered by visible statuses.
- **Data fixes:** three wrong matches from 8a corrected: "Mir" was a town in Belarus (shown as a
  space event in 1345), "Woodstock" a city in Illinois, "Battle of Saratoga" an 1896 battle. They
  are now the Mir space station, the 1969 Woodstock Festival and the 1777 Battles of Saratoga. The
  resolver now also refuses place hits ("urban-type settlement", "city in", "town in" …).
- **Two explorer bugs found and fixed while testing journeys:**
  - React Router hands functional URL updates the params of the last render, so two quick writes
    (a journey step, then the camera settling) undid each other. New `useUrlParams` builds each
    write on the latest URL.
  - A camera move asked for before the map's style loaded (any shared link) was cancelled when the
    projection was set. `MapView` now queues it until the map is ready.

### Validation (all run 2026-12-02)
| Check | Result |
|---|---|
| Typecheck, lint (ESLint, Prettier, Ruff) | pass |
| Frontend Vitest | **122/122** (new: journey URL state, journey bar, collection/event/sources/report pages incl. every issue-form link pointing at a file that exists, `useUrlParams` — confirmed to fail with plain `useSearchParams`) |
| Backend Pytest | **52/52** against PostGIS (new: collection order, spans and counts computed from the files, 404/422, hidden in verified-only mode, credits, importer refuses unknown events and rolls back). Migrations down/up |
| Pipeline Pytest | **41/41** (new: place-name hits refused, "settlement" wording inside an event description allowed) |
| Build | pass; every new page is its own small chunk (largest 6 kB) |
| Browser (desktop and 375 px mobile) | Roman world page: cover image + credit load from Wikimedia, map shows 12 of 15 events; journey step 1 → Second Punic War, ancient period, "no mapped point"; Next → flies to the Trebia; Browser Back → step 1. Direct link to Crusades step 3 on mobile flies to Jerusalem, URL keeps event, period and camera; the bar sits clear of the map controls. Event page (Hastings), country page (Egypt, 9 events), Sources (378 credits), Collections, not-found page; console clean |

### Known issues and limitations
- **Collection intros are placeholders** until you write them (`intro` in
  `data/collections/collections.toml`). Please also review each selection and set
  `status = "verified"` when you're happy.
- **Space Race and decolonisation journeys barely move the map:** 0 of 15 and 2 of 14 of their
  events have coordinates on Wikidata. The steps still open each event and set its period.
- **Country "other names"** show every Natural Earth name (26 languages), which is long for some
  countries.
- **Issue forms** only work for people with access until the repository is public.
- **Privacy page:** the hosting and server-log section is a stub until a host is chosen (Phase 11).
- **No separate Timeline page** (SPEC §3): the explorer's timeline and the per-page timelines cover
  it for now.
- The MapLibre chunk (1.1 MB, 307 kB gzipped) still triggers Vite's size warning; Phase 10.
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Commands
- `npm run db:migrate` (adds `0003`), then `npm run db:seed` (now also imports collections).

### Next step
Approved by the owner 2026-12-02. Next: Phase 9 (advanced geography) per SPEC, planned first.

## Phase 8a — Richer data (dataset + images) ✅ approved — 2026-11-29
Branch `feat/phase-8a-data` (stacked on `feat/phase-7-timeline`). PRs #1–#7 are unmerged; nothing is
merged into `main`.

### Done
- **Dataset: 433 events** (was 176), from 479 curated candidates (45 skipped with reasons, 1
  rejected: Olduvai Gorge has no date). Linked groups mean **74 events now have related events**
  inside the dataset (e.g. Second Punic War → Cannae, Zama, Third Punic War).
- **Coverage:** Europe **25%**. Every continent, period and category is present, and Antarctica
  appears for the first time (the British Antarctic Expedition, 1907–09).
- **Images:** 377 licensed Commons images (72 CC BY-SA), each with creator, licence and URL, source
  page, restrictions and retrieval time. 6 rejected by the policy, with reasons in the report.
- **Backend:** `event_images` table (migration `0002`, with licence and host checks). Imported;
  served in event detail.
- **Frontend:** the event panel shows the image with its full credit line and share-alike notice; a
  clear message when there's no licensed image.
- **Pipeline robustness:** media search hits are never picked, and Wikidata "busy" errors are
  retried.

### Validation (all run 2026-11-29)
| Check | Result |
|---|---|
| Pipeline Pytest | **38/38** (licence policy: PD/CC0/BY/BY-SA kept; NC, GFDL, no creator, no URL, foreign host rejected; new thumb host; tracking stripped; HTML to text; client busy-retry) |
| Backend Pytest | **45/45** against PostGIS, incl. image credit fields in the API and the database refusing non-Wikimedia or unlicensed images. Migration 0002 down/up |
| Frontend | Vitest **108/108** (incl. image credit and share-alike rendering, adapter mapping) |
| Browser | Battle of Lake Trasimene: Wikimedia image loads, captioned "Tom Bennett · CC BY-SA 3.0 · Wikimedia Commons" plus the share-alike note; "Part of: Second Punic War" opens that event, which lists Cannae, Zama and the Third Punic War; 433 events; console clean |

### Known issues and limitations
- **Wars now make up 35% of events** (151 of 433), up from 27%, because the linked groups lean on
  wars. Category balance could be restored in a later data pass.
- **191 events (44%) have no coordinates** on Wikidata, so they're unmapped (mostly wars, campaigns
  and movements). 59 have no derivable continent.
- **The Americas before 1500 remain thin:** the candidates I tried don't exist on Wikidata as dated
  event items. Prehistory now has 4 events.
- **Image credits are shown as Commons gives them.** Some creator fields are long or mix several
  people.
- **Hotlinked images contact Wikimedia** from the visitor's browser. The Privacy page (Phase 8b)
  must say so.
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Approved by the owner 2026-11-29. Next: plan Phase 8b (event and country pages, collections and journeys, supporting
pages). PRs #1–#8 are waiting for merge permission.


## Phase 7 — Timeline + playback (MVP) ✅ approved 2026-11-29 — **MVP complete**
Branch `feat/phase-7-timeline` (stacked on `feat/phase-6-map-data`). PRs #1–#6 are unmerged; nothing
is merged into `main`.

### Done
- **Zoomable timeline:** wheel, buttons and keys to zoom and pan; opens on 3000 BCE – today;
  "+N earlier/later" jumps; adaptive ticks on round historical years (never year 0); multi-year
  events as bars; selection marked; period bands.
- **Range selection on the timeline:** drag across the track or move the two keyboard sliders
  (spoken as "500 BCE"). It writes the same URL `from`/`to` as the filter panel, and the chip and
  count update with it.
- **Playback:** play/pause, restart, step back/forward, speed (½×–4×), During period / Cumulative,
  and a step readout with its event count. It runs over the chosen range or the visible span, in
  round steps (… "200 BCE – 1 BCE" → "1 CE – 199 CE" → "200 CE – 399 CE"). Data is filtered
  client-side with no requests per step; any filter change stops it.
- **Mobile:** compact timeline with step/play/readout; mode and speed in the expanded sheet; 44 px
  targets.

### Validation (all run 2026-11-29)
| Check | Result |
|---|---|
| Frontend | Vitest **105/105**: ticks (no year 0 across 64 zoom/position combos, round historical labels, single-year zoom, grouped deep time), view maths, playback steps (round years, BCE → CE crossing, every year covered exactly once), modes (multi-year, cumulative, **client rule = API overlap rule on the real seed**), RTL for range handles (BCE spoken, keys, delayed commit) and playback controls. Typecheck and lint pass |
| Backend / pipeline | unchanged; 43/43 and 30/30 |
| Browser, desktop | step through 3000 BCE → "200 BCE – 1 BCE" (2 events) → "1 CE – 199 CE" (3) → "200 CE – 399 CE" (4); Cumulative at 399 CE = 22. **Both 22 and 4 equal counts computed from the seed.** Drag 995–1502 CE → URL, sliders, chip, 15 matches; slider key → 1020 CE; Haitian Revolution drawn as a bar; wheel zoom keeps 1800 CE under the cursor; "+2 earlier" → view to 73,297 BCE; console clean |
| Browser, mobile 375×812 | compact controls (44 px), playback advances 1700 → 1710 CE, track with bars and dots |

### Known issues and limitations
- **Reduced motion:** Play stays available (user-started, pausable); stepping is the no-auto-advance
  alternative. I did not test with a screen reader or real reduced-motion system settings; the logic
  is unit-tested and the camera never moves during playback.
- **Pinch-zoom on the timeline** isn't implemented; touch users zoom with the buttons. Mouse wheel and
  trackpad gestures work.
- Pointer-drag tests ran through the browser tool, which reports "page navigated" when the URL
  updates; the results were confirmed from page state.
- The timeline marks every event individually; very large datasets would need aggregation into
  density bars (Phase 8+).
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Phase 8a (see above).


## Phase 6 — Map + data ✅ approved 2026-11-29
Branch `feat/phase-6-map-data` (stacked on `feat/phase-5-backend`). PRs #1–#5 are unmerged; nothing
is merged into `main`.

### Done
- **Filters, in the URL:**
  - Period presets and a custom year range (year + BCE/CE; no year 0, no backwards ranges).
  - Categories (with counts), continent, country ("Filter to this country") and a text filter.
  - Removable chips, "Reset all", and a live match count announced to screen readers.
  - Back undoes a filter. Map, list, timeline and country panel all follow the filters, with no
    flicker while loading.
- **Clustered markers:** numbered clusters up to zoom 4; clicking one zooms in. Choosing an event
  elsewhere flies to it.
- **Global search:** countries (instant, alternative names) and events (API), grouped, fully
  keyboard-operable, with a clear no-match message. Replaces the Phase 3 country search.
- **Panels:** the event panel adds "Show on map", participants, conflicting dates and related events.
  The country panel adds working country filtering, plus loading and filtered-empty states.
- **States:** loading, no-matches (with reset), data error (from Phase 5), and the related-events
  loading/empty states.
- **Fixed:** a fly-to that started before the side panel opened landed off-centre (ADR-030).

### Validation (all run 2026-11-29)
| Check | Result |
|---|---|
| Frontend | Vitest **84/84**: filter URL round-trips incl. BCE, presets, year entry; RTL behaviour tests for the filter panel (toggles, presets, chips, reset, debounced text), year input (BCE, year 0, backwards range), global search (alt-name country, debounced events, keyboard Enter/Escape, no-match), related events. Typecheck and lint pass |
| Backend / pipeline | unchanged; 43/43 and 30/30 |
| Browser, desktop | Medieval → 23 matches, 15 points; + Wars → 12 matches, 11 points (**both equal to counts computed independently from the seed**); cluster of 24 → zoom 1.4 → 2.25, split; search "Hastings" + Enter → event opens, map centred exactly on it; globe switch keeps centre, zoom, selection and ring; Egypt → Filter to this country → `in=EGY`, 5 matches, chip |
| Browser, mobile 375×812 | URL filter applied (18 disasters); sheet List/Filters switch shows the filter panel with chips and count |

### Known issues and limitations
- **No related pairs in the seed:** none of the 176 events links to another one in the dataset,
  so the related-events section always shows its empty state for now. The list is covered by
  component tests.
- Lists use one API page (≤ 200 events); fine for this seed, but paging is needed before the
  dataset grows (Phase 8).
- The timeline still has a fixed range and no playback (Phase 7).
- Screenshots from the in-app pane often lag behind the page, so results were checked through page
  state as well as visually.
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Phase 7 (see above).


## Phase 5 — Backend ✅ approved 2026-11-29
Branch `feat/phase-5-backend` (stacked on `feat/phase-4-data-pipeline`). PRs #1–#4 are unmerged;
nothing is merged into `main`.

### Done
- **Local database:**
  - Colima, the Docker CLI and Compose installed with Homebrew.
  - PostgreSQL 18 + PostGIS 3.7.0, built from official sources (`db/Dockerfile`), because the
    upstream PostGIS image is amd64-only.
  - Bound to 127.0.0.1 only; a random local password in the gitignored `.env`.
- **Schema** (Alembic `0001`): categories, countries, events (integer dates, check constraints,
  overlap and search indexes), event_locations (GiST), event_countries, sources, import_runs.
- **Importer** (`npm run db:seed`): strict validation, one transaction, idempotent, removes events
  dropped from the seed, and **never overwrites a review decision**.
- **API** (12 endpoints, OpenAPI at `/api/v1/docs`): overlap-rule year filters, country, continent,
  category, text and bbox (including across 180°). Pagination, GeoJSON for the map, grouped search,
  timeline density, one error shape, limits, CORS, caching headers.
- **Visibility:** development serves unverified imports with an "Unverified data" notice.
  Production refuses to start unless only `verified` is visible.
- **Frontend on real data:** TanStack Query client. Markers (all 119 locations), the timeline, the
  list, the event panel (with "At the time", content notices and a Wikipedia reference link), the
  country panel and Home featured events all come from the API. Clear error state; the fixture is
  removed.
- **CI:** separate frontend, data-pipeline and backend jobs; the backend job runs Pytest against a
  PostGIS service container.

### Validation (all run 2026-11-29)
| Check | Result |
|---|---|
| Backend Pytest | **43/43** against real PostGIS: migration down/up, import matches seed, idempotent re-import, review status kept, stale removal, invalid seed rolls back; overlap rule on 9 ranges incl. BCE and open ends (expected values computed from the seed); multi-year match; category/continent/country combos; bbox incl. antimeridian; search; pagination; GeoJSON; density sums; detail (BCE/Julian/uncertain); related; errors (404/422/414/405); SQL-like input; status visibility; production guard |
| Frontend | Vitest 64/64 (incl. category contract with the backend, adapters, API errors); typecheck and lint pass |
| Pipeline | Pytest 30/30, Ruff pass |
| Browser (dev + API) | Explorer shows 176 events, markers and counts from the DB; Battle of Adwa detail from the API; Egypt panel lists its 5 events; console clean |
| API smoke | all 12 endpoints respond; `/api/v1/docs` served |

### Known issues and limitations
- **The "data unavailable" banner could not be shown live:** with the API stopped, the browser
  served cached responses (5-minute caching, working as designed). The error path is covered by
  API-client unit tests instead.
- After a re-import, browsers may show old data for up to 5 minutes (the cache max-age).
- Filters, search UI and playback are still off (Phase 6/7). The timeline's fixed range shows
  pre-800 BCE events as "+N earlier".
- No rate limiting in the app yet (for deployment, Phase 11). Collections, country histories and
  the sources page come in Phase 8.
- Backend tests need the local database running (`colima start`, `npm run db:up`).
- Still outstanding from Phase 1: your default Node 22 needs `brew reinstall node@22`.

### Next step
Phase 6 (see above).


## Phase 4 — Data pipeline ✅ approved 2026-11-28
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
Phase 5 (see above).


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
