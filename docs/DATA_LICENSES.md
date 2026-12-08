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
