# Deployment

The public site is static and served free by **GitHub Pages** at
https://ibz909.github.io/History-Globe/ (ADR-042). Nothing runs on a server: the API, the database
and the data pipeline are used to build the site, not to serve it.

## How it fits together

```mermaid
flowchart LR
  subgraph sources["Sources (licensed, recorded in DATA_LICENSES)"]
    WD["Wikidata<br/>events (CC0)"]
    NE["Natural Earth<br/>countries (public domain)"]
    CL["Cliopatria + Pleiades<br/>borders, places (CC BY)"]
    FO["Source Serif / Sans<br/>fonts (OFL)"]
  end
  subgraph build["Build (data-pipeline/, backend/)"]
    SEED["data/seed/events.json<br/>+ collections.toml<br/>(committed)"]
    DB[("PostGIS<br/>throwaway in CI")]
    API["FastAPI<br/>/api/v1"]
    EXP["app.export<br/>static JSON"]
    TILES["tippecanoe<br/>PMTiles + glyphs + web fonts"]
  end
  subgraph site["Static site (frontend/dist)"]
    APP["React app<br/>filters + search in the browser"]
    DATA["data/*.json"]
    MAP["map-assets/*.pmtiles<br/>fonts/"]
  end
  WD -->|"npm run data:seed"| SEED
  SEED -->|"npm run db:seed"| DB --> API -->|"npm run data:export"| EXP --> DATA
  NE & CL & FO -->|"npm run map:build"| TILES --> MAP
  APP --- DATA & MAP
  site -->|"Site workflow"| PAGES["GitHub Pages<br/>/History-Globe/"]
  COMMONS["Wikimedia Commons<br/>event images"] -.->|"loaded by visitors' browsers"| APP
```

## The Site workflow (`.github/workflows/site.yml`)
On every pull request and every push to `main`:
1. builds tippecanoe (cached) and the map assets, downloading the pinned sources (cached in
   `data/raw`);
2. starts a throwaway PostGIS container, runs the migrations and seeds it from the committed files;
3. exports the data the site reads (`npm run data:export`);
4. builds the site for `/History-Globe/` and runs the end-to-end + accessibility suite against a
   local copy served the way Pages serves it.

Pull requests stop there. On `main`, if the repository variable **`PAGES_ENABLED`** is `true`, it
then:

5. deploys `frontend/dist` with `actions/deploy-pages` (environment `github-pages`);
6. runs the same suite against the live site (`live-check` job), so a broken deploy shows as a
   failed run.

A full run takes about 8–10 minutes. It can also be started by hand: Actions → Site → Run workflow.

## Settings this depends on
- Repository: public (free Pages needs a public repository).
- Settings → Pages → Source: **GitHub Actions**.
- Settings → Secrets and variables → Actions → Variables: `PAGES_ENABLED` = `true`.
- No secrets are used. The CI database password is a throwaway for a container that lives only
  for the run.

## Common tasks
- **Deploy a change:** merge it into `main`. The site updates when the run finishes.
- **Check the live site locally:** `npm run test:live` (or `HG_LIVE_URL=<url> npm run test:live`).
- **Show verified records only:** in `site.yml`, set `HG_VISIBLE_STATUSES: '["verified"]'`. Today
  that would publish no events, because none is verified yet.
- **Roll back:** revert the merge on `main` (`git revert -m 1 <merge commit>` in a PR) and merge
  it; the next run deploys the previous state.
- **Pause deploys:** set `PAGES_ENABLED` to `false`. The current site stays online.
- **Take the site offline:** Settings → Pages → Unpublish site (or set Source to none).
- **Refresh the screenshots:** `node frontend/scripts/screenshots.mjs` (see
  `docs/screenshots/README.md` for credits).

## Behaviour to know about
- **Deep links** (`/History-Globe/events/Q83224`) are served by a copy of the app in `404.html`,
  because Pages has no rewrites. Visitors see the right page; the HTTP status is 404, so search
  engines may not index those pages.
- **Caching:** Pages sends `Cache-Control: max-age=600` and an ETag for every file and allows no
  custom headers. A new deploy reaches returning visitors within about 10 minutes.
- **HTTPS** is enforced by Pages. **CORS** does not apply: the site reads its own files. Event
  images are loaded from Wikimedia Commons.
- **Limits:** Pages sites should stay under 1 GB and have a soft bandwidth limit of 100 GB a month.
  This site is about 30 MB.
- The API (`npm run api`) is not deployed; it remains the local tool and the source of the export.
