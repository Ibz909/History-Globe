"""Static export for the GitHub Pages site (Phase 11a, ADR-042).

Runs the real API in-process against the seeded database and writes its answers as JSON files, so
the published site needs no server. The same settings decide what is visible
(`HG_VISIBLE_STATUSES`; CLAUDE.md: verified only, except the owner-approved preview).

    uv run python -m app.export [out dir]        # default: frontend/public/data
    uv run python -m app.export --parity <file>  # API answers for the browser-filter tests

Files: metadata, categories, events (every visible summary plus its countries and search text, so
the browser can filter), points (GeoJSON), countries (with search text), collections, credits, and
one file per event (`events/<id>.json`) and per collection (`collections/<slug>.json`).
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.config import ROOT, settings
from app.database import SessionLocal
from app.main import app
from app.models import Country, Event, EventCountry

DEFAULT_OUT = ROOT / "frontend" / "public" / "data"
PAGE = 200

# Filter and search cases the browser must answer exactly as the API does (frontend parity test).
EVENT_CASES: list[dict[str, Any]] = [
    {},
    {"from": -499, "to": 0},
    {"from": 0, "to": 0},
    {"from": 1066, "to": 1066},
    {"to": -3000},
    {"from": 1900},
    {"category": ["wars"]},
    {"category": ["science", "arts"]},
    {"continent": "Africa"},
    {"continent": "Asia", "from": 1000, "to": 1500},
    {"country": "EGY"},
    {"country": "CHN", "category": ["wars"]},
    {"country": "FRA", "from": 1789, "to": 1815},
    {"q": "battle"},
    {"q": "Hastings"},
    {"q": "rome"},
    {"q": "revolution", "continent": "Europe"},
    {"q": "great wall"},
    {"q": "siege of"},
    {"q": "Constantinople"},
    {"q": "earthquak"},
    {"q": "Marathon"},
]
SEARCH_CASES = ["rome", "egypt", "hastings", "france", "germny", "battle", "uk", "ming", "x"]


def _json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def _ok(client: TestClient, path: str, **params: Any) -> Any:
    response = client.get(f"/api/v1{path}", params=params)
    if response.status_code != 200:
        raise RuntimeError(f"{path} {params} → {response.status_code}: {response.text[:200]}")
    return response.json()


def _all(client: TestClient, path: str, **params: Any) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    while True:
        page = _ok(client, path, **params, limit=PAGE, offset=len(items))
        items += page["items"]
        if len(items) >= page["total"] or not page["items"]:
            return items


def _extras(
    factory: sessionmaker[Session],
) -> tuple[dict[str, list[str]], dict[str, str], dict[str, str]]:
    """What the browser needs beyond the API's summaries: countries and search text."""
    with factory() as session:
        countries: dict[str, list[str]] = {}
        for event_id, country_id in session.execute(
            select(EventCountry.event_id, EventCountry.country_id).order_by(
                EventCountry.event_id, EventCountry.country_id
            )
        ):
            countries.setdefault(event_id, []).append(country_id)
        event_text = {i: t for i, t in session.execute(select(Event.id, Event.search_text))}
        country_text = {i: t for i, t in session.execute(select(Country.id, Country.search_text))}
    return countries, event_text, country_text


def export(out: Path, factory: sessionmaker[Session] = SessionLocal) -> dict[str, int]:
    """`factory` must reach the database the API serves (tests override both)."""
    client = TestClient(app)
    countries, event_text, country_text = _extras(factory)
    if out.exists():
        shutil.rmtree(out)

    events = _all(client, "/events")
    for e in events:
        e["countries"] = countries.get(e["id"], [])
        e["search_text"] = event_text[e["id"]]
    _json(out / "events.json", events)
    _json(out / "points.json", _ok(client, "/events/geojson"))
    for e in events:
        detail = _ok(client, f"/events/{e['id']}")
        detail["related"] = _ok(client, f"/events/{e['id']}/related")
        _json(out / "events" / f"{e['id']}.json", detail)

    country_list = _ok(client, "/countries")
    for c in country_list:
        c["search_text"] = country_text[c["id"]]
    _json(out / "countries.json", country_list)

    collections = _ok(client, "/collections")
    _json(out / "collections.json", collections)
    for c in collections:
        _json(out / "collections" / f"{c['slug']}.json", _ok(client, f"/collections/{c['slug']}"))

    _json(out / "metadata.json", _ok(client, "/metadata"))
    _json(out / "categories.json", _ok(client, "/categories"))
    _json(out / "credits.json", _ok(client, "/credits"))
    return {"events": len(events), "collections": len(collections), "countries": len(country_list)}


def parity(target: Path) -> None:
    """The API's answers for EVENT_CASES and SEARCH_CASES, plus the inputs the browser filters."""
    client = TestClient(app)
    countries, event_text, country_text = _extras(SessionLocal)
    events = _all(client, "/events")
    inputs = [
        {
            "id": e["id"],
            "title": e["title"],
            "category": e["category"],
            "continent": e["continent"],
            "start": {"year": e["start"]["year"]},
            "end": {"year": e["end"]["year"]} if e["end"] else None,
            "countries": countries.get(e["id"], []),
            "search_text": event_text[e["id"]],
        }
        for e in events
    ]
    country_list = [
        {"id": c["id"], "name": c["name"], "search_text": country_text[c["id"]]}
        for c in _ok(client, "/countries")
    ]
    cases = [
        {"params": p, "ids": [e["id"] for e in _all(client, "/events", **p)]} for p in EVENT_CASES
    ]
    searches = []
    for q in SEARCH_CASES:
        r = _ok(client, "/search", q=q)
        searches.append(
            {
                "q": q,
                "countries": [c["id"] for c in r["countries"]],
                "events": [e["id"] for e in r["events"]],
            }
        )
    _json(
        target,
        {
            "notice": "Generated by `python -m app.export --parity` from the seeded database.",
            "events": inputs,
            "countries": country_list,
            "cases": cases,
            "searches": searches,
        },
    )


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--parity"]:
        parity(Path(args[1]))
        print(f"wrote {args[1]}")
    else:
        out = Path(args[0]) if args else DEFAULT_OUT
        counts = export(out)
        shown = ", ".join(settings.visible_statuses)
        print(f"wrote {out}: {counts} (statuses shown: {shown})")
