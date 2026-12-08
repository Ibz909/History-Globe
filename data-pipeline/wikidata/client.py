"""Minimal polite Wikidata client (Action API / EntityData). Rate-limited, identified."""

from __future__ import annotations

import time
from typing import Any

import httpx

# Wikimedia's robot policy requires contact details in the User-Agent (approved by the owner).
USER_AGENT = "HistoryGlobe/0.1 (https://github.com/Ibz909/History-Globe) httpx/0.29"
API_URL = "https://www.wikidata.org/w/api.php"
MIN_INTERVAL_S = 1.0


class WikidataClient:
    def __init__(self) -> None:
        self._http = httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=60)
        self._last = 0.0

    def __enter__(self) -> WikidataClient:
        return self

    def __exit__(self, *exc: object) -> None:
        self._http.close()

    def _get(self, params: dict[str, str]) -> dict[str, Any]:
        wait = self._last + MIN_INTERVAL_S - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        response = self._http.get(API_URL, params={**params, "format": "json"})
        self._last = time.monotonic()
        response.raise_for_status()
        data: dict[str, Any] = response.json()
        if "error" in data:
            raise RuntimeError(f"Wikidata API error: {data['error']}")
        return data

    def entities(
        self, qids: list[str], props: str = "labels|descriptions|claims"
    ) -> dict[str, Any]:
        """Fetch up to 50 entities per request (API limit)."""
        result: dict[str, Any] = {}
        for i in range(0, len(qids), 50):
            batch = qids[i : i + 50]
            data = self._get(
                {
                    "action": "wbgetentities",
                    "ids": "|".join(batch),
                    "props": props,
                    "languages": "en",
                }
            )
            result.update(data["entities"])
        return result
