# Data licences

## Natural Earth
- **Licence:** public domain. https://www.naturalearthdata.com/about/terms-of-use/ says "No permission
  is needed to use Natural Earth" (checked 2026-11-28).
- **Attribution:** not required, but given anyway on the map itself ("Natural Earth (public domain).
  Modern borders.") and in `THIRD_PARTY_NOTICES.md`.
- **Modifications:** attributes are reduced to the fields the map needs; geometry is simplified per
  zoom by tippecanoe; tiles are capped at z6.
- **Worldview:** default ("de facto"). See ARCHITECTURE ADR-004.

## Source Serif 4 and Source Sans 3 (fonts → web fonts and glyph PBFs)
- **Licence:** SIL Open Font License 1.1. © 2014–2023 Adobe, with Reserved Font Names
  "Source" (per each repository's LICENSE.md, downloaded to `data/raw/fonts/`).
- **Use:** both are modified, so neither is published under the Reserved Font Name:
  - **Web fonts** (since Phase 10b): Adobe's variable WOFF2 files, trimmed to weights 400–700 and
    split into a core-Latin file and a file with the remaining characters
    (`data-pipeline/basemap/webfonts.py`). They are renamed **HG Serif** and **HG Sans** in every
    font name record except Adobe's copyright, trademark, designer and licence records, which are
    kept word for word. Each repository's LICENSE.md is served next to them
    (`/fonts/web/LICENSE-source-*.md`) and linked from the Licensing page.
  - **Map glyph PBFs:** a converted format, published under neutral names (`hg-sans-regular`,
    `hg-sans-semibold`, `hg-serif-semibold`, `hg-serif-italic`).
- Credits on the site say the fonts are based on Source Serif 4 and Source Sans 3 by Adobe; that
  acknowledges the original and is not used as the fonts' name.

## Space Grotesk (font → wordmark)
- **Licence:** SIL Open Font License 1.1, © 2020 The Space Grotesk Project Authors
  (https://github.com/floriankarsten/space-grotesk). Its OFL.txt names no Reserved Font Name
  (checked 2026-12-12 in release 2.0.0), so the modified copy keeps the name Space Grotesk.
- **Use (Phase 14):** the variable WOFF2 from release 2.0.0, instanced at weight 600 and cut down to
  the letters of "TimeByGlobe" (`data-pipeline/basemap/webfonts.py`), about 2 KB. Name, copyright
  and licence records are kept. OFL.txt is served next to it
  (`/fonts/web/LICENSE-space-grotesk.txt`) and linked from the Licensing page.

## TimeByGlobe icon (brand artwork)
- **Owner:** supplied by the project owner, all rights reserved (recorded 2026-12-12). Not covered
  by any open licence; not for reuse.
- **Master:** `docs/brand/TimeByGlobe-historical-favicon.png` (1254×1254, unchanged).
- **Derived files:** resized only, by `data-pipeline/brand/icons.py` (favicons, Apple touch icon,
  manifest icons, header icon in `frontend/public/`). The Apple touch icon's transparent corners
  are filled with the artwork's own navy, because iOS would fill them with black.

## Wikidata
- **Licence:** CC0 1.0 for all structured data. https://www.wikidata.org/wiki/Wikidata:Licensing
- **Use (Phase 2):** facts only, for the labelled design fixture. Each event links to its QID page.

## Wikimedia Commons images (Phase 8a)
- **Which files:** only the image Wikidata links to each event (P18). The licence is read from that
  file's own Commons metadata (`extmetadata`), never assumed.
- **Accepted:** public domain (including PD marks), CC0, CC BY (any version or port) and CC BY-SA
  (any version or port).
  - CC licences also need a named creator and a licence URL; otherwise the file is rejected,
    because attribution would be impossible.
  - **Rejected:** NC, ND, GFDL-only, fair use, unknown or missing metadata. Every rejection is
    listed with its reason in `data/seed/report.md`.
- **Recorded per image:** file title, Commons page (source), thumbnail URL and size, creator,
  credit line, licence name, code and URL, public-domain flag, share-alike flag,
  attribution-required flag, restrictions (e.g. trademark or personality rights), a plain-text
  description, and the retrieval time. There are no modifications: Wikimedia's own thumbnail is
  displayed.
- **Shown with every image:** creator · licence (linked) · "Wikimedia Commons" (linked to the file
  page). For CC BY-SA, a note that reuse must credit the creator and keep the same licence. Any
  restrictions are shown too.
- **Hotlinking:** images load from `upload.wikimedia.org` and `thumb.wikimedia.org` (owner
  decision), so a visitor's browser contacts Wikimedia when an image is shown, sending only this
  site's origin as referrer. The Privacy page (`/privacy`) says so (Phase 8b).
- **Where credits appear:** next to every image (event panel and page, collection pages and
  covers), and all together on `/sources`.
- Metadata text from Commons (creator, description) is HTML. It is converted to plain text and
  never rendered as HTML.

## Cliopatria (historical borders, Phase 9)
- **Source:** Seshat Global History Databank, Cliopatria v0.2.2,
  https://github.com/Seshat-Global-History-Databank/cliopatria (description: Scientific Data 2025,
  https://doi.org/10.1038/s41597-025-04516-9). File, URL and SHA-256 in
  `data/reference/historical-geography.json`.
- **Licence:** CC BY 4.0 (the dataset's own `LICENSE.md`, downloaded to `data/raw/cliopatria/`).
- **Attribution:** on the map whenever the layer is on (MapLibre attribution: "Historical borders:
  Cliopatria (Seshat, CC BY 4.0)"), in every polity card, on `/sources` and in
  `THIRD_PARTY_NOTICES.md`.
- **Changes made (CC BY asks for them to be indicated):** only top-level rows are kept (rows with a
  `MemberOf` are drawn as part of their grouping); parentheses are removed from grouping names;
  years are converted to astronomical years (BCE − 1); attributes are reduced to name, years,
  area, Wikidata id and a colour index; label points are computed; geometry is simplified per zoom
  by tippecanoe (tiles capped at z6). Borders are labelled approximate everywhere they appear.

## Pleiades (ancient place names, Phase 9)
- **Source:** Pleiades gazetteer (ISAW, New York University), `pleiades.datasets` release v4.1
  (2025-05-28), https://pleiades.stoa.org/. Files, URLs and SHA-256 in
  `data/reference/historical-geography.json`.
- **Licence:** CC BY 3.0 (Pleiades download page and the dataset README).
- **Attribution:** on the map whenever the layer is on ("Ancient places: Pleiades (CC BY 3.0)"), on
  `/sources` and in `THIRD_PARTY_NOTICES.md`.
- **Changes made:** only settlements with a precise location and at least one dated location or
  name; one point per place (Pleiades' representative point) with its title; the years span its
  dated attestations, leaving out modern ones (starting 1500 or later), converted to astronomical
  years. Shown only for years up to AD 640, the end of Pleiades' Late Antique period.
