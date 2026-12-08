from pathlib import Path

from history import cliopatria, pleiades
from history.years import bce_signed_to_astronomical


def test_bce_signed_years_become_astronomical():
    assert bce_signed_to_astronomical(-206) == -205  # 206 BCE
    assert bce_signed_to_astronomical(-1) == 0  # 1 BCE
    assert bce_signed_to_astronomical(0) == 0  # Cliopatria's end-of-BCE rows
    assert bce_signed_to_astronomical(1) == 1
    assert bce_signed_to_astronomical(1066) == 1066


def _clio(name, from_year, to_year, member_of="", components="", wikidata="Q1"):
    return {
        "type": "Feature",
        "properties": {
            "Name": name,
            "FromYear": from_year,
            "ToYear": to_year,
            "Area": 12.6,
            "Type": "POLITY",
            "Wikipedia": "",
            "Wikidata": wikidata,
            "SeshatID": "",
            "Components": components,
            "MemberOf": member_of,
        },
        "geometry": {
            "type": "MultiPolygon",
            "coordinates": [
                [[[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], [0, 0]]],
                [[[10, 10], [12, 10], [12, 12], [10, 12], [10, 10]]],
            ],
        },
    }


def test_cliopatria_keeps_top_level_rows_only():
    features = [
        _clio("(Kingdom of England)", 1066, 1071, components="Kingdom of England;Duchy"),
        _clio("Kingdom of England", 1066, 1071, member_of="(Kingdom of England)"),
        _clio("Wessex", 900, 920),
    ]
    polygons, labels = cliopatria.build(features)
    names = [p["properties"]["name"] for p in polygons]
    assert names == ["Kingdom of England", "Wessex"]
    assert polygons[0]["properties"]["group"] == 1
    assert "group" not in polygons[1]["properties"]
    assert len(labels) == 2


def test_cliopatria_properties_convert_years_and_check_qids():
    props = cliopatria.polity_properties(_clio("Han Dynasty", -206, -204)["properties"])
    assert (props["from"], props["to"]) == (-205, -203)
    assert props["wd"] == "Q1" and props["area"] == 13
    assert props["c"] == cliopatria.colour_index("Han Dynasty")
    bad = cliopatria.polity_properties(_clio("X", 1, 2, wikidata="nope")["properties"])
    assert "wd" not in bad


def test_cliopatria_label_sits_in_the_largest_part():
    _, labels = cliopatria.build([_clio("Islands", 1, 2)])
    lng, lat = labels[0]["geometry"]["coordinates"]
    assert 10 <= lng <= 12 and 10 <= lat <= 12


def test_pleiades_spans_drop_modern_and_undated_rows():
    rows = [
        {"place_id": "1", "year_after_which": "-750", "year_before_which": "640"},
        {"place_id": "1", "year_after_which": "1700", "year_before_which": "2100"},
        {"place_id": "1", "year_after_which": "", "year_before_which": ""},
        {"place_id": "2", "year_after_which": "300", "year_before_which": "100"},
    ]
    assert pleiades.spans(rows) == {"1": [(-750, 640)]}


def test_pleiades_place_feature():
    place = {
        "id": "423025",
        "title": "Roma",
        "representative_latitude": "41.89",
        "representative_longitude": "12.49",
        "location_precision": "precise",
    }
    f = pleiades.place_feature(place, [(-750, 640), (-30, 300)])
    assert f is not None
    assert f["properties"] == {"name": "Roma", "from": -749, "to": 640, "pid": "423025", "n": 2}
    assert f["geometry"]["coordinates"] == [12.49, 41.89]
    assert f["tippecanoe"] == {"minzoom": 3}  # not in world-scale tiles (shown from zoom 3.5)
    assert pleiades.place_feature({**place, "location_precision": "rough"}, [(1, 2)]) is None
    assert pleiades.place_feature(place, []) is None


def test_pleiades_build_reads_the_csvs(tmp_path: Path):
    (tmp_path / "places.csv").write_text(
        "﻿id,title,representative_latitude,representative_longitude,location_precision\n"
        "1,Carthago,36.85,10.32,precise\n2,Villa X,1,1,precise\n",
        encoding="utf-8",
    )
    (tmp_path / "places_place_types.csv").write_text(
        "place_id,place_type\n1,settlement\n2,villa\n", encoding="utf-8"
    )
    header = "place_id,year_after_which,year_before_which\n"
    (tmp_path / "location_points.csv").write_text(header + "1,-750,640\n2,1,2\n")
    (tmp_path / "location_polygons.csv").write_text(header)
    (tmp_path / "names.csv").write_text(header + "1,-30,300\n")
    [carthage] = pleiades.build(tmp_path)
    assert carthage["properties"]["name"] == "Carthago"
    assert (carthage["properties"]["from"], carthage["properties"]["to"]) == (-749, 640)
