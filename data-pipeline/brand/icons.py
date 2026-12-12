# /// script
# requires-python = ">=3.13"
# dependencies = ["pillow>=11"]
# ///
"""Favicons and the header icon, resized from the owner's master artwork (never redrawn).

    uv run --script data-pipeline/brand/icons.py

Reads docs/brand/TimeByGlobe-historical-favicon.png (1254x1254, transparent rounded corners) and
writes the files below into frontend/public. Resizing is Lanczos on premultiplied alpha, so the
transparent corners don't leave dark fringes. The one change to the image is in the Apple touch
icon: iOS fills transparency with black and applies its own rounded mask, so its transparent
corners are filled with the artwork's own navy edge colour.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / "docs" / "brand" / "TimeByGlobe-historical-favicon.png"
OUT = ROOT / "frontend" / "public"

PNG_SIZES = {
    "favicon-16x16.png": 16,
    "favicon-32x32.png": 32,
    "icon-192.png": 192,
    "icon-512.png": 512,
}
ICO_SIZES = (16, 32, 48)
BRAND_ICON = ("brand-icon.webp", 96)  # header icon: 32 CSS px at 3x
APPLE = ("apple-touch-icon.png", 180)


def resized(master: Image.Image, size: int) -> Image.Image:
    return master.convert("RGBa").resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")


def edge_colour(master: Image.Image) -> tuple[int, int, int]:
    """The artwork's background navy, sampled just inside the left edge at mid-height."""
    r, g, b, _ = master.getpixel((40, master.height // 2))
    return r, g, b


def main() -> None:
    master = Image.open(MASTER).convert("RGBA")
    assert master.width == master.height, "the master must be square"
    for name, size in PNG_SIZES.items():
        resized(master, size).save(OUT / name, optimize=True)
    ico = resized(master, max(ICO_SIZES))
    ico.save(OUT / "favicon.ico", sizes=[(s, s) for s in ICO_SIZES])
    name, size = BRAND_ICON
    resized(master, size).save(OUT / name, quality=92, method=6)
    name, size = APPLE
    icon = resized(master, size)
    solid = Image.new("RGBA", icon.size, (*edge_colour(master), 255))
    solid.alpha_composite(icon)
    solid.convert("RGB").save(OUT / name, optimize=True)
    for path in sorted(OUT.glob("*")):
        if path.suffix in {".png", ".ico", ".webp"} and path.name != "social-preview.png":
            print(f"{path.name}: {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
