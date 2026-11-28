from basemap.country_index import aliases, zoom_bbox


def _square(x: float, y: float, size: float) -> list[list[tuple[float, float]]]:
    return [[(x, y), (x + size, y), (x + size, y + size), (x, y + size), (x, y)]]


def test_far_parts_are_excluded_from_zoom_box() -> None:
    # A large mainland plus a tiny far-away island (like France + French Guiana).
    geometry = {"type": "MultiPolygon", "coordinates": [_square(0, 42, 8), _square(-54, 2, 1)]}
    assert zoom_bbox(geometry) == [0, 42, 8, 50]


def test_near_parts_are_included() -> None:
    geometry = {"type": "MultiPolygon", "coordinates": [_square(0, 42, 8), _square(9, 41, 1)]}
    assert zoom_bbox(geometry) == [0, 41, 10, 50]


def test_antimeridian_parts_give_a_tight_box() -> None:
    # Like Fiji: islands either side of 180°.
    geometry = {
        "type": "MultiPolygon",
        "coordinates": [_square(177, -19, 2.5), _square(-180, -17, 1.5)],
    }
    west, south, east, north = zoom_bbox(geometry)
    assert (west, south, north) == (177, -19, -15.5)
    assert east == 181.5  # beyond 180, as MapLibre's fitBounds expects
    assert east - west < 10


def test_aliases_skip_duplicates_and_blanks() -> None:
    rec = {
        "NAME": "Germany",
        "NAME_LONG": "Germany",
        "FORMAL_EN": "Federal Republic of Germany",
        "NAME_DE": "Deutschland",
        "NAME_FR": "Allemagne",
        "NAME_EN": "Germany",
        "NAME_ALT": "",
    }
    assert aliases(rec) == ["Federal Republic of Germany", "Deutschland", "Allemagne"]
