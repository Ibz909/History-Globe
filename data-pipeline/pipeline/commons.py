"""Wikimedia Commons image metadata and the licence policy (SPEC §8, CLAUDE.md).

For each event's Wikidata image (P18) we read the file's own licence metadata from the Commons API
and keep the image only if its licence is one we can honour:
  * public domain (incl. PD marks), CC0;
  * CC BY (any version/port), CC BY-SA (any version/port; shown with a share-alike notice);
  * CC licences require a named creator and a licence URL (attribution must be possible).
Everything else (NC, ND, GFDL-only, fair use, unknown, missing metadata) is rejected with a reason.
Images are not copied: the app links Wikimedia's own thumbnail (owner decision, Phase 8).
"""

from __future__ import annotations

import html
import re
from dataclasses import asdict, dataclass
from typing import Any

PD_CODES = {"pd", "cc0", "cc-zero", "cc-pd", "public domain"}
CC_BY = re.compile(r"^cc-by-(\d\.\d)(-[a-z]{2,3})?$")
CC_BY_SA = re.compile(r"^cc-by-sa-(\d\.\d)(-[a-z]{2,3})?$")
MAX_TEXT = 300
# Wikimedia serves files from these hosts (thumb.wikimedia.org is newer); nothing else is accepted.
WIKIMEDIA_HOSTS = ("https://upload.wikimedia.org/", "https://thumb.wikimedia.org/")


def clean_url(url: str) -> str:
    """Drop query parameters (Wikimedia appends utm_* tracking to API-returned URLs)."""
    return url.split("?", 1)[0]


def html_to_text(value: str | None) -> str:
    """Commons metadata is HTML: strip tags and entities to plain text (never rendered as HTML)."""
    if not value:
        return ""
    text = re.sub(r"<[^>]+>", " ", value)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:MAX_TEXT].rstrip() + ("…" if len(text) > MAX_TEXT else "")


def _meta(ext: dict[str, Any], key: str) -> str:
    value = ext.get(key, {}).get("value")
    return str(value) if value is not None else ""


@dataclass(frozen=True)
class ImageRecord:
    file: str  # "File:Example.jpg"
    page_url: str  # Commons file page (source)
    thumb_url: str  # Wikimedia thumbnail (hotlinked)
    width: int
    height: int
    creator: str
    credit: str
    licence: str  # short name, e.g. "CC BY-SA 4.0"
    licence_code: str  # e.g. "cc-by-sa-4.0", "pd"
    licence_url: str | None
    public_domain: bool
    share_alike: bool
    attribution_required: bool
    restrictions: str
    description: str
    retrieved: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def classify(info: dict[str, Any], file: str, retrieved: str) -> ImageRecord | str:
    """An ImageRecord if the licence is acceptable, otherwise the rejection reason."""
    ext = info.get("extmetadata") or {}
    code = _meta(ext, "License").strip().lower()
    short = html_to_text(_meta(ext, "LicenseShortName"))
    url = _meta(ext, "LicenseUrl").strip() or None
    creator = html_to_text(_meta(ext, "Artist"))
    if not code and not short:
        return "no licence metadata"
    public_domain = code in PD_CODES or code.startswith("pd-") or short.lower() in PD_CODES
    by = bool(CC_BY.match(code))
    by_sa = bool(CC_BY_SA.match(code))
    if not (public_domain or by or by_sa):
        return f"licence not accepted ({short or code})"
    if (by or by_sa) and not url:
        return "CC licence without a licence URL"
    if (by or by_sa) and not creator:
        return "CC licence without a named creator to attribute"
    thumb = clean_url(str(info.get("thumburl") or info.get("url") or ""))
    if not thumb.startswith(WIKIMEDIA_HOSTS):
        return "no Wikimedia thumbnail URL"
    return ImageRecord(
        file=file,
        page_url=clean_url(str(info.get("descriptionurl") or "")),
        thumb_url=thumb,
        width=int(info.get("thumbwidth") or info.get("width") or 0),
        height=int(info.get("thumbheight") or info.get("height") or 0),
        creator=creator or ("Unknown author" if public_domain else ""),
        credit=html_to_text(_meta(ext, "Credit")),
        licence=short or ("Public domain" if public_domain else code),
        licence_code=code or "pd",
        licence_url=url,
        public_domain=public_domain,
        share_alike=by_sa,
        attribution_required=_meta(ext, "AttributionRequired").lower() == "true" or by or by_sa,
        restrictions=html_to_text(_meta(ext, "Restrictions")),
        description=html_to_text(_meta(ext, "ImageDescription") or _meta(ext, "ObjectName")),
        retrieved=retrieved,
    )
