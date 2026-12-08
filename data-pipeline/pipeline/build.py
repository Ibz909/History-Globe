"""Build the seed dataset: manifest -> Wikidata (cached) -> normalised, validated records.

Stages (SPEC §9): acquire → store raw → normalise → dates → locations → categories → dedupe →
licence check → validate → output (data/seed/events.json + report). No prose is generated.

Usage (from data-pipeline/): uv run python -m pipeline.build [--refresh]
"""

from __future__ import annotations

import datetime as dt
import json
import re
import sys
import tomllib
from collections import Counter
from typing import Any

from pydantic import ValidationError

from pipeline.commons import ImageRecord, classify
from pipeline.geography import Geography, split_countries
from pipeline.paths import MANIFEST, NATURAL_EARTH_RAW, RAW_WIKIDATA, REFERENCE, SEED
from pipeline.report import write_report
from pipeline.schemas import CATEGORY_IDS, Event
from wikidata.client import WikidataClient
from wikidata.time import DateClaim, HistoricalDate, parse_time_claim

# Start-date properties in priority order: start of a period, point in time, official opening,
# spacecraft launch, first performance, publication (edicts, theses), service entry (e.g. a
# reactor's first criticality), inception (last: for structures it is construction start).
START_PROPS = ("P580", "P585", "P1619", "P619", "P1191", "P577", "P729", "P571")
RELATIONS = {"P361": "part_of", "P155": "follows", "P156": "followed_by", "P527": "has_part"}
LINKED_PROPS = ("P17", "P31", "P30", "P276", "P710", *RELATIONS)
EARTH = "http://www.wikidata.org/entity/Q2"


def statements(entity: dict[str, Any], prop: str) -> list[dict[str, Any]]:
    """Non-deprecated statements, preferred rank first."""
    claims = [c for c in entity.get("claims", {}).get(prop, []) if c.get("rank") != "deprecated"]
    return sorted(claims, key=lambda c: 0 if c.get("rank") == "preferred" else 1)


def item_values(entity: dict[str, Any], prop: str) -> list[dict[str, Any]]:
    return [
        c["mainsnak"]["datavalue"]["value"]
        for c in statements(entity, prop)
        if c["mainsnak"].get("snaktype") == "value"
        and c["mainsnak"]["datavalue"].get("type") == "wikibase-entityid"
    ]


def date_claims(entity: dict[str, Any], prop: str) -> list[DateClaim]:
    return [d for c in statements(entity, prop) if (d := parse_time_claim(c))]


def pick_dates(entity: dict[str, Any]) -> dict[str, Any] | None:
    """Start/end dates, variants, earliest/latest. None if the item has no usable date."""
    for prop in START_PROPS:
        claims = date_claims(entity, prop)
        if not claims:
            continue
        # Preferred-rank statements win; otherwise the earliest value (stable, not arbitrary).
        preferred = [c for c in claims if c.rank == "preferred"]
        chosen = preferred[0] if preferred else min(claims, key=lambda c: c.date.sort_key)
        variants: list[HistoricalDate] = []
        for c in claims:
            if all(c.date.sort_key != v.sort_key for v in variants):
                variants.append(c.date)
        ends = date_claims(entity, "P582") if prop == "P580" else []
        end = max((c.date for c in ends), key=lambda d: d.sort_key, default=None)
        return {
            "start": chosen.date,
            "end": end,
            "date_property": prop,
            "variants": variants,
            "earliest": chosen.earliest,
            "latest": chosen.latest,
        }
    return None


def image_file(entity: dict[str, Any]) -> str | None:
    """The event's Wikidata image (P18): a Commons file name, preferred rank first."""
    for c in statements(entity, "P18"):
        snak = c["mainsnak"]
        if snak.get("snaktype") == "value" and snak["datavalue"].get("type") == "string":
            return str(snak["datavalue"]["value"])
    return None


def coordinates(entity: dict[str, Any]) -> list[dict[str, float]]:
    points = []
    for c in statements(entity, "P625"):
        snak = c["mainsnak"]
        if snak.get("snaktype") != "value":
            continue
        v = snak["datavalue"]["value"]
        if v.get("globe") == EARTH:
            points.append({"lng": round(v["longitude"], 5), "lat": round(v["latitude"], 5)})
    return points


def _label(entity: dict[str, Any]) -> str | None:
    return entity.get("labels", {}).get("en", {}).get("value")


def _norm_title(text: str) -> str:
    return re.sub(r"[^\w]+", " ", text.casefold()).strip()


