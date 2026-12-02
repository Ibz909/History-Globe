"""Manifest resolution: label search hits that name a place, game or work are never picked."""

from manifest.resolve import pick


def hit(qid: str, label: str, description: str) -> dict[str, str]:
    return {"id": qid, "label": label, "description": description}


def test_places_with_an_event_name_are_not_picked() -> None:
    # Real search hits from 8a (2026-11-29): the town and the city came first.
    assert pick([hit("Q922668", "Mir", "urban-type settlement in Belarus")], "Mir") is None
    woodstock = [
        hit("Q991162", "Woodstock", "city in McHenry County, Illinois, United States"),
        hit("Q164815", "Woodstock Festival", "1969 music festival in New York, United States"),
    ]
    assert pick(woodstock, "Woodstock") is None
    assert pick(woodstock, "Woodstock Festival") == woodstock[1]


def test_settlement_wording_inside_an_event_description_is_allowed() -> None:
    fleet = hit(
        "Q1419429",
        "First Fleet",
        "11 ships that left Great Britain to found the penal colony that became the first "
        "European settlement in Australia",
    )
    assert pick([fleet], "First Fleet") == fleet


def test_media_hits_are_skipped() -> None:
    game = hit("Q1", "Battle of Britain", "1987 video game")
    battle = hit("Q154720", "Battle of Britain", "1940 air campaign of World War II")
    assert pick([game, battle], "Battle of Britain") == battle
