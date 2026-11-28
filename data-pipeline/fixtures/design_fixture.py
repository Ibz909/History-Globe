"""Phase 2 DESIGN FIXTURE: a small set of real events for static layouts.

Facts come ONLY from Wikidata (CC0): title, Wikidata description, dates, coordinates, countries.
The `category` is our own editorial classification for the fixture (SPEC §6 categories).
No prose is written here; the UI shows labelled placeholders for summary/significance.

Usage (from data-pipeline/): uv run python -m fixtures.design_fixture
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path
from typing import Any

from wikidata.client import WikidataClient
from wikidata.time import parse_time

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "frontend" / "src" / "fixtures" / "designEvents.json"
EARTH = "http://www.wikidata.org/entity/Q2"

# QID -> fixture category (labels checked against wbsearchentities on 2026-11-28)
EVENTS: dict[str, str] = {
    "Q31900": "wars",  # Battle of Marathon
    "Q492415": "wars",  # Battle of Talas
    "Q83224": "wars",  # Battle of Hastings
    "Q302519": "wars",  # Battle of Adwa
    "Q46362": "politics",  # Congress of Vienna
    "Q160077": "empires",  # Fall of Constantinople
    "Q593267": "empires",  # Fall of Tenochtitlan
    "Q2035756": "science",  # solar eclipse of May 29, 1919
    "Q1398696": "inventions",  # Liverpool and Manchester Railway
    "Q273095": "art",  # Great Exhibition
    "Q4567715": "exploration",  # 1953 British Mount Everest Expedition
    "Q133331": "religion",  # First Council of Nicaea
    "Q2411998": "disasters",  # eruption of Mount Vesuvius in 79
    "Q191055": "disasters",  # 1755 Lisbon earthquake
    "Q201684": "economy",  # Wall Street crash of 1929
    "Q689128": "social",  # Haitian Revolution
    "Q239344": "social",  # Salt March
    "Q182524": "space",  # Vostok 1
}


def _values(entity: dict[str, Any], prop: str) -> list[dict[str, Any]]:
    """Claim datavalues, preferred rank first, deprecated dropped."""
    claims = [c for c in entity.get("claims", {}).get(prop, []) if c.get("rank") != "deprecated"]
    claims.sort(key=lambda c: 0 if c.get("rank") == "preferred" else 1)
    return [c["mainsnak"]["datavalue"]["value"] for c in claims if "datavalue" in c["mainsnak"]]


def _label(entity: dict[str, Any]) -> str | None:
    return entity.get("labels", {}).get("en", {}).get("value")


def _first_date(entity: dict[str, Any], *props: str) -> tuple[dict[str, Any] | None, int]:
    for prop in props:
        parsed = [d for v in _values(entity, prop) if (d := parse_time(v)) is not None]
        if parsed:
            return parsed[0].to_dict(), len({(d.year, d.month, d.day) for d in parsed})
    return None, 0


def _coords(entity: dict[str, Any]) -> list[dict[str, float]]:
    return [
        {"lng": v["longitude"], "lat": v["latitude"]}
        for v in _values(entity, "P625")
        if v.get("globe") == EARTH
    ]


def build_event(qid: str, entity: dict[str, Any], names: dict[str, str]) -> dict[str, Any]:
    # Start of a period first, then point in time, opening/launch, and inception last.
    start, start_variants = _first_date(entity, "P580", "P585", "P1619", "P619", "P571")
    end, _ = _first_date(entity, "P582")
    # Only the event's own coordinates. No fallback to a location item's point: for broad events
    # (a country, a colony) that would be falsely precise (SPEC §6). No coordinates -> unmapped.
    coords = _coords(entity)
    return {
        "id": qid,
        "wikidataId": qid,
        "title": _label(entity),
        "wikidataDescription": entity.get("descriptions", {}).get("en", {}).get("value"),
        "category": EVENTS[qid],
        "start": start,
        "end": end,
        # Wikidata holds several different values for the date -> show as disputed/uncertain.
        "dateDisputed": start_variants > 1,
        "locations": coords,
        "locationNames": [names[v["id"]] for v in _values(entity, "P276") if v["id"] in names],
        "modernCountries": [names[v["id"]] for v in _values(entity, "P17") if v["id"] in names],
        "sourceUrl": f"https://www.wikidata.org/wiki/{qid}",
    }


def main() -> int:
    with WikidataClient() as client:
        entities = client.entities(list(EVENTS))
        linked = {
            v["id"] for e in entities.values() for prop in ("P17", "P276") for v in _values(e, prop)
        }
        linked_entities = client.entities(sorted(linked), props="labels")
        names = {qid: label for qid, e in linked_entities.items() if (label := _label(e))}

    events = [build_event(qid, entities[qid], names) for qid in EVENTS]
    missing = [e["id"] for e in events if not e["title"] or not e["start"]]
    if missing:
        raise SystemExit(f"Missing title or date for {missing}; replace these QIDs")

    events.sort(
        key=lambda e: (e["start"]["year"], e["start"]["month"] or 0, e["start"]["day"] or 0)
    )
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(
            {
                "fixture": True,
                "notice": "Design fixture (Phase 2). Facts from Wikidata (CC0); categories are an "
                "editorial fixture classification; no summaries are written.",
                "licence": "CC0 1.0 (Wikidata)",
                "retrieved": dt.date.today().isoformat(),
                "events": events,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    for e in events:
        print(
            f"{e['id']:9} {e['start']['year']:>5} {e['start']['precision']:6} "
            f"{'DISPUTED ' if e['dateDisputed'] else ''}"
            f"{len(e['locations'])} loc  {e['title']}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