def load_manifest() -> list[dict[str, Any]]:
    return list(tomllib.loads(MANIFEST.read_text(encoding="utf-8"))["events"])


def load_category_classes() -> dict[str, str]:
    data = json.loads((REFERENCE / "category_classes.json").read_text(encoding="utf-8"))
    mapping = {c["qid"]: c["category"] for c in data["classes"]}
    unknown = set(mapping.values()) - set(CATEGORY_IDS)
    if unknown:
        raise SystemExit(f"category_classes.json uses unknown categories: {unknown}")
    return mapping


def periods() -> list[dict[str, Any]]:
    return list(json.loads((REFERENCE / "periods.json").read_text(encoding="utf-8"))["periods"])


def period_of(year: int, table: list[dict[str, Any]]) -> str:
    for p in table:
        if (p["start"] is None or year >= p["start"]) and (p["end"] is None or year < p["end"]):
            return str(p["id"])
    raise ValueError(f"no period for year {year}")


def build_record(
    entry: dict[str, Any],
    entity: dict[str, Any],
    retrieved: str,
    labels: dict[str, str],
    geo: Geography,
    class_map: dict[str, str],
    period_table: list[dict[str, Any]],
    places: dict[str, dict[str, Any]],
    image: ImageRecord | None = None,
) -> dict[str, Any]:
    qid = entry["qid"]
    dates = pick_dates(entity)
    if dates is None:
        raise ValueError("no usable date on Wikidata")

    points = coordinates(entity)
    modern, historical = split_countries(item_values(entity, "P17"), geo, labels)
    # The event's own point also tells us which modern country it lies in.
    for p in points:
        here = geo.country_at(p["lng"], p["lat"])
        if here and here not in modern:
            modern.append(here)
    p30 = [labels[v["id"]] for v in item_values(entity, "P30") if v["id"] in labels]
    place_countries = []
    for v in item_values(entity, "P276"):
        place = places.get(v["id"], {})
        for pt in coordinates(place):
            if found := geo.country_at(pt["lng"], pt["lat"]):
                place_countries.append(found)
        place_countries += [
            geo.by_wikidata[c["id"]]
            for c in item_values(place, "P17")
            if c["id"] in geo.by_wikidata
        ]
    continent = geo.continent_for(
        [(p["lng"], p["lat"]) for p in points], modern, p30, place_countries
    )
    instance_of = [
        {"qid": v["id"], "label": labels[v["id"]]}
        for v in item_values(entity, "P31")
        if v["id"] in labels
    ]
    suggested = sorted({class_map[c["qid"]] for c in instance_of if c["qid"] in class_map})

    related = [
        {"qid": v["id"], "label": labels[v["id"]], "relation": relation}
        for prop, relation in RELATIONS.items()
        for v in item_values(entity, prop)
        if v["id"] in labels
    ]
    sources = [
        {
            "kind": "wikidata",
            "url": f"https://www.wikidata.org/wiki/{entity['id']}",
            "licence": "CC0-1.0",
            "use": "facts",
            "retrieved": retrieved,
        }
    ]
    enwiki = entity.get("sitelinks", {}).get("enwiki", {}).get("title")
    if enwiki:
        sources.append(
            {
                "kind": "wikipedia",
                "url": "https://en.wikipedia.org/wiki/" + enwiki.replace(" ", "_"),
                "licence": "CC-BY-SA-4.0",
                "use": "reference link only",
            }
        )

    start: HistoricalDate = dates["start"]
    variants = dates["variants"]
    return {
        "id": qid,
        "wikidata_id": qid,
        "title": _label(entity) or entry["label"],
        "alt_names": [a["value"] for a in entity.get("aliases", {}).get("en", [])],
        "description": entity.get("descriptions", {}).get("en", {}).get("value"),
        "summary": None,
        "significance": None,
        "start": start.to_dict(),
        "end": dates["end"].to_dict() if dates["end"] else None,
        "date_property": dates["date_property"],
        "date_uncertain": len(variants) > 1,
        "date_variants": [d.to_dict() for d in variants] if len(variants) > 1 else [],
        "earliest": dates["earliest"].to_dict() if dates["earliest"] else None,
        "latest": dates["latest"].to_dict() if dates["latest"] else None,
        "category": entry["category"],
        "suggested_categories": suggested,
        "instance_of": instance_of,
        "locations": [{**p, "precision": "point", "source": "P625"} for p in points],
        "location_names": [
            labels[v["id"]] for v in item_values(entity, "P276") if v["id"] in labels
        ],
        "modern_countries": [{"id": c.id, "name": c.name, "wikidata": c.wikidata} for c in modern],
        "historical_context": historical,
        "continent": continent,
        "period": period_of(start.year, period_table),
        "participants": [
            {"qid": v["id"], "label": labels[v["id"]]}
            for v in item_values(entity, "P710")
            if v["id"] in labels
        ],
        "related": related,
        "content_notice": bool(entry.get("notice", False)),
        "images": [image.to_dict()] if image else [],
        "sources": sources,
        "licence": "CC0-1.0",
        "status": "imported",
        "retrieved": retrieved,
    }


