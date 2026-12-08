"""Create medicine_categories and medicines tables

Revision ID: 009
Revises: 008
Create Date: 2026-09-16 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON, UUID

revision: str = "009"
down_revision: Union[str, None] = "008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create medicine_categories table
    op.create_table(
        "medicine_categories",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("category_id", sa.String(100), unique=True, index=True, nullable=False),
        sa.Column("name", sa.String(150), unique=True, nullable=False),
        sa.Column("description", sa.Text(), nullable=True, server_default=""),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )

    # 2. Create medicines table
    op.create_table(
        "medicines",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("medicine_id", sa.String(100), unique=True, index=True, nullable=False),
        sa.Column("name", sa.String(255), index=True, nullable=False),
        sa.Column("generic_name", sa.String(255), index=True, nullable=False),
        sa.Column("brand_name", sa.String(255), nullable=True, server_default=""),
        sa.Column(
            "category_id",
            UUID(as_uuid=True),
            sa.ForeignKey("medicine_categories.id", ondelete="SET NULL"),
            nullable=True,
            index=True,
        ),
        sa.Column("category", sa.String(150), index=True, nullable=False),
        sa.Column("therapeutic_class", sa.String(255), nullable=False),
        sa.Column("indications", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("available_dosages", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("common_frequencies", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("default_duration_options", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("route", sa.String(100), nullable=False, server_default="Oral"),
        sa.Column("form", sa.String(100), nullable=False, server_default="Tablet"),
        sa.Column("liver_relevance", sa.String(100), index=True, nullable=False),
        sa.Column("requires_lab_monitoring", sa.Boolean(), index=True, nullable=False, server_default="false"),
        sa.Column("monitoring_parameters", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("contraindications", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("warnings", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("interaction_groups", JSON, nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("is_development_data", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column(
            "data_notice",
            sa.String(255),
            nullable=False,
            server_default="'DEMO / DEVELOPMENT DATA — not a validated clinical formulary'",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("medicines")
    op.drop_table("medicine_categories")
