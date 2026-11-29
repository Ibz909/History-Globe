import json
from pathlib import Path

import httpx
import pytest

from wikidata.client import USER_AGENT, WikidataClient, WikidataError


def _entity(qid: str, **extra: object) -> dict:
    return {"id": qid, "labels": {"en": {"value": f"label {qid}"}}, "claims": {}, **extra}


def _client(handler, tmp_path: Path | None = None) -> tuple[WikidataClient, list[float]]:
    sleeps: list[float] = []
    client = WikidataClient(tmp_path, transport=httpx.MockTransport(handler), sleep=sleeps.append)
    return client, sleeps


def test_identifies_itself_and_sends_maxlag() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json={"entities": {"Q1": _entity("Q1")}})

    client, _ = _client(handler)
    client.entities(["Q1"])
    assert seen[0].headers["User-Agent"] == USER_AGENT
    assert seen[0].url.params["maxlag"] == "5"


def test_retries_429_with_retry_after_then_succeeds() -> None:
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(429, headers={"Retry-After": "7"})
        return httpx.Response(200, json={"entities": {"Q1": _entity("Q1")}})

    client, sleeps = _client(handler)
    assert "Q1" in client.entities(["Q1"]).entities
    assert 7.0 in sleeps


def test_non_retryable_api_error_raises() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"error": {"code": "no-such-entity", "info": "x"}})

    client, _ = _client(handler)
    with pytest.raises(WikidataError):
        client.entities(["Q1"])


def test_redirects_and_missing_are_reported() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "entities": {
                    "Q20": _entity("Q20", redirects={"from": "Q10", "to": "Q20"}),
                    "Q30": {"id": "Q30", "missing": ""},
                }
            },
        )

    client, _ = _client(handler)
    result = client.entities(["Q10", "Q30"])
    assert result.redirects == {"Q10": "Q20"}
    assert result.entities["Q10"]["id"] == "Q20"
    assert result.missing == ["Q30"]


def test_cache_makes_runs_repeatable(tmp_path: Path) -> None:
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(200, json={"entities": {"Q1": _entity("Q1")}})

    client, _ = _client(handler, tmp_path)
    first = client.entities(["Q1"])
    second = client.entities(["Q1"])
    assert calls["n"] == 1
    assert first.entities == second.entities
    assert first.retrieved == second.retrieved
    cached = json.loads(next((tmp_path / "entities").rglob("Q1.json")).read_text())
    assert cached["entity"]["id"] == "Q1"


def test_cache_is_per_field_set(tmp_path: Path) -> None:
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(200, json={"entities": {"Q1": _entity("Q1")}})

    client, _ = _client(handler, tmp_path)
    client.entities(["Q1"], props="labels")
    client.entities(["Q1"], props="claims")
    assert calls["n"] == 2  # a labels-only copy must not answer a claims request


def test_search_busy_error_is_retried() -> None:
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(
                200, json={"error": {"code": "cirrussearch-too-busy-error", "info": "busy"}}
            )
        return httpx.Response(200, json={"search": [{"id": "Q1"}]})

    client, sleeps = _client(handler)
    assert client.search("x") == [{"id": "Q1"}]
    assert calls["n"] == 2 and sleeps
