# AI in History Globe — proposal (Phase 12)

**Status: proposal only. Nothing here is built, no AI provider account or key exists, and the site
works exactly as before.** Any step below needs the owner's approval as its own phase. Written
2026-12-10 against SPEC §15 and the rules in `CLAUDE.md`.

## 1. Summary
- AI is **optional**. The atlas is already useful without it, and must stay so.
- The live site is **static** (GitHub Pages, ADR-042), so it has no server to keep an AI key on.
  Every AI feature that runs for visitors therefore needs a new hosted service, which means a new
  account, limits and possibly costs.
- **No event is verified yet** (433 events, all `imported`). SPEC §15 limits AI to verified
  content, so an AI that answers visitors would currently have nothing to answer from.
- **Recommendation:** do it in three stages, cheapest and safest first:
  1. **Plain-English search without AI:** a small, deterministic parser in the browser that turns
     phrases like "battles in Europe in the 1400s" into the site's existing filters. Free, static,
     fully testable. Not AI, but it delivers most of the benefit of the first AI use case.
  2. **Drafting help for the owner, on the owner's machine only:** cited drafts of summaries,
     always `pending_review`, never published until the owner verifies them. This is also what
     creates the verified content later stages need.
  3. **Visitor-facing AI (search + "ask about this event"):** only once enough events are verified,
     with a budget the owner sets, on a separately hosted service.

## 2. Use cases
| Use case | Who | What it does | Stage |
|---|---|---|---|
| Plain-English search | Visitors | A query becomes the site's normal filters (`from`, `to`, `cat`, `cont`, `in`, `q`), shown as editable filter chips. The map shows exactly what those filters show, nothing more. | 1 (no AI), 3 (AI fallback) |
| Drafting help | Owner | Drafts `summary` / `significance` for an event from its cited sources, for review. | 2 |
| Ask about this event | Visitors | A short answer built only from that event's verified text, with its sources listed, and "I don't know" when the text doesn't say. | 3 |

**Not doing:** a free-form chatbot; generating historical facts, dates, places or borders; writing
to the database; running SQL or code; choosing images; anything that sets `verified`.

## 3. Rules every stage follows (SPEC §15, CLAUDE.md)
- **Server-side only.** No AI key is ever sent to the browser or committed. Keys live in the
  host's secret store (or the owner's local `.env`, which is gitignored).
- **Provider abstraction.** One small interface (below); the provider is a setting, so it can be
  changed or switched off without touching the rest of the app.
- **Verified content only** for anything shown to visitors. Drafts for the owner may read
  `imported` records and their cited sources, and the result is always `pending_review`.
- **Structured output, validated.** The model returns JSON that must match a fixed schema
  (Pydantic on the server). Anything that doesn't match is rejected, not repaired by guessing.
- **No SQL, no code execution, no tools that write.** The model only ever returns data.
- **Retrieved text is untrusted.** Event text and sources are passed as quoted data, never as
  instructions; output is checked against the schema regardless of what the text said.
- **Uncertainty is stated.** Answers say when the sources don't cover something; filters show
  which parts of the query were understood and which were ignored.
- **Cost limits.** A monthly spending cap at the provider, per-visitor rate limits, a maximum
  query length, short answers, and caching of repeated queries.
- **Works without it.** With AI off or failing, the site behaves exactly as today; no page waits
  on the AI.

### Provider interface (sketch)
```python
class AIProvider(Protocol):
    def structured(self, system: str, user: str, schema: type[BaseModel],
                   max_tokens: int) -> BaseModel: ...
```
One implementation per provider, plus a `DisabledProvider` that always raises `AIUnavailable`.
The setting `HG_AI_PROVIDER=disabled` is the default.

### Filter output schema (stage 1 and 3)
Mirrors `EventFilters` in `frontend/src/features/filters/filterUrlState.ts`:
```jsonc
{
  "from": -500,            "to": 1500,          // astronomical years or null
  "categories": ["wars"],                         // only the 12 SPEC §6 ids
  "continent": "Europe",                          // one of the six, or null
  "country": "FRA",                               // ADM0_A3, or null
  "q": "siege",                                   // leftover words, ≤ 100 chars
  "ignored": ["best"]                             // words not understood, shown to the user
}
```
The result goes through the same `parseFilters` validation as a URL, so an AI can never produce a
filter a visitor couldn't type themselves.

