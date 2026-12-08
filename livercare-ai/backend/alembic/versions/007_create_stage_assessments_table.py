"""Create patient_stage_assessments table

Revision ID: 007
Revises: 006
Create Date: 2026-09-13 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON, UUID

revision: str = "007"
down_revision: Union[str, None] = "006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "patient_stage_assessments",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column(
            "assessment_date",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
            index=True,
        ),
        sa.Column("disease_state", sa.String(255), nullable=False),
        sa.Column("steatosis_status", sa.String(50), nullable=False),
        sa.Column("fibrosis_risk", sa.String(50), nullable=False),
        sa.Column("confirmed_fibrosis_stage", sa.String(50), nullable=True),
        sa.Column("fib4_score", sa.Float(), nullable=True),
        sa.Column("apri_score", sa.Float(), nullable=True),
        sa.Column("care_level", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("previous_care_level", sa.Integer(), nullable=True),
        sa.Column("stage_changed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("plan_update_required", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("assessment_confidence", sa.Float(), nullable=False, server_default="0.85"),
        sa.Column("assessment_limitations", sa.Text(), nullable=False, server_default=""),
        sa.Column("clinical_review_required", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("contributing_factors", JSON, nullable=False, server_default="[]"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
            index=True,
        ),
    )


def downgrade() -> None:
    op.drop_table("patient_stage_assessments")
