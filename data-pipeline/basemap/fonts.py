"""Download the OFL fonts used by the site and the map (Adobe Source Serif 4 + Source Sans 3).

Pinned to tagged GitHub releases. The zips are cached in data/raw/fonts/zips; the files listed
below are extracted to data/raw/fonts. `frontend/scripts/build-fonts.mjs` then builds the map glyph
PBFs (static TTFs) and copies the variable WOFF2 web fonts into frontend/public/fonts.
"""

from __future__ import annotations

import hashlib
import zipfile
from dataclasses import dataclass
from pathlib import Path

import httpx


@dataclass(frozen=True)
class FontRelease:
    family: str
    repo: str
    tag: str
    asset: str
    members: tuple[str, ...]  # paths inside the zip to extract (flattened)

    @property
    def url(self) -> str:
        return (
            f"https://github.com/adobe-fonts/{self.repo}/releases/download/{self.tag}/{self.asset}"
        )

    @property
    def licence_url(self) -> str:
        return f"https://raw.githubusercontent.com/adobe-fonts/{self.repo}/{self.tag}/LICENSE.md"


RELEASES: tuple[FontRelease, ...] = (
    FontRelease(
        "Source Serif 4",
        "source-serif",
        "4.005R",
        "source-serif-4.005_Desktop.zip",
        (
            "source-serif-4.005_Desktop/TTF/SourceSerif4-Semibold.ttf",
            "source-serif-4.005_Desktop/TTF/SourceSerif4-It.ttf",
        ),
    ),
    FontRelease(
        "Source Serif 4",
        "source-serif",
        "4.005R",
        "source-serif-4.005_WOFF2.zip",
        (
            "source-serif-4.005_WOFF2/VAR/SourceSerif4Variable-Roman.ttf.woff2",
            "source-serif-4.005_WOFF2/VAR/SourceSerif4Variable-Italic.ttf.woff2",
        ),
    ),
    FontRelease(
        "Source Sans 3",
        "source-sans",
        "3.052R",
        "TTF-source-sans-3.052R.zip",
        ("TTF/SourceSans3-Regular.ttf", "TTF/SourceSans3-Semibold.ttf"),
    ),
    FontRelease(
        "Source Sans 3",
        "source-sans",
        "3.052R",
        "WOFF2-source-sans-3.052R.zip",
        ("WOFF2/VF/SourceSans3VF-Upright.ttf.woff2", "WOFF2/VF/SourceSans3VF-Italic.ttf.woff2"),
    ),
)


def _fetch(url: str, target: Path, client: httpx.Client) -> Path:
    if not target.exists():
        response = client.get(url, follow_redirects=True, timeout=300)
        response.raise_for_status()
        tmp = target.with_suffix(target.suffix + ".part")
        tmp.write_bytes(response.content)
        tmp.rename(target)
    return target


def download_fonts(target_dir: Path, client: httpx.Client) -> list[dict[str, str]]:
    """Fetch, extract and return provenance records (written to data/reference/fonts.json)."""
    zips_dir = target_dir / "zips"
    zips_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict[str, str]] = []
    licences_done: set[str] = set()
    for release in RELEASES:
        zip_path = _fetch(release.url, zips_dir / release.asset, client)
        with zipfile.ZipFile(zip_path) as zf:
            for member in release.members:
                (target_dir / Path(member).name).write_bytes(zf.read(member))
        if release.repo not in licences_done:
            _fetch(release.licence_url, target_dir / f"LICENSE-{release.repo}.md", client)
            licences_done.add(release.repo)
        records.append(
            {
                "family": release.family,
                "url": release.url,
                "sha256": hashlib.sha256(zip_path.read_bytes()).hexdigest(),
                "files": ", ".join(Path(m).name for m in release.members),
                "licence": "SIL Open Font License 1.1",
                "licence_url": release.licence_url,
            }
        )
    return records