def main(argv: list[str]) -> int:
    refresh = "--refresh" in argv
    manifest = load_manifest()
    class_map = load_category_classes()
    period_table = periods()
    geo = Geography.from_natural_earth(NATURAL_EARTH_RAW / "ne_10m_admin_0_countries.zip")

    with WikidataClient(RAW_WIKIDATA) as client:
        fetched = client.entities([e["qid"] for e in manifest], refresh=refresh)
        linked = sorted(
            {
                v["id"]
                for entity in fetched.entities.values()
                for prop in LINKED_PROPS
                for v in item_values(entity, prop)
            }
        )
        labels = client.labels(linked)
        # Location items (P276) in full: their coordinates/country classify the continent only.
        place_ids = sorted(
            {v["id"] for entity in fetched.entities.values() for v in item_values(entity, "P276")}
        )
        places = client.entities(place_ids, props="claims").entities
        # Images: Commons metadata for each event's P18 file, then the licence policy.
        files = {qid: f for qid, e in fetched.entities.items() if (f := image_file(e)) is not None}
        infos, info_retrieved = client.commons_imageinfo(sorted(set(files.values())))
        requests = client.requests
    images: dict[str, ImageRecord] = {}
    image_rejections: list[dict[str, str]] = []
    for qid, file in files.items():
        info = infos.get(file)
        verdict = classify(info, f"File:{file}", info_retrieved[file]) if info else "file not found"
        if isinstance(verdict, ImageRecord):
            images[qid] = verdict
        else:
            image_rejections.append({"qid": qid, "file": file, "reason": verdict})

    records: list[dict[str, Any]] = []
    rejected: list[dict[str, str]] = []
    seen_ids: dict[str, str] = {}
    seen_titles: dict[tuple[str, int], str] = {}
    duplicates: list[str] = []

    for entry in manifest:
        qid = entry["qid"]
        if qid in fetched.missing or qid not in fetched.entities:
            rejected.append({"qid": qid, "label": entry["label"], "reason": "missing on Wikidata"})
            continue
        entity = fetched.entities[qid]
        target = fetched.redirects.get(qid, qid)
        if target in seen_ids:
            duplicates.append(f"{qid} is the same item as {seen_ids[target]} (redirect)")
            continue
        try:
            raw = build_record(
                entry,
                entity,
                fetched.retrieved[qid],
                labels,
                geo,
                class_map,
                period_table,
                places,
                images.get(qid),
            )
            event = Event.model_validate(raw)
        except (ValueError, ValidationError) as exc:
            reason = str(exc).splitlines()[0]
            rejected.append({"qid": qid, "label": entry["label"], "reason": reason[:200]})
            continue
        seen_ids[target] = qid
        key = (_norm_title(event.title), event.start.year)
        if key in seen_titles:
            duplicates.append(f"{qid} has the same title and year as {seen_titles[key]}")
        seen_titles[key] = qid
        records.append(event.model_dump(mode="json"))

    records.sort(
        key=lambda r: (r["start"]["year"], r["start"]["month"] or 0, r["start"]["day"] or 0)
    )
    SEED.mkdir(parents=True, exist_ok=True)
    generated = dt.datetime.now(dt.UTC).replace(microsecond=0).isoformat()
    (SEED / "events.json").write_text(
        json.dumps(
            {
                "generated": generated,
                "notice": "Facts from Wikidata (CC0). Categories are editorial. No prose. "
                "Images: Wikimedia Commons, each with its own licence and attribution (see "
                "images[].licence). Status 'imported': nothing here is owner-verified.",
                "licence": "CC0-1.0",
                "events": records,
            },
            ensure_ascii=False,
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    write_report(
        SEED / "report.md",
        records,
        rejected,
        duplicates,
        fetched.redirects,
        generated,
        image_rejections,
        len(files),
    )

    print(f"{len(records)} events written, {len(rejected)} rejected, {len(duplicates)} duplicates")
    print(f"Wikidata requests this run: {requests}")
    print(Counter(r["continent"] for r in records))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
