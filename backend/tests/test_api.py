"""API behaviour against the real seed. Expected values are computed independently in Python from
data/seed/events.json, then compared with what the API returns."""

import json

import pytest
from fastapi.testclient import TestClient

from app import importer
from app.config import ROOT, settings

SEED = json.loads((ROOT / "data" / "seed" / "events.json").read_text())["events"]
BY_ID = {e["id"]: e for e in SEED}


def ids(client: TestClient, path: str, **params: object) -> set[str]:
    params = {"limit": 200, **params}
    body = client.get(path, params=params).json()
    assert body["total"] <= 200, "test assumes a single page"
    return {item["id"] for item in body["items"]}


def overlaps(e: dict, a: int | None, b: int | None) -> bool:
    start = e["start"]["year"]
    end = e["end"]["year"] if e["end"] else start
    return (b is None or start <= b) and (a is None or end >= a)


# --- health, metadata, headers ---------------------------------------------------------------


def test_health_reports_database(client: TestClient) -> None:
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "version": "0.1.0", "database": "ok"}
    assert r.headers["cache-control"] == "no-store"


def test_metadata_counts_and_provenance(client: TestClient) -> None:
    body = client.get("/api/v1/metadata").json()
    assert body["events"] == len(SEED)
    assert body["countries"] > 250
    assert body["seed_generated"] is not None
    assert {s["name"] for s in body["sources"]} == {"Wikidata", "Natural Earth"}


def test_get_responses_are_cacheable(client: TestClient) -> None:
    r = client.get("/api/v1/categories")
    assert r.headers["cache-control"] == "public, max-age=300"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert sum(c["event_count"] for c in r.json()) == len(SEED)


def test_unchanged_responses_revalidate_with_etag(client: TestClient) -> None:
    first = client.get("/api/v1/categories")
    etag = first.headers["etag"]
    assert etag.startswith('W/"')
    again = client.get("/api/v1/categories", headers={"If-None-Match": etag})
    assert again.status_code == 304
    assert again.content == b""
    assert again.headers["etag"] == etag
    assert again.headers["cache-control"] == "public, max-age=300"
    other = client.get("/api/v1/categories", headers={"If-None-Match": 'W/"stale"'})
    assert other.status_code == 200
    assert other.json() == first.json()


def test_large_responses_are_compressed(client: TestClient) -> None:
    r = client.get("/api/v1/events", params={"limit": 200}, headers={"Accept-Encoding": "gzip"})
    assert r.headers["content-encoding"] == "gzip"
    assert "Accept-Encoding" in r.headers["vary"]
    small = client.get("/api/v1/health", headers={"Accept-Encoding": "gzip"})
    assert "content-encoding" not in small.headers


# --- the overlap rule ------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("a", "b"),
    [
        (-500, 0),
        (0, 0),
        (-489, -489),
        (1000, 1100),
        (1914, 1918),
        (1791, 1791),
        (None, -1000),
        (1945, None),
        (-80000, -70000),
    ],
)
def test_year_filter_follows_overlap_rule(client: TestClient, a: int | None, b: int | None) -> None:
    params = {k: v for k, v in (("from", a), ("to", b)) if v is not None}
    expected = {e["id"] for e in SEED if overlaps(e, a, b)}
    assert ids(client, "/api/v1/events", **params) == expected


def test_multi_year_event_matches_a_range_inside_it(client: TestClient) -> None:
    # Haitian Revolution 1791-1804: a query for 1800 alone must find it.
    assert "Q689128" in ids(client, "/api/v1/events", **{"from": 1800, "to": 1800})


# --- other filters ---------------------------------------------------------------------------


def test_category_continent_and_country_filters_combine(client: TestClient) -> None:
    got = ids(client, "/api/v1/events", category="wars", continent="Africa")
    assert got == {e["id"] for e in SEED if e["category"] == "wars" and e["continent"] == "Africa"}
    greece = ids(client, "/api/v1/events", country="GRC")
    assert greece == {e["id"] for e in SEED if "GRC" in {c["id"] for c in e["modern_countries"]}}
    assert ids(client, "/api/v1/events", category=["wars", "disasters"]) == {
        e["id"] for e in SEED if e["category"] in ("wars", "disasters")
    }


