"""Extend prescriptions with safety tracking and prescription_items with structured fields

Revision ID: 010
Revises: 009
Create Date: 2026-09-16 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON

revision: str = "010"
down_revision: Union[str, None] = "009"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Extend prescriptions table
    op.add_column(
        "prescriptions",
        sa.Column(
            "safety_override_acknowledged",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.add_column(
        "prescriptions",
        sa.Column("safety_override_reason", sa.Text(), server_default="", nullable=True),
    )
    op.add_column(
        "prescriptions",
        sa.Column("safety_check_results", JSON, nullable=True),
    )
    op.add_column(
        "prescriptions",
        sa.Column("signed_at", sa.DateTime(timezone=True), nullable=True),
    )

    # 2. Extend prescription_items table
    op.add_column(
        "prescription_items",
        sa.Column("medicine_id", sa.String(50), nullable=True),
    )
    op.create_index(
        "ix_prescription_items_medicine_id",
        "prescription_items",
        ["medicine_id"],
    )
    op.add_column(
        "prescription_items",
        sa.Column("generic_name", sa.String(255), server_default="", nullable=True),
    )
    op.add_column(
        "prescription_items",
        sa.Column("route", sa.String(50), server_default="Oral", nullable=True),
    )
    op.add_column(
        "prescription_items",
        sa.Column("form", sa.String(50), server_default="Tablet", nullable=True),
    )
    op.add_column(
        "prescription_items",
        sa.Column("meal_timing", sa.String(100), server_default="After food", nullable=True),
    )
    op.add_column(
        "prescription_items",
        sa.Column(
            "standardized_instructions",
            JSON,
            server_default=sa.text("'[]'::json"),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_column("prescription_items", "standardized_instructions")
    op.drop_column("prescription_items", "meal_timing")
    op.drop_column("prescription_items", "form")
    op.drop_column("prescription_items", "route")
    op.drop_column("prescription_items", "generic_name")
    op.drop_index("ix_prescription_items_medicine_id", table_name="prescription_items")
    op.drop_column("prescription_items", "medicine_id")

    op.drop_column("prescriptions", "signed_at")
    op.drop_column("prescriptions", "safety_check_results")
    op.drop_column("prescriptions", "safety_override_reason")
    op.drop_column("prescriptions", "safety_override_acknowledged")