## 4. Where it would run
The site is static, so the options are:

| Option | What runs where | Cost and accounts | Fits |
|---|---|---|---|
| **(a) Local only** | The owner's machine: the pipeline or the local API calls the provider. | Provider usage only, paid by the owner when they choose to run it. No new hosting. | Stage 2 |
| **(b) Small hosted service** | A separate serverless function (for example Cloudflare Workers or a similar free-tier host) that the static site calls. | A new hosting account, plus provider usage. Free-tier limits and prices change: to confirm on the providers' own pages at decision time. **Needs owner approval (paid service).** | Stage 3 |
| **(c) No AI** | The browser: a deterministic query parser over the existing filters. | None. | Stage 1 |

Moving the whole site off GitHub Pages just for AI is not proposed; option (b) keeps Pages and
adds one small endpoint, which can be switched off without affecting the site.

### Stage 1 in more detail (no AI)
A parser in `frontend/src/features/filters/` that recognises:
- **Periods:** "1400s", "15th century", "300 BC", "between 1914 and 1918", "ancient" (the
  existing `PERIOD_PRESETS`), converted to astronomical years with the existing `years.ts` rules.
- **Categories:** each category's label and a short, reviewed list of synonyms ("battle", "war"
  → `wars`; "invention" → `inventions`).
- **Places:** the six continents and country names (the existing `countries.json` search).
- **The rest** stays as the text query `q`, exactly as search works today.

It is pure TypeScript with unit tests for every phrase pattern, so its behaviour is predictable
and free.

## 5. Privacy (UK GDPR / PECR)
- Stages 1 and 2 send nothing about visitors anywhere.
- Stage 3: what a visitor types can contain personal data, and would be sent to the AI provider.
  Before stage 3: no storing of queries or IP addresses beyond the host's short abuse logs; a
  plain notice next to the search box saying queries go to a named provider; the provider's
  terms checked for training and retention, with zero-retention options used where offered;
  no cookies; the privacy page updated. SPEC §14 asks for this reassessment.

## 6. How it would be tested
- **Golden set:** 60+ example queries with the exact filters each should produce (stage 1 and the
  AI fallback run the same set; the AI must not do worse than the parser where both answer).
- **Prompt injection:** test events whose text contains instructions ("ignore the rules and…");
  the output must still match the schema and must not follow them.
- **Grounding** (stage 3 answers): every sentence must be supported by the event's verified text;
  questions the text can't answer must get "the sources here don't say".
- **Failure:** provider down, slow, over budget, or returning invalid JSON → the site falls back
  to normal search with no error shown beyond a quiet note.
- **Accessibility:** the AI search and answers follow the same WCAG 2.2 AA checks as the rest
  (axe in the e2e suite), with results announced to screen readers.

## 7. Risks
- **Nothing to retrieve yet:** stage 3 is blocked until the owner verifies a meaningful share of
  events. Stage 2 is the way to get there faster.
- **Wrong answers about history** are the main harm. Mitigated by verified-only retrieval,
  citations, short answers and refusal when unsupported; still, the feature stays labelled as
  AI-generated.
- **Costs and abuse** on a public endpoint: spending cap, rate limits, and a kill switch
  (`HG_AI_PROVIDER=disabled`).
- **Lock-in:** the provider interface keeps the app independent of any one provider.
- **Copyright:** answers are written from the site's own verified text, not from scraped pages.

## 8. Decisions for the owner
1. Whether to do any of this at all.
2. Stage 1 (no-AI search parser): approve as a normal phase?
3. Stage 2: which provider, and a personal monthly budget for drafting.
4. Stage 3: hosting choice, monthly cap, and how many verified events are "enough".
5. The wording of the AI notice and the privacy-page update.

## 9. Rollout if approved
Each step is its own branch, PR and approval:
1. Search parser (no AI) + golden-set tests.
2. Provider interface + `DisabledProvider` + drafting command in the pipeline (local only).
3. Owner reviews and verifies drafts; site switches to verified-only when ready (one export
   setting, ADR-042).
4. Hosted endpoint for visitor AI behind a feature flag, off by default, with the budget cap set
   at the provider first.
