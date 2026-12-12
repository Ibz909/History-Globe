"""Web fonts: split each OFL variable WOFF2 into a small core-Latin file and a file with the rest.

Browsers download a face only when the page uses a character in its `unicode-range`, so most pages
fetch just the core files; Greek, Cyrillic or Vietnamese names still render in the site's fonts.

Subsetting modifies the fonts, and the SIL OFL reserves the name "Source" for Adobe, so the subsets
are renamed "HG Serif" / "HG Sans" (as the map glyphs already are). Copyright, trademark, licence
and designer records are kept unchanged, and the licence files are copied next to the fonts.

The TimeByGlobe wordmark uses Space Grotesk SemiBold: a static 600 instance cut down to the
letters of the name (its OFL reserves no font name, so it keeps it).

Run by `npm run map:fonts` (frontend/scripts/build-fonts.mjs):
    uv run python -m basemap.webfonts <font dir> <out dir> <css file>
"""

from __future__ import annotations

import io
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# Basic Latin, Latin-1 and the punctuation, quotes, dashes and symbols the site uses (the set
# Google Fonts calls "latin", plus arrows and ≤ ≥).
CORE: tuple[tuple[int, int], ...] = (
    (0x0000, 0x00FF),
    (0x0131, 0x0131),
    (0x0152, 0x0153),
    (0x02BB, 0x02BC),
    (0x02C6, 0x02C6),
    (0x02DA, 0x02DA),
    (0x02DC, 0x02DC),
    (0x0304, 0x0304),
    (0x0308, 0x0308),
    (0x0329, 0x0329),
    (0x2000, 0x206F),
    (0x20AC, 0x20AC),
    (0x2122, 0x2122),
    (0x2190, 0x2193),
    (0x2212, 0x2212),
    (0x2215, 0x2215),
    (0x2264, 0x2265),
    (0xFEFF, 0xFEFF),
    (0xFFFD, 0xFFFD),
)

# The weights the site uses: 400 (text), 500/600 (labels, headings) and 700 (bold). Dropping the
# rest of the weight axis makes the files smaller without changing how anything looks.
WEIGHTS = (400, 700)

# Name records left exactly as Adobe wrote them: copyright, trademark, manufacturer, designer,
# description, vendor/designer URLs, licence text and licence URL.
KEEP_NAME_IDS = frozenset({0, 7, 8, 9, 10, 11, 12, 13, 14})


@dataclass(frozen=True)
class WebFont:
    source: str  # file in the font dir (Adobe's variable WOFF2)
    slug: str  # output file stem
    family: str  # Adobe's family name (reserved)
    new_family: str  # name the subsets carry
    style: str  # CSS font-style


FONTS: tuple[WebFont, ...] = (
    WebFont(
        "SourceSerif4Variable-Roman.ttf.woff2", "hg-serif", "Source Serif 4", "HG Serif", "normal"
    ),
    WebFont(
        "SourceSerif4Variable-Italic.ttf.woff2",
        "hg-serif-italic",
        "Source Serif 4",
        "HG Serif",
        "italic",
    ),
    WebFont("SourceSans3VF-Upright.ttf.woff2", "hg-sans", "Source Sans 3", "HG Sans", "normal"),
    WebFont(
        "SourceSans3VF-Italic.ttf.woff2", "hg-sans-italic", "Source Sans 3", "HG Sans", "italic"
    ),
)
LICENCES = ("LICENSE-source-serif.md", "LICENSE-source-sans.md", "LICENSE-space-grotesk.txt")

# The wordmark: only these letters, at one weight.
WORDMARK_SOURCE = "SpaceGrotesk[wght].woff2"
WORDMARK_TEXT = "TimeByGlobe"
WORDMARK_WEIGHT = 600
WORDMARK_FILE = "brand-wordmark.woff2"


def in_core(cp: int) -> bool:
    return any(lo <= cp <= hi for lo, hi in CORE)


def unicode_range(codepoints: set[int]) -> str:
    """CSS `unicode-range` for code points, merging runs: {65, 66, 67, 97} → U+41-43, U+61."""
    parts: list[str] = []
    run: list[int] = []
    for cp in sorted(codepoints):
        if run and cp == run[-1] + 1:
            run.append(cp)
            continue
        if run:
            parts.append(_span(run[0], run[-1]))
        run = [cp]
    if run:
        parts.append(_span(run[0], run[-1]))
    return ", ".join(parts)


def _span(lo: int, hi: int) -> str:
    return f"U+{lo:X}" if lo == hi else f"U+{lo:X}-{hi:X}"


