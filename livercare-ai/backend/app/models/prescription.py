import uuid
from datetime import date, datetime, time, timezone

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, String, Text, Time, text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Prescription(Base):
    """Formal clinical prescription record issued by an authenticated physician."""

    __tablename__ = "prescriptions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    prescription_id: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    doctor_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    issued_date: Mapped[date] = mapped_column(Date, nullable=False)
    issued_time: Mapped[time] = mapped_column(Time, nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=True, default="")
    status: Mapped[str] = mapped_column(
        String(20),
        default="active",
        nullable=False,
    )  # draft, active, completed, discontinued, cancelled, expired

    # Safety Engine Evaluation & Override Tracking (Section 15)
    safety_override_acknowledged: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )
    safety_override_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default="",
    )
    safety_check_results: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
        default=None,
    )
    signed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
    )

    # Relationships
    patient = relationship("Patient", backref="prescriptions")
    doctor = relationship("User", foreign_keys=[doctor_id], backref="issued_prescriptions")
    items = relationship(
        "PrescriptionItem",
        back_populates="prescription",
        cascade="all, delete-orphan",
        order_by="PrescriptionItem.created_at",
    )
    audit_logs = relationship(
        "PrescriptionAuditLog",
        back_populates="prescription",
        cascade="all, delete-orphan",
        order_by="PrescriptionAuditLog.timestamp.desc()",
    )

    def __repr__(self) -> str:
        return f"<Prescription {self.prescription_id} ({self.status})>"


class PrescriptionItem(Base):
    """Specific prescribed medication line item."""

    __tablename__ = "prescription_items"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    prescription_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("prescriptions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    # Medicine Library linking
    medicine_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    drug_name: Mapped[str] = mapped_column(String(255), nullable=False)
    generic_name: Mapped[str | None] = mapped_column(String(255), nullable=True, default="")
    route: Mapped[str | None] = mapped_column(String(50), nullable=True, default="Oral")
    form: Mapped[str | None] = mapped_column(String(50), nullable=True, default="Tablet")
    strength: Mapped[str] = mapped_column(String(100), nullable=False)
    dosage: Mapped[str] = mapped_column(String(100), nullable=False)
    frequency: Mapped[str] = mapped_column(String(100), nullable=False)
    duration: Mapped[str] = mapped_column(String(100), nullable=False)
    timing: Mapped[str] = mapped_column(String(255), nullable=False)
    meal_timing: Mapped[str | None] = mapped_column(String(100), nullable=True, default="After food")
    standardized_instructions: Mapped[list | None] = mapped_column(JSON, nullable=True, default=list)
    instructions: Mapped[str] = mapped_column(Text, nullable=True, default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    # Relationship
    prescription = relationship("Prescription", back_populates="items")

    def __repr__(self) -> str:
        return f"<PrescriptionItem {self.drug_name} {self.strength}>"


class PrescriptionAuditLog(Base):
    """Immutable audit trail for prescription creation and lifecycle changes."""

    __tablename__ = "prescription_audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    prescription_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("prescriptions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    performed_by_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    performed_by_name: Mapped[str] = mapped_column(String(255), nullable=False)
    performed_by_role: Mapped[str] = mapped_column(String(50), nullable=False)
    previous_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    new_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    # Relationship
    prescription = relationship("Prescription", back_populates="audit_logs")

    def __repr__(self) -> str:
        return f"<PrescriptionAuditLog {self.action} on {self.prescription_id}>"


class MedicationAdherenceLog(Base):
    """Daily medication adherence check-in logged by the patient."""

    __tablename__ = "medication_adherence_logs"

    __table_args__ = (
        UniqueConstraint("patient_id", "prescription_item_id", "dose_date", "slot", name="uq_patient_item_date_slot"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    prescription_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("prescriptions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    prescription_item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("prescription_items.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    dose_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    slot: Mapped[str] = mapped_column(String(20), nullable=False)  # morning, afternoon, night
    status: Mapped[str] = mapped_column(String(20), default="taken", nullable=False)  # taken, missed, skipped
    taken_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True, default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    # Relationships
    patient = relationship("Patient", backref="adherence_logs")
    prescription = relationship("Prescription", backref="adherence_logs")
    prescription_item = relationship("PrescriptionItem", backref="adherence_logs")

    def __repr__(self) -> str:
        return f"<MedicationAdherenceLog {self.dose_date} {self.slot} {self.status}>"