def _in_box(e: dict, w: float, s: float, east: float, n: float) -> bool:
    def lng_ok(lng: float) -> bool:
        return w <= lng <= east if w <= east else (lng >= w or lng <= east)

    return any(lng_ok(p["lng"]) and s <= p["lat"] <= n for p in e["locations"])


@pytest.mark.parametrize("box", [(-10, 35, 40, 60), (100, -50, -60, 70)])  # 2nd crosses 180°
def test_bbox_filter_including_antimeridian(client: TestClient, box: tuple) -> None:
    expected = {e["id"] for e in SEED if _in_box(e, *box)}
    assert expected, "test box should contain events"
    assert ids(client, "/api/v1/events", bbox=",".join(map(str, box))) == expected


def test_text_search_matches_titles_and_aliases(client: TestClient) -> None:
    assert "Q31900" in ids(client, "/api/v1/events", q="marathon")
    body = client.get("/api/v1/search", params={"q": "Deutschland"}).json()
    assert [c["id"] for c in body["countries"]][:1] == ["DEU"]


def test_pagination_is_consistent(client: TestClient) -> None:
    first = client.get("/api/v1/events", params={"limit": 50, "offset": 0}).json()
    second = client.get("/api/v1/events", params={"limit": 50, "offset": 50}).json()
    assert first["total"] == second["total"] == len(SEED)
    assert not {i["id"] for i in first["items"]} & {i["id"] for i in second["items"]}
    years = [i["start"]["year"] for i in first["items"]]
    assert years == sorted(years)


def test_geojson_has_one_feature_per_location(client: TestClient) -> None:
    body = client.get("/api/v1/events/geojson", params={"category": "disasters"}).json()
    expected = sum(len(e["locations"]) for e in SEED if e["category"] == "disasters")
    assert body["type"] == "FeatureCollection"
    assert len(body["features"]) == expected


def test_density_buckets_sum_to_filtered_total(client: TestClient) -> None:
    body = client.get("/api/v1/timeline/density", params={"bucket": 100, "from": 0}).json()
    assert sum(b["count"] for b in body["buckets"]) == sum(1 for e in SEED if overlaps(e, 0, None))
    assert all(b["end"] - b["start"] == 100 for b in body["buckets"])


# --- detail and related ----------------------------------------------------------------------


def test_event_detail_keeps_bce_julian_and_uncertainty(client: TestClient) -> None:
    body = client.get("/api/v1/events/Q31900").json()
    assert body["start"] == {**body["start"], "year": -489, "calendar": "julian"}  # 490 BCE
    assert body["date_uncertain"] is True and len(body["date_variants"]) >= 2
    assert body["summary"] == []
    assert {(s["kind"], s["use"]) for s in body["sources"]} >= {("wikidata", "facts")}
    assert body["countries"] == [{"id": "GRC", "name": "Greece"}]


def test_unmapped_event_has_no_location(client: TestClient) -> None:
    unmapped = next(e for e in SEED if not e["locations"])
    body = client.get(f"/api/v1/events/{unmapped['id']}").json()
    assert body["location"] is None and body["locations"] == []


def test_related_lists_only_events_in_the_dataset(client: TestClient) -> None:
    for e in SEED:
        got = client.get(f"/api/v1/events/{e['id']}/related").json()
        assert {r["event"]["id"] for r in got} == {r["qid"] for r in e["related"]} & set(BY_ID)


def test_country_detail_and_events(client: TestClient) -> None:
    fiji = client.get("/api/v1/countries/FJI").json()
    assert fiji["bbox"][2] > 180  # antimeridian box kept as-is
    body = client.get("/api/v1/countries/GRC/events").json()
    assert body["total"] == sum(
        1 for e in SEED if "GRC" in {c["id"] for c in e["modern_countries"]}
    )


# --- errors ----------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("path", "params", "status", "code"),
    [
        ("/api/v1/events/Q0", {}, 404, "not_found"),
        ("/api/v1/countries/XXX", {}, 404, "not_found"),
        ("/api/v1/events", {"from": 10, "to": 5}, 422, "invalid_request"),
        ("/api/v1/events", {"bbox": "1,2,3"}, 422, "invalid_request"),
        ("/api/v1/events", {"bbox": "0,50,10,40"}, 422, "invalid_request"),
        ("/api/v1/events", {"limit": 1000}, 422, "invalid_request"),
        ("/api/v1/events", {"country": "gb"}, 422, "invalid_request"),
        ("/api/v1/events", {"continent": "Atlantis"}, 422, "invalid_request"),
        ("/api/v1/events", {"q": "x" * 101}, 422, "invalid_request"),
        ("/api/v1/events", {"q": "y" * 2100}, 414, "uri_too_long"),
    ],
)
def test_bad_input_gives_consistent_errors(
    client: TestClient, path: str, params: dict, status: int, code: str
) -> None:
    r = client.get(path, params=params)
    assert r.status_code == status
    assert r.json()["error"]["code"] == code
    assert set(r.json()["error"]) == {"code", "message", "details"}


