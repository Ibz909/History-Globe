"""event reviews: cited prose (data/reviews/events.toml)

`summary` and `significance` become lists of sentences with their citations. Both columns were
always NULL before this revision, and the review file is the source of truth, so nothing is lost
in either direction.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-12 19:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PROSE = ("summary", "significance")


def upgrade() -> None:
    for name in PROSE:
        op.drop_column("events", name)
    for name in (*PROSE, "citations"):
        op.add_column(
            "events",
            sa.Column(name, postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'")),
        )
    op.add_column(
        "events", sa.Column("ai_drafted", sa.Boolean(), nullable=False, server_default=sa.false())
    )


def downgrade() -> None:
    op.drop_column("events", "ai_drafted")
    for name in (*PROSE, "citations"):
        op.drop_column("events", name)
    for name in PROSE:
        op.add_column("events", sa.Column(name, sa.Text(), nullable=True))
