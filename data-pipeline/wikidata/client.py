"""Polite Wikidata client (Action API): identified, rate-limited, retrying, cached on disk.

* User-Agent with contact details (Wikimedia robot policy; owner-approved, ARCHITECTURE ADR-013).
* At most one request per second; `maxlag=5` so we back off when Wikidata is under load.
* Retries with exponential backoff on timeouts, 429, 5xx and maxlag errors (honours Retry-After).
* Entities are cached as data/raw/wikidata/entities/<fields>/<QID>.json with their retrieval
  time, so runs are repeatable and resumable; pass `refresh=True` to re-fetch.
* Redirected QIDs are resolved (wbgetentities follows redirects); the mapping is returned.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import json
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx

USER_AGENT = "HistoryGlobe/0.1 (https://github.com/Ibz909/History-Globe) httpx/0.29"
API_URL = "https://www.wikidata.org/w/api.php"
COMMONS_API_URL = "https://commons.wikimedia.org/w/api.php"
# Commons file metadata we read for licensing and attribution (SPEC §8).
EXTMETADATA = (
    "LicenseShortName|License|LicenseUrl|Artist|Credit|AttributionRequired|Restrictions|"
    "ImageDescription|ObjectName|UsageTerms|Copyrighted"
)
MIN_INTERVAL_S = 1.0
MAX_ATTEMPTS = 5
BATCH = 50  # wbgetentities limit
# API error codes that mean "busy, try later" rather than "your request is wrong".
RETRYABLE_API_ERRORS = {"maxlag", "cirrussearch-too-busy-error", "ratelimited"}


class WikidataError(RuntimeError):
    pass


@dataclass
class FetchResult:
    entities: dict[str, dict[str, Any]]  # keyed by the requested QID
    retrieved: dict[str, str]  # QID -> ISO timestamp of retrieval
    redirects: dict[str, str] = field(default_factory=dict)  # requested -> target
    missing: list[str] = field(default_factory=list)


class WikidataClient:
    def __init__(
        self,
        cache_dir: Path | None = None,
        *,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._http = httpx.Client(
            headers={"User-Agent": USER_AGENT}, timeout=60, transport=transport
        )
        self._cache = cache_dir
        self._sleep = sleep
        self._last = 0.0
        self.requests = 0

    def __enter__(self) -> WikidataClient:
        return self

    def __exit__(self, *exc: object) -> None:
        self._http.close()

    # -- HTTP -------------------------------------------------------------------------------
    def _get(self, params: dict[str, str], url: str = API_URL) -> dict[str, Any]:
        params = {**params, "format": "json", "maxlag": "5"}
        for attempt in range(1, MAX_ATTEMPTS + 1):
            wait = self._last + MIN_INTERVAL_S - time.monotonic()
            if wait > 0:
                self._sleep(wait)
            retry_after: float | None = None
            try:
                response = self._http.get(url, params=params)
                self.requests += 1
                self._last = time.monotonic()
                if response.status_code == 429 or response.status_code >= 500:
                    retry_after = _retry_after(response)
                    raise WikidataError(f"HTTP {response.status_code}")
                response.raise_for_status()
                data: dict[str, Any] = response.json()
                error = data.get("error")
                if error and error.get("code") in RETRYABLE_API_ERRORS:
                    retry_after = _retry_after(response) or 5.0
                    raise WikidataError(f"busy: {error.get('code')}")
                if error:
                    raise WikidataError(f"API error: {error}")  # not retryable
                return data
            except (httpx.TransportError, WikidataError) as exc:
                retryable = isinstance(exc, httpx.TransportError) or str(exc).startswith(
                    ("HTTP", "busy")
                )
                if not retryable or attempt == MAX_ATTEMPTS:
                    raise
                self._sleep(retry_after or min(2**attempt, 60))
        raise AssertionError("unreachable")

    # -- Entities ---------------------------------------------------------------------------
    def _cache_path(self, qid: str, props: str) -> Path | None:
        """One cache per requested field set, so a labels-only copy never stands in for claims."""
        if not self._cache:
            return None
        return self._cache / "entities" / props.replace("|", "-") / f"{qid}.json"

    def entities(
        self,
        qids: list[str],
        props: str = "labels|descriptions|aliases|claims|sitelinks",
        *,
        refresh: bool = False,
    ) -> FetchResult:
        """Fetch entities (English labels/descriptions/aliases), using the disk cache."""
        result = FetchResult(entities={}, retrieved={})
        todo: list[str] = []
        for qid in dict.fromkeys(qids):  # de-duplicate, keep order
            path = self._cache_path(qid, props)
            if path and path.exists() and not refresh:
                cached = json.loads(path.read_text(encoding="utf-8"))
                result.entities[qid] = cached["entity"]
                result.retrieved[qid] = cached["retrieved"]
                if cached.get("redirect_to"):
                    result.redirects[qid] = cached["redirect_to"]
            else:
                todo.append(qid)

        for i in range(0, len(todo), BATCH):
            batch = todo[i : i + BATCH]
            data = self._get(
                {
                    "action": "wbgetentities",
                    "ids": "|".join(batch),
                    "props": props,
                    "languages": "en",
                    "sitefilter": "enwiki",
                }
            )
            now = dt.datetime.now(dt.UTC).replace(microsecond=0).isoformat()
            entities: dict[str, Any] = data.get("entities", {})
            for requested in batch:
                entity = entities.get(requested)
                target = requested
                if entity is None:  # redirected: the API keys it under the target id
                    target = next(
                        (
                            k
                            for k, v in entities.items()
                            if v.get("redirects", {}).get("from") == requested
                        ),
                        requested,
                    )
                    entity = entities.get(target)
                if entity is None or "missing" in entity:
                    result.missing.append(requested)
                    continue
                if target != requested or entity.get("redirects"):
                    result.redirects[requested] = entity.get("id", target)
                result.entities[requested] = entity
                result.retrieved[requested] = now
                path = self._cache_path(requested, props)
                if path:
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_text(
                        json.dumps(
                            {
                                "retrieved": now,
                                "redirect_to": result.redirects.get(requested),
                                "entity": entity,
                            },
                            ensure_ascii=False,
                        ),
                        encoding="utf-8",
                    )
        return result

    def labels(self, qids: list[str]) -> dict[str, str]:
        """English labels for linked items (countries, classes, people); cached like entities."""
        fetched = self.entities(qids, props="labels")
        return {
            qid: label
            for qid, e in fetched.entities.items()
            if (label := e.get("labels", {}).get("en", {}).get("value"))
        }

    def commons_imageinfo(
        self, files: list[str], width: int = 960, *, refresh: bool = False
    ) -> tuple[dict[str, dict[str, Any]], dict[str, str]]:
        """Commons imageinfo (thumbnail + licence metadata) per file name, cached on disk.

        Returns ({file: imageinfo}, {file: retrieved}); missing files are absent.
        """
        info: dict[str, dict[str, Any]] = {}
        retrieved: dict[str, str] = {}
        todo: list[str] = []
        for name in dict.fromkeys(files):
            path = self._commons_path(name)
            if path and path.exists() and not refresh:
                cached = json.loads(path.read_text(encoding="utf-8"))
                if cached.get("imageinfo"):
                    info[name] = cached["imageinfo"]
                    retrieved[name] = cached["retrieved"]
            else:
                todo.append(name)
        for i in range(0, len(todo), BATCH):
            batch = todo[i : i + BATCH]
            data = self._get(
                {
                    "action": "query",
                    "titles": "|".join(f"File:{n}" for n in batch),
                    "prop": "imageinfo",
                    "iiprop": "url|size|extmetadata",
                    "iiurlwidth": str(width),
                    "iiextmetadatafilter": EXTMETADATA,
                    "iiextmetadatalanguage": "en",
                    "formatversion": "2",
                },
                url=COMMONS_API_URL,
            )
            now = dt.datetime.now(dt.UTC).replace(microsecond=0).isoformat()
            by_title = {
                page.get("title", ""): page for page in data.get("query", {}).get("pages", [])
            }
            normalized = {n["from"]: n["to"] for n in data.get("query", {}).get("normalized", [])}
            for name in batch:
                title = normalized.get(f"File:{name}", f"File:{name}")
                page = by_title.get(title, {})
                ii = (page.get("imageinfo") or [None])[0]
                path = self._commons_path(name)
                if path:
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_text(
                        json.dumps({"retrieved": now, "imageinfo": ii}, ensure_ascii=False),
                        encoding="utf-8",
                    )
                if ii:
                    info[name] = ii
                    retrieved[name] = now
        return info, retrieved

    def _commons_path(self, name: str) -> Path | None:
        if not self._cache:
            return None
        digest = hashlib.sha1(name.encode("utf-8")).hexdigest()
        return self._cache.parent / "commons" / "imageinfo" / f"{digest}.json"

    def search(self, text: str, limit: int = 5) -> list[dict[str, Any]]:
        """Label search (used only to resolve curated names to QIDs)."""
        data = self._get(
            {
                "action": "wbsearchentities",
                "search": text,
                "language": "en",
                "type": "item",
                "limit": str(limit),
            }
        )
        return list(data.get("search", []))


def _retry_after(response: httpx.Response) -> float | None:
    value = response.headers.get("Retry-After")
    try:
        return float(value) if value else None
    except ValueError:
        return None
