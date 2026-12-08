"""Download the OFL fonts used for map labels (glyph PBFs are built by frontend `npm run glyphs`).

Pinned to a commit of the official Noto Project site repo for reproducibility.
"""

from __future__ import annotations

from pathlib import Path

import httpx

NOTO_COMMIT = "d14cc173a70dc57962ed2d4ad278fc9df83bf9f3"
NOTO_BASE = (
    f"https://raw.githubusercontent.com/notofonts/notofonts.github.io/{NOTO_COMMIT}"
    "/fonts/NotoSans/hinted/ttf"
)
OFL_URL = "https://raw.githubusercontent.com/notofonts/latin-greek-cyrillic/main/OFL.txt"

# file name -> MapLibre fontstack name (directory under frontend/public/fonts)
FONTS: dict[str, str] = {
    "NotoSans-Regular.ttf": "Noto Sans Regular",
    "NotoSans-Bold.ttf": "Noto Sans Bold",
}


def download_fonts(target_dir: Path, client: httpx.Client) -> list[Path]:
    target_dir.mkdir(parents=True, exist_ok=True)
    urls = {name: f"{NOTO_BASE}/{name}" for name in FONTS} | {"OFL.txt": OFL_URL}
    paths: list[Path] = []
    for name, url in urls.items():
        path = target_dir / name
        if not path.exists():
            response = client.get(url, follow_redirects=True, timeout=60)
            response.raise_for_status()
            path.write_bytes(response.content)
        paths.append(path)
    return paths
