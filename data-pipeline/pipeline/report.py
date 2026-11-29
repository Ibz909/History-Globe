"""Coverage and quality report for the seed dataset (data/seed/report.md)."""

from __future__ import annotations

from collections import Counter
from pathlib import Path
from typing import Any

CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]
PERIODS = ["prehistory", "ancient", "medieval", "early-modern", "modern", "contemporary"]
CATEGORIES = [
    "wars",
    "politics",
    "empires",
    "science",
    "inventions",
    "exploration",
    "art",
    "religion",
    "disasters",
    "economy",
    "social",
    "space",
]


def _table(rows: list[str], cols: list[str], counts: Counter[tuple[str, str]]) -> list[str]:
    out = ["| | " + " | ".join(cols) + " | Total |", "|---" * (len(cols) + 2) + "|"]
    for r in rows:
        cells = [counts[(r, c)] for c in cols]
        out.append(
            f"| {r} | " + " | ".join(str(n) if n else "·" for n in cells) + f" | {sum(cells)} |"
        )
    totals = [sum(counts[(r, c)] for r in rows) for c in cols]
    out.append("| **Total** | " + " | ".join(str(n) for n in totals) + f" | {sum(totals)} |")
    return out


def coverage(records: list[dict[str, Any]]) -> dict[str, Any]:
    continent = Counter(r["continent"] or "unknown" for r in records)
    period = Counter(r["period"] for r in records)
    category = Counter(r["category"] for r in records)
    n = len(records) or 1
    return {
        "total": len(records),
        "continent": continent,
        "period": period,
        "category": category,
        "europe_share": continent["Europe"] / n,
        "missing_continents": [c for c in CONTINENTS if not continent[c]],
        "missing_periods": [p for p in PERIODS if not period[p]],
        "missing_categories": [c for c in CATEGORIES if not category[c]],
    }


def write_report(
    path: Path,
    records: list[dict[str, Any]],
    rejected: list[dict[str, str]],
    duplicates: list[str],
    redirects: dict[str, str],
    generated: str,
    image_rejections: list[dict[str, str]] | None = None,
    images_found: int = 0,
) -> None:
    image_rejections = image_rejections or []
    cov = coverage(records)
    cont_period: Counter[tuple[str, str]] = Counter(
        (r["continent"] or "unknown", r["period"]) for r in records
    )
    cont_cat: Counter[tuple[str, str]] = Counter(
        (r["continent"] or "unknown", r["category"]) for r in records
    )
    rows = (
        CONTINENTS
        + (["Antarctica"] if cov["continent"]["Antarctica"] else [])
        + (["unknown"] if cov["continent"]["unknown"] else [])
    )
    lines = [
        "# Seed dataset report",
        "",
        f"Generated {generated} by `uv run python -m pipeline.build`. Facts from Wikidata (CC0); "
        "categories are editorial; no prose. Every record has status `imported` "
        "(none is owner-verified).",
        "",
        "## Summary",
        f"- Events: **{cov['total']}** · rejected: {len(rejected)} · duplicates: {len(duplicates)}"
        f" · redirects followed: {len(redirects)}",
        f"- Europe share: **{cov['europe_share']:.0%}** (target ≤ 30%)",
        f"- Missing continents: {', '.join(cov['missing_continents']) or 'none'}",
        f"- Missing periods: {', '.join(cov['missing_periods']) or 'none'}",
        f"- Missing categories: {', '.join(cov['missing_categories']) or 'none'}",
        f"- Uncertain dates (several values on Wikidata): "
        f"{sum(r['date_uncertain'] for r in records)}",
        f"- Approximate dates (circa / coarse precision): "
        f"{sum(r['start']['approximate'] for r in records)}",
        f"- Without coordinates (unmapped): {sum(not r['locations'] for r in records)}",
        f"- With a content notice: {sum(r['content_notice'] for r in records)}",
        f"- Images: {sum(bool(r['images']) for r in records)} kept of {images_found} found on "
        f"Wikidata ({len(image_rejections)} rejected by the licence policy or missing); "
        f"{sum(1 for r in records for i in r['images'] if i['share_alike'])} are CC BY-SA",
        "",
        "## Continent by period",
        *_table(rows, PERIODS, cont_period),
        "",
        "## Continent by category",
        *_table(rows, CATEGORIES, cont_cat),
        "",
        "Periods are conventional and approximate (data/reference/periods.json). Continent comes "
        "from the event's own point (Natural Earth polygons), else its modern country, else "
        "Wikidata P30.",
        "",
    ]

    mismatch = [
        r
        for r in records
        if r["suggested_categories"] and r["category"] not in r["suggested_categories"]
    ]
    unmapped_classes = [r for r in records if not r["suggested_categories"]]
    lines += [
        "## Review lists",
        "",
        f"### Editorial category differs from the instance-of mapping ({len(mismatch)})",
        *[
            f"- {r['id']} {r['title']}: chose `{r['category']}`, mapping suggests "
            f"{', '.join(r['suggested_categories'])}"
            for r in mismatch
        ],
        "",
        f"### No instance-of class in the category mapping ({len(unmapped_classes)})",
        *[
            f"- {r['id']} {r['title']} "
            f"({', '.join(c['label'] for c in r['instance_of']) or 'no P31'})"
            for r in unmapped_classes
        ],
        "",
        f"### Uncertain dates ({sum(r['date_uncertain'] for r in records)})",
        *[
            f"- {r['id']} {r['title']}: {len(r['date_variants'])} values on Wikidata "
            f"({r['date_property']})"
            for r in records
            if r["date_uncertain"]
        ],
        "",
        f"### Unmapped (no coordinates on Wikidata) ({sum(not r['locations'] for r in records)})",
        *[f"- {r['id']} {r['title']}" for r in records if not r["locations"]],
        "",
        f"### Images not used ({len(image_rejections)})",
        *[f"- {x['qid']} `{x['file']}`: {x['reason']}" for x in image_rejections],
        "",
        f"### Rejected ({len(rejected)})",
        *[f"- {x['qid']} {x['label']}: {x['reason']}" for x in rejected],
        "",
        f"### Duplicates ({len(duplicates)})",
        *[f"- {d}" for d in duplicates],
        "",
        f"### Redirects followed ({len(redirects)})",
        *[f"- {a} → {b}" for a, b in redirects.items()],
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")
