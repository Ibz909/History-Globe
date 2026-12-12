# Development plan

The phases are defined in `SPEC.md` §Phases. Each phase has its own plan, validation and approval
stop. Status is tracked in `PROGRESS.md`.

## Git workflow
- **`main` only changes with the owner's explicit permission.** Each phase is built on its own branch
  (`feat/phase-N-<name>`), and a branch is merged into `main` only after the owner approves both the
  phase and the merge. Since 2026-12-08 the phase-approval question also asks to merge (owner: "i
  want things to be updating on github"); merges use merge commits. PRs #1–#12 were merged in
  order on 2026-12-08.
- Until a phase is merged, the next phase's branch starts from the previous phase branch, so work
  continues without touching `main`.
- **GitHub:** each phase branch is pushed to the private repo `Ibz909/History-Globe` and gets a pull
  request. A phase that builds on an unmerged one is opened as a *stacked* PR, based on the previous
  phase branch, so its diff shows only that phase. Merging a PR into `main` is the owner's
  decision; the agent never merges or enables auto-merge without explicit permission.
- **CI** (`.github/workflows/ci.yml`) runs typecheck, ESLint, Prettier, Vitest and the build
  (frontend), plus Ruff and Pytest (backend, data-pipeline) on every PR and on pushes to `main`. It uses no
  secrets and deploys nothing. GitHub Actions minutes are free within the private-repo allowance.
- Small fixes outside a phase use `fix/...` or `docs/...` branches under the same rule.
- Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `build:`.
- No pushes, deploys, paid services or licence choices without explicit owner approval. History is
  never rewritten or deleted.
- Generated assets (PMTiles, glyphs, web fonts built from downloads) and downloaded data are
  gitignored and rebuilt by scripts.

| Branch | Based on | Status |
|---|---|---|
| `main` | — | `CLAUDE.md` + `docs/` baseline (48f6cbb) |
| `feat/phase-1-foundation` | `main` | Phase 1 approved 2026-11-28; PR #1; merged into `main` 2026-12-08 |
| `feat/phase-2-design` | `feat/phase-1-foundation` | Phase 2 approved 2026-11-28; PR #2 (stacked on #1); merged into `main` 2026-12-08 |
| `feat/phase-3-map-engine` | `feat/phase-2-design` | Phase 3 approved 2026-11-28; PR #3 (stacked on #2); merged into `main` 2026-12-08 |
| `feat/phase-4-data-pipeline` | `feat/phase-3-map-engine` | Phase 4 approved 2026-11-28; PR #4 (stacked on #3); merged into `main` 2026-12-08 |
| `feat/phase-5-backend` | `feat/phase-4-data-pipeline` | Phase 5 approved 2026-11-29; PR #5 (stacked on #4); merged into `main` 2026-12-08 |
| `feat/phase-6-map-data` | `feat/phase-5-backend` | Phase 6 approved 2026-11-29; PR #6 (stacked on #5); merged into `main` 2026-12-08 |
| `feat/phase-7-timeline` | `feat/phase-6-map-data` | Phase 7 approved 2026-11-29 (MVP complete); PR #7 (stacked on #6); merged into `main` 2026-12-08 |
| `feat/phase-8a-data` | `feat/phase-7-timeline` | Phase 8a approved 2026-11-29; PR #8 (stacked on #7); merged into `main` 2026-12-08 |
| `feat/phase-8b-pages` | `feat/phase-8a-data` | Phase 8b approved 2026-12-02; PR #9 (stacked on #8); merged into `main` 2026-12-08 |
| `feat/phase-9-geography` | `feat/phase-8b-pages` | Phase 9 approved 2026-12-03; PR #10 (stacked on #9); merged into `main` 2026-12-08 |
| `feat/phase-10a-qa` | `feat/phase-9-geography` | Phase 10a approved 2026-12-03; PR #11 (stacked on #10); merged into `main` 2026-12-08 |
| `feat/phase-10b-perf` | `feat/phase-10a-qa` | Phase 10b approved 2026-12-03; PR #12 (stacked on #11); merged into `main` 2026-12-08 |
| `feat/phase-11a-static` | `main` | Phase 11a approved 2026-12-08; PR #13; merged into `main` 2026-12-08 and deployed |
| `feat/phase-11b-launch` | `main` | Phase 11b approved 2026-12-10; PR #14; merged into `main` 2026-12-10 and deployed |
| `feat/phase-12-ai-proposal` | `main` | Phase 12 approved 2026-12-10; PR #15; merged into `main` 2026-12-10 and deployed |
| `feat/phase-13-list-view` | `main` | Phase 13 approved 2026-12-10; PR #16; merged into `main` 2026-12-10 and deployed |
| `feat/phase-14-rebrand` | `main` | Phase 14 (TimeByGlobe rebrand) approved 2026-12-12; merged into `main` and deployed |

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