def test_sql_like_input_is_just_text(client: TestClient) -> None:
    r = client.get("/api/v1/events", params={"q": "'; DROP TABLE events; --"})
    assert r.status_code == 200
    assert client.get("/api/v1/metadata").json()["events"] == len(SEED)


def test_only_get_is_allowed(client: TestClient) -> None:
    assert client.post("/api/v1/events").status_code == 405


# --- status visibility (CLAUDE.md: production shows verified only) ---------------------------


def test_only_visible_statuses_are_served(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    reviews = importer.load_reviews(importer.REVIEWS, set(BY_ID))
    verified = sum(r["status"] == "verified" for r in reviews.values())
    monkeypatch.setattr(settings, "visible_statuses", ["verified"])
    assert client.get("/api/v1/events").json()["total"] == verified
    assert client.get("/api/v1/events/Q31900").status_code == 404  # no review entry
    assert client.get("/api/v1/metadata").json()["events"] == verified


def test_event_detail_serves_cited_text(client: TestClient) -> None:
    body = client.get("/api/v1/events/Q179591").json()  # Cannae, in data/reviews/events.toml
    claims = body["summary"] + body["significance"]
    assert body["summary"] and body["significance"]
    numbers = {n for c in claims for n in c["cites"]}
    assert numbers == set(range(1, len(body["citations"]) + 1))
    assert all(c["url"].startswith("https://") and c["licence"] for c in body["citations"])
    plain = client.get("/api/v1/events/Q31900").json()
    assert plain["summary"] == plain["significance"] == plain["citations"] == []


def test_production_requires_verified_only() -> None:
    from app.config import Settings

    with pytest.raises(ValueError):
        Settings(environment="production", visible_statuses=["imported", "verified"])
    Settings(environment="production", visible_statuses=["verified"])


# --- images (Phase 8a) ------------------------------------------------------------------------


def test_event_images_carry_their_credit(client: TestClient) -> None:
    with_image = [e for e in SEED if e["images"]]
    assert with_image, "the seed should contain licensed images"
    for e in with_image[:25]:
        body = client.get(f"/api/v1/events/{e['id']}").json()
        assert len(body["images"]) == len(e["images"])
        img = body["images"][0]
        assert img["creator"] and img["licence"]
        assert img["thumb_url"].startswith(
            ("https://upload.wikimedia.org/", "https://thumb.wikimedia.org/")
        )
        assert "?" not in img["thumb_url"]  # tracking parameters stripped
        assert img["public_domain"] or img["licence_url"]
        assert img["page_url"].startswith("https://commons.wikimedia.org/")


def test_database_refuses_unlicensed_or_foreign_images(db) -> None:  # type: ignore[no-untyped-def]
    import datetime as dt

    import sqlalchemy.exc

    from app.models import EventImage

    base = dict(
        event_id=SEED[0]["id"],
        position=9,
        file="File:X.jpg",
        page_url="https://commons.wikimedia.org/wiki/File:X.jpg",
        width=1,
        height=1,
        creator="A",
        credit="",
        licence="CC BY 4.0",
        licence_code="cc-by-4.0",
        share_alike=False,
        attribution_required=True,
        restrictions="",
        description="",
        retrieved=dt.datetime.now(dt.UTC),
    )
    for bad in (
        {
            "thumb_url": "https://example.com/x.jpg",
            "licence_url": "https://x",
            "public_domain": False,
        },
        {
            "thumb_url": "https://upload.wikimedia.org/x.jpg",
            "licence_url": None,
            "public_domain": False,
        },
    ):
        db.add(EventImage(**base, **bad))
        with pytest.raises(sqlalchemy.exc.IntegrityError):
            db.flush()
        db.rollback()
