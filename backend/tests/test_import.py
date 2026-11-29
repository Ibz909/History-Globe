"""Importer: validation, idempotency, review decisions preserved, stale removal."""

import json
from pathlib import Path

import pytest
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from app import importer
from app.models import Event, EventImage, EventLocation, Source

SEED = json.loads(importer.SEED.read_text())


def counts(session: Session) -> tuple[int, int, int]:
    return (
        session.scalar(select(func.count()).select_from(Event)) or 0,
        session.scalar(select(func.count()).select_from(EventLocation)) or 0,
        session.scalar(select(func.count()).select_from(Source)) or 0,
    )


def test_import_matches_seed(db: Session) -> None:
    events, locations, sources = counts(db)
    assert events == len(SEED["events"])
    assert locations == sum(len(e["locations"]) for e in SEED["events"])
    assert sources == sum(len(e["sources"]) for e in SEED["events"])
    images = db.scalar(select(func.count()).select_from(EventImage)) or 0
    assert images == sum(len(e["images"]) for e in SEED["events"])


def test_reimport_is_idempotent(session_factory: sessionmaker[Session]) -> None:
    with session_factory() as s:
        before = counts(s)
        importer.run(session=s)
        assert counts(s) == before


def test_review_decisions_survive_reimport(session_factory: sessionmaker[Session]) -> None:
    with session_factory() as s:
        event = s.get(Event, "Q31900")
        assert event is not None
        event.status = "verified"
        s.commit()
        result = importer.run(session=s)
        assert result["kept_review_status"] == 1
        s.expire_all()
        assert s.get(Event, "Q31900").status == "verified"  # type: ignore[union-attr]
        event = s.get(Event, "Q31900")
        event.status = "imported"  # type: ignore[union-attr]
        s.commit()


def test_events_removed_from_seed_are_removed(
    session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    smaller = {**SEED, "events": SEED["events"][1:]}
    path = tmp_path / "events.json"
    path.write_text(json.dumps(smaller))
    with session_factory() as s:
        try:
            assert importer.run(path, session=s)["removed"] == 1
            assert s.get(Event, SEED["events"][0]["id"]) is None
        finally:
            importer.run(session=s)  # restore the full seed for other tests
    with session_factory() as s:
        assert counts(s)[0] == len(SEED["events"])


def test_invalid_seed_is_rejected_and_nothing_changes(
    session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    broken = {**SEED, "events": [{**SEED["events"][0], "unexpected_field": 1}]}
    path = tmp_path / "events.json"
    path.write_text(json.dumps(broken))
    with session_factory() as s:
        before = counts(s)
        with pytest.raises(ValidationError):
            importer.run(path, session=s)
        assert counts(s) == before
