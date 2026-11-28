import pytest

from wikidata.time import historical_to_astronomical, parse_time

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