def rename(font: TTFont, family: str, new_family: str) -> None:
    """Replaces the reserved family name in every name record except the protected ones."""
    old_ps, new_ps = family.replace(" ", ""), new_family.replace(" ", "")
    for record in font["name"].names:
        if record.nameID in KEEP_NAME_IDS:
            continue
        text = record.toUnicode()
        renamed = text.replace(family, new_family).replace(old_ps, new_ps)
        if renamed != text:
            record.string = renamed
    leftover = [
        r.nameID
        for r in font["name"].names
        if r.nameID not in KEEP_NAME_IDS and "Source" in r.toUnicode()
    ]
    if leftover:
        raise ValueError(f"reserved name still present in name IDs {sorted(set(leftover))}")


def _subset(path: Path, codepoints: set[int], webfont: WebFont, out: Path) -> None:
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    options.notdef_outline = True
    # Narrow the weight axis first, on a fully loaded font (the instancer can't use lazy tables).
    full = TTFont(str(path), lazy=False)
    instancer.instantiateVariableFont(full, {"wght": WEIGHTS}, inplace=True)
    narrowed = io.BytesIO()
    full.flavor = None
    full.save(narrowed)
    narrowed.seek(0)
    font = subset.load_font(narrowed, options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=sorted(codepoints))
    subsetter.subset(font)
    rename(font, webfont.family, webfont.new_family)
    subset.save_font(font, str(out), options)


def build_wordmark(source: Path, out: Path) -> str:
    """Writes the wordmark font and returns its @font-face rule."""
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["kern"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    options.notdef_outline = True
    full = TTFont(str(source), lazy=False)
    instancer.instantiateVariableFont(full, {"wght": WORDMARK_WEIGHT}, inplace=True)
    static = io.BytesIO()
    full.flavor = None
    full.save(static)
    static.seek(0)
    font = subset.load_font(static, options)
    codepoints = {ord(c) for c in WORDMARK_TEXT}
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=sorted(codepoints))
    subsetter.subset(font)
    subset.save_font(font, str(out), options)
    return (
        "@font-face {\n"
        "  font-family: 'Space Grotesk';\n"
        f"  src: url('/fonts/web/{out.name}') format('woff2');\n"
        f"  font-weight: {WORDMARK_WEIGHT};\n"
        "  font-style: normal;\n"
        "  font-display: swap;\n"
        f"  unicode-range: {unicode_range(codepoints)};\n"
        "}"
    )


def build(font_dir: Path, out_dir: Path, css_path: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    faces: list[str] = []
    for webfont in FONTS:
        source = font_dir / webfont.source
        cmap = set(TTFont(str(source)).getBestCmap())
        core = {cp for cp in cmap if in_core(cp)}
        rest = cmap - core
        for part, codepoints in (("core", core), ("ext", rest)):
            out = out_dir / f"{webfont.slug}-{part}.woff2"
            _subset(source, codepoints, webfont, out)
            written.append(out)
            faces.append(
                "@font-face {\n"
                f"  font-family: '{webfont.new_family}';\n"
                f"  src: url('/fonts/web/{out.name}') format('woff2');\n"
                f"  font-weight: {WEIGHTS[0]} {WEIGHTS[1]};\n"
                f"  font-style: {webfont.style};\n"
                "  font-display: swap;\n"
                f"  unicode-range: {unicode_range(codepoints)};\n"
                "}"
            )
    wordmark = out_dir / WORDMARK_FILE
    faces.append(build_wordmark(font_dir / WORDMARK_SOURCE, wordmark))
    written.append(wordmark)
    for licence in LICENCES:
        shutil.copyfile(font_dir / licence, out_dir / licence)
    header = (
        "/* Generated by `npm run map:fonts` (data-pipeline/basemap/webfonts.py); do not edit.\n"
        " * HG Serif and HG Sans: renamed subsets of Adobe's Source Serif 4 and Source Sans 3\n"
        " * (SIL OFL 1.1; the licence files are served next to the fonts). Each style is split\n"
        " * in two: core Latin, and the rest, fetched only when a page uses its characters.\n"
        " * Space Grotesk (SIL OFL 1.1): SemiBold, only the letters of the TimeByGlobe wordmark.\n"
        " */\n"
    )
    css_path.write_text(header + "\n".join(faces) + "\n", encoding="utf-8")
    return written


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit("usage: python -m basemap.webfonts <font dir> <out dir> <css file>")
    for path in build(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])):
        print(f"web font: {path.name} ({path.stat().st_size / 1024:.0f} KB)")
