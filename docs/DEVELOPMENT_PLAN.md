# Development plan

The phases are defined in `SPEC.md` §Phases. Each phase has its own plan, validation and approval
stop. Status is tracked in `PROGRESS.md`.

## Git workflow
- `main` stays releasable. Each phase gets its own branch (`feat/phase-2-design`, `fix/...`,
  `docs/...`), merged by PR after approval.
- Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `build:`.
- No pushes, deploys, paid services or licence choices without explicit owner approval. History is
  never rewritten or deleted.
- Generated assets (PMTiles, glyphs) and downloaded data are gitignored and rebuilt by scripts.
- Proposed first commit (when approved): `CLAUDE.md` + `docs/` on `main`, then Phase 1 on
  `feat/phase-1-foundation`.

## Cost estimate
| Phase | Expected cost | Notes |
|---|---|---|
| 1–10 | £0 | Local tools only; Natural Earth / Wikidata / Commons are free; no tile or API keys |
| 11 (deploy) | £0–low | Static frontend + PMTiles on a free static host is possible; PostGIS hosting needs a comparison and **approval** |
| CI | £0 | GitHub Actions free minutes (private repos have a monthly allowance) |

## Next phases (summary)
2. Design: tokens, fonts, UI primitives, static layouts with a labelled fixture dataset. Stop for design approval.
3. Map engine: full style, search, settings, attribution, performance.
4. Data pipeline: Wikidata via the QID manifest, date model in Python, validation.
5. Backend: PostGIS via Docker Compose, models, migrations, endpoints.
