import pytest

from wikidata.time import historical_to_astronomical, parse_time, parse_time_claim

JULIAN = "http://www.wikidata.org/entity/Q1985786"
GREGORIAN = "http://www.wikidata.org/entity/Q1985727"


def _t(time: str, precision: int, cal: str = GREGORIAN) -> dict:
    return {"time": time, "precision": precision, "calendarmodel": cal}


def test_bce_json_years_are_historical_numbering() -> None:
    # Battle of Marathon as stored in Wikidata JSON: -0490 = 490 BCE -> astronomical -489
    d = parse_time(_t("-0490-09-12T00:00:00Z", 11, JULIAN))
    assert d is not None
    assert (d.year, d.month, d.day, d.precision, d.calendar) == (-489, 9, 12, "day", "julian")


def test_one_bce_and_one_ce() -> None:
    assert historical_to_astronomical(-1) == 0
    assert historical_to_astronomical(1) == 1
    with pytest.raises(ValueError):
        historical_to_astronomical(0)


def test_precision_drops_unknown_parts() -> None:
    d = parse_time(_t("+1929-00-00T00:00:00Z", 9))
    assert d is not None
    assert (d.year, d.month, d.day, d.precision) == (1929, None, None, "year")
    m = parse_time(_t("+1830-09-15T00:00:00Z", 10))
    assert m is not None
    assert (m.month, m.day, m.precision) == (9, None, "month")


def test_coarse_precision_is_ignored() -> None:
    assert parse_time(_t("-13000000000-00-00T00:00:00Z", 3)) is None


def _claim(time: str, precision: int, rank: str = "normal", qualifiers: dict | None = None) -> dict:
    return {
        "mainsnak": {"snaktype": "value", "datavalue": {"value": _t(time, precision)}},
        "rank": rank,
        "qualifiers": qualifiers or {},
    }


def test_prehistoric_precision_is_kept_and_marked_approximate() -> None:
    d = parse_time(_t("-10000-00-00T00:00:00Z", 5))
    assert d is not None
    assert (d.year, d.precision, d.approximate) == (-9999, "ten-thousand-years", True)


def test_circa_qualifier_marks_date_approximate() -> None:
    circa = {
        "P1480": [{"snaktype": "value", "datavalue": {"value": {"id": "Q5727902"}}}],
    }
    parsed = parse_time_claim(_claim("+0800-00-00T00:00:00Z", 9, qualifiers=circa))
    assert parsed is not None
    assert parsed.date.approximate is True


def test_earliest_and_latest_qualifiers_are_read() -> None:
    q = {
        "P1319": [{"snaktype": "value", "datavalue": {"value": _t("+1200-00-00T00:00:00Z", 9)}}],
        "P1326": [{"snaktype": "value", "datavalue": {"value": _t("+1250-00-00T00:00:00Z", 9)}}],
    }
    parsed = parse_time_claim(_claim("+1225-00-00T00:00:00Z", 9, qualifiers=q))
    assert parsed is not None
    assert parsed.earliest is not None and parsed.earliest.year == 1200
    assert parsed.latest is not None and parsed.latest.year == 1250


def test_deprecated_and_unknown_values_are_skipped() -> None:
    assert parse_time_claim(_claim("+1066-10-14T00:00:00Z", 11, rank="deprecated")) is None
    assert parse_time_claim({"mainsnak": {"snaktype": "somevalue"}, "rank": "normal"}) is None
