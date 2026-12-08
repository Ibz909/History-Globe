# Data licences

## Natural Earth
- **Licence:** public domain. https://www.naturalearthdata.com/about/terms-of-use/ says "No permission
  is needed to use Natural Earth" (checked 2026-11-28).
- **Attribution:** not required, but given anyway on the map itself ("Natural Earth (public domain).
  Modern borders.") and in `THIRD_PARTY_NOTICES.md`.
- **Modifications:** attributes are reduced to the fields the map needs; geometry is simplified per
  zoom by tippecanoe; tiles are capped at z6.
- **Worldview:** default ("de facto"). See ARCHITECTURE ADR-004.

## Noto Sans (fonts → glyph PBFs)
- **Licence:** SIL Open Font License 1.1. Copyright 2022 The Noto Project Authors.
- **Use:** converted to MapLibre SDF glyph PBFs and bundled with the site. The OFL permits modifying
  the fonts and bundling them with software, provided they are not sold on their own. Noto's
  copyright notice declares no Reserved Font Name.
- The OFL text is downloaded alongside the fonts into `data/raw/fonts/OFL.txt`.
