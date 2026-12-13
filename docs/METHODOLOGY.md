# Data methodology

How events get into TimeByGlobe, and what the data does and does not claim.

## 1. Selecting events
- Events come from a **curated list**, never from broad queries. The list is
  `data/manifests/candidates.toml`: names, an editorial primary category and an optional content
  notice.
- `data-pipeline/manifest/resolve.py` turns each name into a Wikidata QID using Wikidata's own
  label search.
  - An exact *label* match wins; an alias match is accepted only when no exact label matches.
  - A wrong match is fixed by choosing another item **from that same search's results**. The tool
    refuses any QID that wasn't in the results, so no ID is typed from memory. The reason is kept in
    `why`.
  - Candidates are skipped, with the reason recorded, when Wikidata has no usable item or no date.
    For example, "Mount Mazama" is the mountain, not the eruption.
- The resolved list, `data/manifests/events.toml`, is what the owner reviews.
- **Balance targets** (SPEC §9): every inhabited continent, all periods and all categories, and at
  most about 30% from Europe. `data/seed/report.md` measures this on every run.

## 2. Facts and licences
- Facts (title, aliases, description, dates, coordinates, countries, participants, related events)
  come **only from Wikidata, under CC0**. Each record links its Wikidata page and retrieval time.
- The English Wikipedia article is linked as a **reference only** (CC BY-SA 4.0). No text is copied.
- **The pipeline generates no prose.** Written text lives in `data/reviews/events.toml` (section
  10). An event without an entry there shows only its recorded facts.
- Every pipeline record has status `imported`. Only the owner may set `verified`, and the schema
  rejects `verified` from the pipeline.

## 3. Dates
- Years are stored **astronomically** (1 BCE = 0, 2 BCE = −1). Wikidata's JSON API uses historical
  numbering (no year 0), so −0490 becomes −489. This was verified against the SPARQL output
  (ARCHITECTURE ADR-012).
- The **calendar model** (Julian or Gregorian) is kept as entered. Dates are **not converted**, so
  the October Revolution stays 25 October 1917 (Julian).
- **Precision** is kept, from day down to 100,000 years. Anything coarser than a millennium is
  marked approximate, as is any date with Wikidata's "circa" qualifier. Earliest and latest bounds
  are kept where Wikidata gives them.
- **Which property gives the start date**, in order: start time, point in time, official opening,
  launch, first performance, publication, service entry, and inception (last). The end date is the
  end time. The property used is recorded.
- **Conflicting values:** when Wikidata holds several different dates, the event is marked
  `date_uncertain` and every variant is kept. The preferred-rank value, or otherwise the earliest,
  is shown first. This is not the same as the `disputed` status, which is reserved for genuine
  scholarly disputes flagged in review.

## 4. Places
- An event is placed on the map **only by its own coordinates** (P625). There are no fallbacks and
  no centroids: broad events without coordinates stay unmapped (SPEC §6).
- **Modern countries** come from Wikidata P17, matched to Natural Earth through Natural Earth's own
  Wikidata ids, plus the country the event's point falls in. States that no longer exist (e.g. the
  Byzantine Empire) are kept separately as *historical context*, never shown as modern countries.
- **Continent**, used for coverage and filtering, is taken in this order: the event's point (Natural
  Earth polygons), its modern country, Wikidata's continent (P30), and finally its location item's
  country. That last step classifies the continent only; it never creates a map point.

## 5. Categories
- The **primary category is editorial**: chosen per event in the manifest.
- `data/reference/category_classes.json` maps Wikidata "instance of" classes to categories. It is
  used to **suggest** categories and to list differences for review, not to override the choice.

## 6. Periods
- Periods (Prehistory, Ancient, Medieval, Early modern, Modern, Contemporary) are conventional,
  approximate and region-dependent.
- They are defined once in `data/reference/periods.json` as half-open year ranges, and shared by
  the pipeline and the app.

## 7. Known limits
- Wikidata is incomplete and sometimes wrong (one English label was truncated; some events lack
  dates or coordinates). The pipeline reports these and does not "fix" facts itself.
- Gaps in this seed: three events from the Americas before 1500, two from Oceania before 1800,
  and four dated prehistoric events. The report shows the full table.
- Three 8a matches were wrong (a town, a city and an unrelated battle sharing an event's name). The
  resolver now refuses hits described as places, and the three were re-matched (Phase 8b).

## 8. Collections
- Collections (`data/collections/collections.toml`) group events already in the dataset, in date
  order. They add no facts: dates, places and images come from each event's own record.
- The selection is drafted, then reviewed: every collection starts `pending_review` and only the
  owner sets `verified`. Introductions are written by the owner; until then a placeholder shows.


## 9. Historical borders and ancient places
- **Borders** come from Cliopatria (Seshat). Its authors call these maps "one version" of past
  territory, so every view of them says *approximate*. The map shows one year: the selected
  event's start year, else the playback year, else the start of the time range.
- Cliopatria nests entities (a kingdom and the duchies it held). Only the top level is drawn;
  members are part of it. Land without a recorded state for that year is left blank, not guessed.
- Today's borders stay visible, dimmed, and today's names are hidden while the layer is on.
- **Ancient places** come from Pleiades: settlements with a precise location and dated records,
  each shown for the span of its dated attestations (modern-name records excluded), and only up to
  AD 640.
- Neither source is edited here; the changes made for the map are listed in `DATA_LICENSES.md`.

## 10. Written text and review
- `data/reviews/events.toml` holds each event's summary, "why it matters" and review status. It is
  the source of truth: `npm run db:seed` applies it on every run, locally and in the deploy.
- **Every sentence names its sources**, with the place to look where there is one (such as a
  chapter). The importer refuses an uncited sentence, an unknown source or an unused one.
- **Drafting:** Claude read the cited sources and wrote the text in its own words. Ancient
  translations and the 1911 Britannica are public domain; Wikipedia (CC BY-SA 4.0) is a reference
  only, cited by exact version, and no text is copied from it. Where sources disagree (casualties,
  dates, damage), the text says so instead of choosing.
- **Review:** drafts are `pending_review` and labelled "Drafted with AI … Not yet checked by the
  editor" on the site. Only the owner sets `verified`. `CHECK` comments in the file point out known
  doubts, such as a Wikidata date that no cited source supports.
- **Date corrections:** when Wikidata's date is wrong, the entry's `[events.date]` block gives the
  editor's date with a note and sources. The site then uses it everywhere and shows, next to it,
  the date Wikidata gives and why it differs. Like the text, a correction is checked by the owner.
- **Limits:** the 1911 Britannica and the older translations are dated, and Wikipedia is a tertiary
  source. The reviewer should prefer a current scholarly source where one is at hand.
