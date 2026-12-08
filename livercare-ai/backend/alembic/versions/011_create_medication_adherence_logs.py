"""Create medication_adherence_logs table

Revision ID: 011
Revises: 010
Create Date: 2026-09-16 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import UUID

revision: str = "011"
down_revision: Union[str, None] = "010"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "medication_adherence_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("patient_id", UUID(as_uuid=True), sa.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False),
        sa.Column("prescription_id", UUID(as_uuid=True), sa.ForeignKey("prescriptions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("prescription_item_id", UUID(as_uuid=True), sa.ForeignKey("prescription_items.id", ondelete="CASCADE"), nullable=False),
        sa.Column("dose_date", sa.Date(), nullable=False),
        sa.Column("slot", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="taken", nullable=False),
        sa.Column("taken_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("notes", sa.Text(), server_default="", nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("patient_id", "prescription_item_id", "dose_date", "slot", name="uq_patient_item_date_slot"),
    )
    op.create_index("ix_medication_adherence_logs_patient_id", "medication_adherence_logs", ["patient_id"])
    op.create_index("ix_medication_adherence_logs_prescription_id", "medication_adherence_logs", ["prescription_id"])
    op.create_index("ix_medication_adherence_logs_item_id", "medication_adherence_logs", ["prescription_item_id"])
    op.create_index("ix_medication_adherence_logs_dose_date", "medication_adherence_logs", ["dose_date"])


def downgrade() -> None:
    op.drop_index("ix_medication_adherence_logs_dose_date", table_name="medication_adherence_logs")
    op.drop_index("ix_medication_adherence_logs_item_id", table_name="medication_adherence_logs")
    op.drop_index("ix_medication_adherence_logs_prescription_id", table_name="medication_adherence_logs")
    op.drop_index("ix_medication_adherence_logs_patient_id", table_name="medication_adherence_logs")
    op.drop_table("medication_adherence_logs")
