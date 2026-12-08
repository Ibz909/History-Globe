"""Pipeline stages on real (trimmed) Wikidata records, saved under tests/fixtures (CC0)."""

import json
from pathlib import Path

import pytest
from pydantic import ValidationError
from shapely.geometry import box

from pipeline.build import build_record, period_of, pick_dates
from pipeline.geography import Geography, NECountry
from pipeline.report import coverage
from pipeline.schemas import Event

FIXTURES = Path(__file__).parent / "fixtures" / "wikidata"
PERIODS = json.loads(
    (Path(__file__).resolve().parents[2] / "data" / "reference" / "periods.json").read_text()
)["periods"]

# A tiny stand-in for Natural Earth: boxes around the relevant places, with their real Wikidata ids.
GREECE = NECountry("GRC", "Greece", "Q41", "Europe")
USA = NECountry("USA", "United States of America", "Q30", "North America")
RUSSIA = NECountry("RUS", "Russia", "Q159", "Europe")
GEO = Geography(
    [(GREECE, box(19, 34, 30, 42)), (USA, box(-125, 24, -66, 50)), (RUSSIA, box(27, 41, 180, 82))]
)


def entity(qid: str) -> dict:
    return json.loads((FIXTURES / f"{qid}.json").read_text())


def labels_for(*entities: dict) -> dict[str, str]:
    """Every linked id gets a placeholder label (labels are fetched separately in real runs)."""
    out: dict[str, str] = {}
    for e in entities:
        for statements in e["claims"].values():
            for s in statements:
                v = s["mainsnak"].get("datavalue", {}).get("value")
                if isinstance(v, dict) and "id" in v:
                    out[v["id"]] = f"label {v['id']}"
    return out


def record(qid: str, category: str = "wars") -> Event:
    e = entity(qid)
    raw = build_record(
        {"qid": qid, "label": "x", "category": category},
        e,
        "2026-11-28T00:00:00+00:00",
        labels_for(e),
        GEO,
        {},
        PERIODS,
        {},
    )
    return Event.model_validate(raw)


def test_bce_date_is_astronomical_and_julian_and_uncertain() -> None:
    marathon = record("Q31900")
    assert (marathon.start.year, marathon.start.calendar) == (-489, "julian")  # 490 BCE
    assert marathon.date_uncertain is True  # Wikidata holds several dates
    assert len(marathon.date_variants) >= 2
    assert marathon.period == "ancient"
    assert marathon.continent == "Europe"
    assert [c.id for c in marathon.modern_countries] == ["GRC"]


def test_julian_dates_are_kept_not_converted() -> None:
    october = record("Q42976", "politics")
    assert (october.start.year, october.start.month, october.start.calendar) == (1917, 10, "julian")
    assert october.end is not None


def test_launch_date_and_unmapped_event() -> None:
    vostok = record("Q182524", "space")
    assert vostok.date_property == "P619"
    assert (vostok.start.year, vostok.start.month, vostok.start.day) == (1961, 4, 12)
    assert vostok.locations == []  # no coordinates on Wikidata: unmapped, no invented point


def test_service_entry_date_and_point_gives_modern_country() -> None:
    pile = record("Q284681", "science")
    assert pile.date_property == "P729"
    assert pile.continent == "North America"
    assert "USA" in [c.id for c in pile.modern_countries]


def test_sources_and_licence_are_recorded() -> None:
    marathon = record("Q31900")
    kinds = {(s.kind, s.use) for s in marathon.sources}
    assert ("wikidata", "facts") in kinds
    assert marathon.licence == "CC0-1.0"
    assert marathon.status == "imported"
    assert marathon.summary is None  # no prose in Phase 4


def test_validation_rejects_bad_records() -> None:
    good = record("Q31900").model_dump(mode="json")
    with pytest.raises(ValidationError):
        Event.model_validate({**good, "status": "verified"})  # only the owner may verify
    with pytest.raises(ValidationError):
        Event.model_validate({**good, "end": {**good["start"], "year": -600}})  # end before start
    with pytest.raises(ValidationError):
        Event.model_validate({**good, "locations": [{"lng": 200, "lat": 0}]})
    with pytest.raises(ValidationError):
        Event.model_validate({**good, "category": "sport"})


def test_no_date_means_no_record() -> None:
    assert pick_dates({"claims": {}}) is None


def test_periods_have_no_gaps_or_overlaps() -> None:
    assert period_of(-80000, PERIODS) == "prehistory"
    assert period_of(-3000, PERIODS) == "ancient"
    assert period_of(500, PERIODS) == "medieval"
    assert period_of(2025, PERIODS) == "contemporary"


def test_coverage_counts_and_flags_gaps() -> None:
    records = [
        record("Q31900").model_dump(mode="json"),
        record("Q284681", "science").model_dump(mode="json"),
    ]
    cov = coverage(records)
    assert cov["total"] == 2
    assert cov["europe_share"] == 0.5
    assert "Africa" in cov["missing_continents"]
