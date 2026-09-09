"""Create food_logs, workout_plans, and workout_logs tables

Revision ID: 004
Revises: 003
Create Date: 2024-01-04 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON, UUID

revision: str = "004"
down_revision: Union[str, None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. food_logs
    op.create_table(
        "food_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column(
            "timestamp",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
            index=True,
        ),
        sa.Column("meal_type", sa.String(50), nullable=False, server_default="breakfast"),
        sa.Column("input_method", sa.String(50), nullable=False, server_default="manual"),
        sa.Column("food_items", JSON, nullable=False, server_default="[]"),
        sa.Column("estimated_calories", sa.Float(), nullable=False, server_default="0.0"),
        sa.Column("estimated_macros", JSON, nullable=False, server_default="{}"),
        sa.Column("image_url", sa.String(500), nullable=True),
        sa.Column("confidence", sa.Float(), nullable=False, server_default="1.0"),
        sa.Column("notes", sa.Text(), nullable=True, server_default=""),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # 2. workout_plans
    op.create_table(
        "workout_plans",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("week_start", sa.String(50), nullable=False),
        sa.Column("plan_json", JSON, nullable=False, server_default="{}"),
        sa.Column("explanation", sa.Text(), nullable=False, server_default=""),
        sa.Column("safety_notes", sa.Text(), nullable=True, server_default=""),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # 3. workout_logs
    op.create_table(
        "workout_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("date", sa.String(50), nullable=False, index=True),
        sa.Column("day_of_week", sa.String(20), nullable=False),
        sa.Column("exercise_name", sa.String(255), nullable=False),
        sa.Column("category", sa.String(50), nullable=False, server_default="General"),
        sa.Column("duration_minutes", sa.Integer(), nullable=False, server_default="15"),
        sa.Column("sets", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("reps", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("perceived_exertion", sa.Integer(), nullable=False, server_default="5"),
        sa.Column("notes", sa.Text(), nullable=True, server_default=""),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )


def downgrade() -> None:
    op.drop_table("workout_logs")
    op.drop_table("workout_plans")
    op.drop_table("food_logs")
