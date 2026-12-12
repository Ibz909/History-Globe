# Design system

The direction is modern cartography with editorial typography and a museum feel. The map is the
centre of the product. Structure comes from whitespace, alignment, hairline rules and hierarchy. It
does not use card stacks, gradients, glassmorphism, emoji or decorative icons.

- **Source of truth:** `frontend/src/styles/tokens.css` (Tailwind v4 `@theme static`, so the map can
  read the values at runtime).
- **Live reference:** `/design-system` in the running app.
- **Contrast:** `frontend/tests/contrast.test.ts` reads the token file and checks each pair below.
  A token change that breaks AA fails the tests.

## Colour
| Token | Hex | Use |
|---|---|---|
| `paper` | #f7f3ea | Page background, and the space around the globe |
| `paper-raised` | #fbf9f4 | Panels, sheets, floating controls |
| `paper-sunken` | #eee8db | Wells (image placeholder, timeline track), disputed-area fill |
| `rule` | #d9d0be | Hairlines and borders (decorative, never the only boundary of a control) |
| `ink` | #23211e | Text, primary buttons, selected states |
| `ink-muted` | #5c564c | Secondary text (≥ 5.9:1 on every surface) |
| `ink-faint` | #7d7568 | Non-text marks and large text only (≥ 3.7:1) |
| `bronze` | #875f1c | Accent text: eyebrows and active nav (≥ 4.6:1) |
| `bronze-soft` | #c9a961 | Decorative only, never text |
| `focus` | #1f5f8b | Focus ring and links (≥ 5.6:1) |
| `danger` | #9b2c2c | Errors |
| `ocean` / `land` | #bfd0d6 / #ece5d3 | Map base |
| `land-hover` / `land-selected` | #e2d6b8 / #d6bf8a | Map country states |
| `map-border` / `map-label` | #80776a / #3a362f | Borders (≥ 3.5:1 on land) and map text |
| `ocean-label` / `coast` | #3b5561 / #8aa4ae | Sea names (≥ 4.9:1 on ocean) and coastline |
| `pol-1` … `pol-7` | #ead9c3 #dbe2c6 #ecd5d0 #e2dbea #efe1b9 #d5e3d8 #e6d4c4 | Political style (MAPCOLOR7); map labels ≥ 8.3:1 on each |

### Categories
There are 12 categories (SPEC §6), each a **colour + Lucide icon + label**. Colour is never used
alone: map markers draw the icon inside the disc, and the timeline dots have accessible names and
tooltips.

| Category | Hex | Icon |
|---|---|---|
| Wars & conflicts | #9e2f2f | Swords |
| Politics & government | #2f4f7f | Landmark |
| Empires & civilisations | #7a3e7a | Crown |
| Science & discoveries | #1f6f6a | FlaskConical |
| Inventions & technology | #5e6a1f | Cog |
| Exploration & migration | #1d6e95 | Compass |
| Art & culture | #a33e6b | Palette |
| Religion & philosophy | #6b4e9b | BookOpen |
| Natural disasters | #a2531a | Waves |
| Economy & trade | #86650f | Coins |
| Social movements | #3e7d3a | Megaphone |
| Space exploration | #3b3f78 | Rocket |

Every category colour reaches **≥ 4.5:1 on paper** (usable as text), **≥ 3:1 on land and ocean**
(visible as a map marker), and **≥ 5:1 behind a white icon**. Twelve hues can't all be told apart
under every colour-vision deficiency, which is why the icon and label carry the meaning.

## Type
- **Source Serif 4** (variable, roman + italic) for display, titles, panel headings and the
  Wikidata description. On the map: country labels in Semibold caps, and sea and ocean names in
  Italic (oceans letter-spaced).
- **Source Sans 3** (variable) for UI, body, captions and data. On the map: city labels (Regular,
  with capitals in Semibold).
- Both are SIL OFL 1.1 and self-hosted as WOFF2. The map glyph PBFs are built from the same
  families.
- **Space Grotesk SemiBold** (600) for the TimeByGlobe wordmark only (`font-brand`), self-hosted
  as a subset holding just its letters; it falls back to HG Sans. Tracking −0.01em.

