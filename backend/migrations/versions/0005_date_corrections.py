"""date corrections from the review file (data/reviews/events.toml)

`date_correction` records why an event's date differs from Wikidata's: the editor's note, its
citations and the imported date it replaced. NULL when the date is Wikidata's.

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-13 12:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("events", sa.Column("date_correction", postgresql.JSONB(), nullable=True))


def downgrade() -> None:
    op.drop_column("events", "date_correction")
