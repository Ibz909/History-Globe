"""Importer: validation, idempotency, reviews read from their file, stale removal."""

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


def test_review_can_correct_the_date(
    session_factory: sessionmaker[Session], tmp_path: Path
) -> None:
    seed = next(e for e in SEED["events"] if e["id"] == "Q31900")
    path = tmp_path / "reviews.toml"
    path.write_text(
        '[sources.a]\ntitle = "A"\nurl = "https://example.org/a"\nlicence = "CC0"\n'
        '[sources.b]\ntitle = "B"\nurl = "https://example.org/b"\nlicence = "CC0"\n'
        '[[events]]\nid = "Q31900"\nstatus = "pending_review"\n'
        'summary = [{ text = "One.", cite = ["a"] }]\n'
        '[events.date]\nstart = "c. 3 March 202 BCE"\nend = "April 202 BCE"\n'
        'calendar = "julian"\nnote = "Why."\ncite = ["b: 1.2"]\n'
    )
    with session_factory() as s:
        try:
            importer.run(session=s, reviews_path=path)
            s.expire_all()
            event = s.get(Event, "Q31900")
            assert event is not None
            assert (event.start_year, event.start_month, event.start_day) == (-201, 3, 3)
            assert event.start_precision == "day" and event.start_approximate
            assert (event.end_year, event.end_month, event.end_day) == (-201, 4, None)
            assert event.end_precision == "month" and not event.date_uncertain
            assert event.date_correction == {
                "note": "Why.",
                "cites": [1],  # the date comes first on the page, so its sources do too
                "replaced_start": seed["start"],
                "replaced_end": seed["end"],
            }
            assert event.summary == [{"text": "One.", "cites": [2]}]
        finally:
            importer.run(session=s)
        s.expire_all()
        event = s.get(Event, "Q31900")
        assert event is not None
        assert event.date_correction is None and event.start_year == seed["start"]["year"]


def test_reviews_come_from_the_file(session_factory: sessionmaker[Session], tmp_path: Path) -> None:
    path = tmp_path / "reviews.toml"
    path.write_text(
        '[sources.a]\ntitle = "A"\nurl = "https://example.org/a"\nlicence = "Public domain"\n'
        '[sources.b]\ntitle = "B"\nurl = "https://example.org/b"\nlicence = "CC0"\n'
        '[[events]]\nid = "Q31900"\nstatus = "verified"\nai_drafted = true\n'
        'summary = [{ text = "One.", cite = ["b: ch. 2"] },'
        ' { text = "Two.", cite = ["a", "b: ch. 2"] }]\n'
        'significance = [{ text = "Three.", cite = ["b: ch. 9"] }]\n'
    )
    with session_factory() as s:
        try:
            assert importer.run(session=s, reviews_path=path)["reviewed"] == 1
            s.expire_all()
            event = s.get(Event, "Q31900")
            assert event is not None
            assert event.status == "verified" and event.ai_drafted
            assert event.summary == [
                {"text": "One.", "cites": [1]},
                {"text": "Two.", "cites": [2, 1]},
            ]
            assert event.significance == [{"text": "Three.", "cites": [3]}]
            assert [(c["title"], c["locator"]) for c in event.citations] == [
                ("B", "ch. 2"),
                ("A", None),
                ("B", "ch. 9"),
            ]
        finally:
            importer.run(session=s)
        s.expire_all()
        event = s.get(Event, "Q31900")  # no entry in the real file: back to the seed's status
        assert event is not None
        assert event.status == "imported" and event.summary == [] and not event.ai_drafted


SOURCE = '[sources.a]\ntitle = "A"\nurl = "https://example.org"\nlicence = "CC0"\n'
EVENT = '[[events]]\nid = "Q31900"\nstatus = "pending_review"\n'
DATE = (
    '[events.date]\nstart = "{start}"\n{end}\ncalendar = "julian"\nnote = "N."\ncite = [{cite}]\n'
)


@pytest.mark.parametrize(
    "text",
    [
        SOURCE,  # never cited
        SOURCE + EVENT + 'summary = [{ text = "X.", cite = [] }]',  # uncited sentence
        SOURCE + EVENT + 'summary = [{ text = "X.", cite = ["a", "nope"] }]',  # unknown source
        EVENT + EVENT,  # two entries
        EVENT.replace("Q31900", "Q1"),  # not in the seed
        EVENT.replace("pending_review", "checked"),  # unknown status
        SOURCE + EVENT + DATE.format(start="24 Agust 79", end="", cite='"a"'),  # misspelt month
        SOURCE + EVENT + DATE.format(start="30 February 79", end="", cite='"a"'),  # no such day
        SOURCE + EVENT + DATE.format(start="79", end='end = "78"', cite='"a"'),  # ends first
        SOURCE + EVENT + DATE.format(start="79", end="", cite=""),  # uncited date
    ],
)
def test_invalid_reviews_are_rejected(tmp_path: Path, text: str) -> None:
    path = tmp_path / "reviews.toml"
    path.write_text(text)
    with pytest.raises(ValueError):
        importer.load_reviews(path, {"Q31900"})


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
