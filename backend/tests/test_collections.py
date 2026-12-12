"""Collections, journeys and image credits (Phase 8b). Expected values come from the data files."""

import json
import tomllib
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from app import importer
from app.config import settings
from app.models import Collection

SEED = {e["id"]: e for e in json.loads(importer.SEED.read_text())["events"]}
COLLECTIONS = tomllib.loads(importer.COLLECTIONS.read_text())["collections"]


def test_collections_list_in_editorial_order(client: TestClient) -> None:
    body = client.get("/api/v1/collections").json()
    assert [c["slug"] for c in body] == [c["slug"] for c in COLLECTIONS]
    for got, want in zip(body, COLLECTIONS, strict=True):
        events = [SEED[q] for q in want["events"]]
        assert got["event_count"] == len(events)
        assert got["start_year"] == min(e["start"]["year"] for e in events)
        assert got["end_year"] == max((e["end"] or e["start"])["year"] for e in events)
        assert got["has_intro"] is bool(want["intro"].strip())


def test_collection_events_keep_journey_order(client: TestClient) -> None:
    want = COLLECTIONS[0]
    body = client.get(f"/api/v1/collections/{want['slug']}").json()
    assert [e["id"] for e in body["events"]] == want["events"]
    assert body["intro"] == want["intro"].strip()


@pytest.mark.parametrize(("slug", "status"), [("no-such-thing", 404), ("Bad_Slug", 422)])
def test_unknown_or_malformed_collection(client: TestClient, slug: str, status: int) -> None:
    response = client.get(f"/api/v1/collections/{slug}")
    assert response.status_code == status
    assert "error" in response.json()


def test_unverified_collections_are_hidden_in_verified_only_mode(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # The owner verifies entries in these files over time, so expect what the files say.
    reviews = importer.load_reviews(importer.REVIEWS, set(SEED))
    monkeypatch.setattr(settings, "visible_statuses", ["verified"])
    shown = {c["slug"] for c in client.get("/api/v1/collections").json()}
    assert shown <= {c["slug"] for c in COLLECTIONS if c["status"] == "verified"}
    for c in COLLECTIONS:
        if c["status"] != "verified":
            assert client.get(f"/api/v1/collections/{c['slug']}").status_code == 404
    credited = {c["event_id"] for c in client.get("/api/v1/credits").json()}
    assert credited <= {q for q, r in reviews.items() if r["status"] == "verified"}


def test_credits_list_every_image_of_visible_events(client: TestClient) -> None:
    body = client.get("/api/v1/credits").json()
    assert len(body) == sum(len(e["images"]) for e in SEED.values())
    for credit in body:
        assert credit["event_title"] == SEED[credit["event_id"]]["title"]
        assert credit["image"]["creator"] and credit["image"]["licence"]


def test_importer_refuses_collections_naming_unknown_events(
    session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    bad = tmp_path / "collections.toml"
    bad.write_text(
        '[[collections]]\nslug = "x"\ntitle = "X"\nsubtitle = ""\nstatus = "pending_review"\n'
        'intro = ""\nevents = ["Q31900", "Q999999999"]\n'
    )
    with session_factory() as s, pytest.raises(ValueError, match="not in the seed"):
        importer.run(session=s, collections_path=bad)
    with session_factory() as s:  # rolled back: the real collections are still there
        assert s.scalar(select(func.count()).select_from(Collection)) == len(COLLECTIONS)
