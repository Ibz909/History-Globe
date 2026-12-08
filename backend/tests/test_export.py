"""Static export for the Pages site (ADR-042): the files the static client reads match the API."""

import json
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app import export


def _read(path: Path) -> object:
    return json.loads(path.read_text(encoding="utf-8"))


def test_export_writes_what_the_api_serves(
    client: TestClient, session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    counts = export.export(tmp_path, session_factory)

    events = _read(tmp_path / "events.json")
    assert isinstance(events, list)
    total = client.get("/api/v1/events", params={"limit": 1}).json()["total"]
    assert counts["events"] == len(events) == total > 0
    first = events[0]
    assert {"id", "title", "category", "start", "countries", "search_text"} <= first.keys()

    detail = _read(tmp_path / "events" / f"{first['id']}.json")
    assert isinstance(detail, dict)
    related = detail.pop("related")
    assert detail == client.get(f"/api/v1/events/{first['id']}").json()
    assert related == client.get(f"/api/v1/events/{first['id']}/related").json()
    assert len(list((tmp_path / "events").glob("*.json"))) == len(events)

    assert _read(tmp_path / "points.json") == client.get("/api/v1/events/geojson").json()
    assert _read(tmp_path / "metadata.json") == client.get("/api/v1/metadata").json()
    assert _read(tmp_path / "credits.json") == client.get("/api/v1/credits").json()

    collections = _read(tmp_path / "collections.json")
    assert isinstance(collections, list)
    assert counts["collections"] == len(collections)
    for c in collections:
        assert (tmp_path / "collections" / f"{c['slug']}.json").exists()

    countries = _read(tmp_path / "countries.json")
    assert isinstance(countries, list)
    assert all("search_text" in c for c in countries)


def test_export_replaces_stale_files(
    client: TestClient, session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    stale = tmp_path / "events" / "Q0.json"
    stale.parent.mkdir(parents=True)
    stale.write_text("{}")
    export.export(tmp_path, session_factory)
    assert not stale.exists()
