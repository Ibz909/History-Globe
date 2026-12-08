"""Year conventions of the historical sources, converted to the project's astronomical years."""

from __future__ import annotations


def bce_signed_to_astronomical(year: int) -> int:
    """Signed year with no year zero (-1 = 1 BCE) -> astronomical (1 BCE = 0).

    Pleiades documents this convention ("There is no year zero"). Cliopatria's README says
    "negative for BCE"; its known dates follow it (Han from -206, Augustus from -27). Cliopatria
    also has a few rows that end at 0 right before rows starting at 1; 0 is kept as 1 BCE.
    """
    return year + 1 if year < 0 else year