### Brand
- **Wordmark:** "TimeBy" in `ink`, "Globe" in `bronze`, beside the TimeByGlobe icon
  (`brand-icon.webp`, 28 px in the top nav, 24 px in the explorer's phone bar, 8 px gap, centred).
  It is the home link; the icon has empty alt text, so screen readers hear "TimeByGlobe" once.
- **Icon:** the owner's artwork (`docs/brand/`), used as supplied: favicons and the header only.
  Its navy and gold are not site colours; the site palette is unchanged.
- **Tagline:** "Explore the world through time." It is the home page heading and opens About.

| Token | Size / line | Use |
|---|---|---|
| `4xl` | 52 / 54 | Home display |
| `3xl` | 38 / 42 | Page title |
| `2xl` | 28 / 34 | Panel title |
| `xl` | 22 / 28 | Section heading |
| `lg` | 18 / 26 | Lead text |
| `base` | 16 / 24 | Body |
| `sm` | 14 / 20 | UI, secondary |
| `xs` | 12 / 16 | Captions, credits, eyebrows (caps, tracking 0.08em) |

## Space, shape, elevation, motion
- **Spacing:** Tailwind's 4 px base (`--spacing: 0.25rem`).
- **Radius:** 2 / 4 / 6 px. Square-ish and editorial; no pills except the category discs.
- **Elevation:** `shadow-float` for floating map controls and `shadow-panel` for sheets. Docked
  panels use a rule, not a shadow.
- **Motion:** `--motion-fast` 120 ms, `--motion-base` 200 ms, `--motion-slow` 320 ms, with a
  standard ease. All are set to 0 under `prefers-reduced-motion`.
- **Breakpoints:** sm 40rem, md 48rem, lg 64rem, xl 80rem. **Desktop layout starts at `lg`.**

## Components (`src/components/ui`)
- **Controls:** `Button` (primary / secondary / quiet, md 36 px / lg 44 px), `IconButton` (44 px
  touch, 40 px desktop, always labelled), `SegmentedControl` (radiogroup with arrow-key roving
  focus), `SearchField`, `ToggleChip` (aria-pressed), `FilterChip` (with remove).
- **Content:** `CategoryBadge`, `Eyebrow`, `PlaceholderText`, `EmptyState`, `DataNotice` ("Unverified data" while unreviewed records are served).
- **Focus:** a 2 px `focus` outline with a 2 px offset on every interactive element.

## Layouts
- **Home:** an editorial hero with a non-interactive globe preview, featured events as a ruled list
  (not cards), and "How it works".
- **Explorer, desktop (≥ lg):**
  - Top nav.
  - Collapsible left panel (search, period presets, categories, active chips, count, reset).
  - The map fills the centre, with the projection toggle at top centre and the zoom/compass
    controls at top right.
  - Right panel for **one** country **or** event.
  - Bottom timeline (controls, period bands, event strip, axis).
- **Explorer, mobile (< lg):**
  - Full-screen map with a compact top bar and the projection toggle at top left.
  - A bottom sheet that peeks with the selection or the event count, plus a compact timeline.
  - The expanded sheet shows the details, or the chronological event list (the non-map
    alternative from SPEC §14).
  - Touch targets are at least 44 px.
- **Events list (`/events`, Phase 13):** the page column with a sticky filter panel on the left
  (≥ lg; on phones it opens from "Show filters") and the events as ruled lists under period (serif
  h2 with a count) and century (uppercase sans h3) headings, with a jump list of periods.
- **Top nav on phones (< md):** wordmark and the short data notice on one row, the links on a
  second row.

## Map controls and settings
- Floating column at top right: zoom in, zoom out, reset north/tilt, reset view, map settings.
- Map settings is a non-modal disclosure panel. Escape closes it and returns focus to its button;
  clicking outside also closes it. It holds style (Natural / Political), layer toggles, a disabled
  "Historical borders (available later)", and reset. Preferences are saved in this browser.
- Country search is a WAI-ARIA combobox: arrow keys move, Enter selects, Escape closes or clears.
  Results show which alternative name matched ("Also: Deutschland"), and there is a clear no-match
  message. On mobile it opens from the search button in the top bar.
- Keyboard hint ("Arrow keys pan · + and − zoom …") appears while the map canvas has keyboard focus.

## Filters, search and clusters (Phase 6)
- **Filter panel:**
  - Text filter (debounced), period presets (toggle chips, `aria-pressed`) and a custom range
    (year + BCE/CE select).
  - Category checkboxes with dataset counts, a continent select, and removable active-filter chips.
  - The count is announced through `role="status"`, with "Reset all".
  - On mobile the same panel sits in the bottom sheet behind a List | Filters switch.
- **No matches:** a quiet notice over the map, "No events match these filters", with a reset button.
- **Global search:** the top nav (desktop) or the top-bar button (mobile), with grouped results.
  Country rows show "Also: …" when an alternative name matched; event rows show the category icon
  and date.
- **Clusters:** ink circle, paper outline and count (`hg-sans-semibold`), sized in 3 steps by count.
  Hovering says "N events · Click to zoom in".
- **Event panel:** "Show on map", "Involved: …" (participants), "At the time: …", the other recorded
  dates when sources differ, and related events with their relation (Part of, Includes, Came
  after, Followed by).

## Timeline and playback (Phase 7)
- **Layout, top to bottom:**
  1. Controls row: restart, step back, play/pause (floating style), step forward; the serif readout
     of the current step plus its event count; the mode toggle; the speed select; "Show whole
     range"; on the right, the visible span and zoom buttons.
  2. Period bands (uppercase, ink-muted).
  3. The track: a bar lane on top, a dot lane below, the chosen range shaded in bronze-soft at 35%,
     ink handles, and the playhead as an ink-bordered band. Events outside the current step are
     dimmed to 25%.
  4. The axis.
- On mobile, the compact track has step/play/step and the readout; mode and speed sit in the sheet.

## Content rules shown in the UI
- Prose that hasn't been written is shown as a labelled **Placeholder**, never as invented text.
- Dates come from Wikidata at their own precision. The Julian calendar is noted for day-precise
  dates. Dates that differ between sources are flagged ("sources differ").
- Events without coordinates say "No single mapped point" rather than getting an approximate pin.
- Unavailable features are disabled and say why ("not active yet").
