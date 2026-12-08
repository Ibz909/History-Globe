"""Web font subsets: unicode-range text, the core/rest split and the OFL renaming."""

from __future__ import annotations

import pytest
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

from basemap.webfonts import KEEP_NAME_IDS, in_core, rename, unicode_range


def test_unicode_range_merges_runs():
    assert unicode_range({0x41, 0x42, 0x43, 0x61}) == "U+41-43, U+61"
    assert unicode_range({0x3B1}) == "U+3B1"
    assert unicode_range(set()) == ""


def test_core_is_latin_and_site_punctuation():
    for ch in "Aé\u2013\u2014\u2019…→≤":  # dashes, apostrophe
        assert in_core(ord(ch)), ch
    for ch in "āΑЖạ":  # Latin Extended, Greek, Cyrillic, Vietnamese go to the second file
        assert not in_core(ord(ch)), ch


def _font(family: str) -> TTFont:
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder([".notdef"])
    fb.setupCharacterMap({})
    pen = TTGlyphPen(None)
    fb.setupGlyf({".notdef": pen.glyph()})
    fb.setupHorizontalMetrics({".notdef": (500, 0)})
    fb.setupHorizontalHeader()
    ps = family.replace(" ", "")
    fb.setupNameTable(
        {
            "copyright": "© Adobe, with Reserved Font Name \u2018Source\u2019.",
            "familyName": family,
            "styleName": "Regular",
            "uniqueFontIdentifier": f"4.005;ADBO;{ps}-Regular;ADOBE",
            "fullName": family,
            "psName": f"{ps}-Regular",
            "trademark": "Source is a trademark of Adobe.",
            "licenseDescription": "SIL Open Font License 1.1",
        }
    )
    return fb.font


def _names(font: TTFont) -> dict[int, str]:
    return {r.nameID: r.toUnicode() for r in font["name"].names}


def test_rename_replaces_the_reserved_name_and_keeps_notices():
    font = _font("Source Serif 4")
    rename(font, "Source Serif 4", "HG Serif")
    names = _names(font)
    assert names[1] == "HG Serif"
    assert names[3] == "4.005;ADBO;HGSerif-Regular;ADOBE"
    assert names[6] == "HGSerif-Regular"
    # Copyright, trademark and licence are Adobe's words and stay as they are.
    assert names[0] == "© Adobe, with Reserved Font Name \u2018Source\u2019."
    assert names[7] == "Source is a trademark of Adobe."
    assert {0, 7, 13} <= KEEP_NAME_IDS


def test_rename_refuses_to_leave_the_reserved_name():
    font = _font("Source Serif 4")
    with pytest.raises(ValueError, match="reserved name"):
        rename(font, "Source Sans 3", "HG Sans")  # wrong family: nothing replaced
