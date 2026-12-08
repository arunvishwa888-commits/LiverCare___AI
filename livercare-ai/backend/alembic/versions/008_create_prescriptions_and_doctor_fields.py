"""Create prescriptions, prescription_items, prescription_audit_logs tables and doctor fields

Revision ID: 008
Revises: 007
Create Date: 2026-09-15 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import UUID

revision: str = "008"
down_revision: Union[str, None] = "007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add doctor profile fields to users table
    op.add_column("users", sa.Column("qualification", sa.String(255), nullable=True))
    op.add_column("users", sa.Column("medical_registration_id", sa.String(100), nullable=True))

    # 2. Create prescriptions table
    op.create_table(
        "prescriptions",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("prescription_id", sa.String(50), unique=True, index=True, nullable=False),
        sa.Column(
            "patient_id",
            UUID(as_uuid=True),
            sa.ForeignKey("patients.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column(
            "doctor_id",
            UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("issued_date", sa.Date(), nullable=False),
        sa.Column("issued_time", sa.Time(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True, server_default=""),
        sa.Column("status", sa.String(20), nullable=False, server_default="active"),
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

    # 3. Create prescription_items table
    op.create_table(
        "prescription_items",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "prescription_id",
            UUID(as_uuid=True),
            sa.ForeignKey("prescriptions.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("drug_name", sa.String(255), nullable=False),
        sa.Column("strength", sa.String(100), nullable=False),
        sa.Column("dosage", sa.String(100), nullable=False),
        sa.Column("frequency", sa.String(100), nullable=False),
        sa.Column("duration", sa.String(100), nullable=False),
        sa.Column("timing", sa.String(255), nullable=False),
        sa.Column("instructions", sa.Text(), nullable=True, server_default=""),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )

    # 4. Create prescription_audit_logs table
    op.create_table(
        "prescription_audit_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "prescription_id",
            UUID(as_uuid=True),
            sa.ForeignKey("prescriptions.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column(
            "performed_by_id",
            UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("performed_by_name", sa.String(255), nullable=False),
        sa.Column("performed_by_role", sa.String(50), nullable=False),
        sa.Column("previous_status", sa.String(50), nullable=True),
        sa.Column("new_status", sa.String(50), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "timestamp",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("prescription_audit_logs")
    op.drop_table("prescription_items")
    op.drop_table("prescriptions")
    op.drop_column("users", "medical_registration_id")
    op.drop_column("users", "qualification")
