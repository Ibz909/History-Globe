from basemap.natural_earth import (
    MAX_TILE_ZOOM,
    boundary_feature,
    city_feature,
    country_label_feature,
)

LINE = {"type": "LineString", "coordinates": [[0, 0], [1, 1]]}
POINT = {"type": "Point", "coordinates": [2.35, 48.86]}


def test_country_label_uses_curated_label_point_and_min_label() -> None:
    rec = {
        "ADM0_A3": "FRA",
        "NAME": "France",
        "LABEL_X": 2.06,
        "LABEL_Y": 46.7,
        "MIN_LABEL": 1.7,
        "MAX_LABEL": 6.7,
        "LABELRANK": 2,
    }
    feature = country_label_feature(rec)
    assert feature["geometry"] == {"type": "Point", "coordinates": [2.06, 46.7]}
    assert feature["properties"]["adm0_a3"] == "FRA"
    assert feature["tippecanoe"] == {"minzoom": 1}


def test_boundary_marks_non_international_classes_as_disputed() -> None:
    intl = boundary_feature(LINE, {"FEATURECLA": "International boundary (verify)", "MIN_ZOOM": 0})
    disputed = boundary_feature(LINE, {"FEATURECLA": "Disputed (please verify)", "MIN_ZOOM": None})
    assert intl["properties"]["disputed"] is False
    assert disputed["properties"]["disputed"] is True
    assert disputed["tippecanoe"] == {"minzoom": 0}


def _city(min_zoom: float) -> dict:
    return {
        "name": "Paris",
        "adm0_a3": "FRA",
        "adm0cap": 1,
        "min_zoom": min_zoom,
        "scalerank": 0,
        "pop_max": 1,
    }


def test_city_minzoom_is_clamped_and_high_zoom_cities_are_skipped() -> None:
    kept = city_feature(POINT, _city(2.7))
    assert kept is not None
    assert kept["tippecanoe"] == {"minzoom": 3}
    assert kept["properties"]["capital"] is True
    assert city_feature(POINT, _city(MAX_TILE_ZOOM + 1)) is None
