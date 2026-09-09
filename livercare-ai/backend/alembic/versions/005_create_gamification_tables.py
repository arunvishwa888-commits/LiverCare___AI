"""Create xp_ledger and achievements tables

Revision ID: 005
Revises: 004
Create Date: 2024-01-05 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON, UUID

revision: str = "005"
down_revision: Union[str, None] = "004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. xp_ledger
    op.create_table(
        "xp_ledger",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("source", sa.String(100), nullable=False, server_default="plate_builder_game"),
        sa.Column("amount", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("details", JSON, nullable=False, server_default="{}"),
        sa.Column(
            "timestamp",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
            index=True,
        ),
    )

    # 2. achievements
    op.create_table(
        "achievements",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("badge_id", sa.String(100), nullable=False, index=True),
        sa.Column("badge_name", sa.String(255), nullable=False),
        sa.Column("badge_icon", sa.String(50), nullable=False, server_default="🏆"),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("category", sa.String(50), nullable=False, server_default="nutrition"),
        sa.Column(
            "earned_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )


def downgrade() -> None:
    op.drop_table("achievements")
    op.drop_table("xp_ledger")
