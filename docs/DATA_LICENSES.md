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
- **Use:** Adobe's WOFF2 files are served **unmodified** under their own names. The map glyph
  PBFs are a converted (so modified) format. To respect the Reserved Font Name, they are published
  under neutral names (`hg-sans-regular`, `hg-sans-semibold`, `hg-serif-semibold`,
  `hg-serif-italic`), never as "Source …".
- If the web fonts are ever subset (Phase 10 performance), the subsets must also be renamed.

## Wikidata
- **Licence:** CC0 1.0 for all structured data. https://www.wikidata.org/wiki/Wikidata:Licensing
- **Use (Phase 2):** facts only, for the labelled design fixture. Each event links to its QID page.
