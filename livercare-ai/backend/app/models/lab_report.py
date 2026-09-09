import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LabReport(Base):
    """Uploaded lab report with OCR-extracted structured values."""

    __tablename__ = "lab_reports"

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

    patient = relationship("Patient", backref="lab_reports")

    report_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="blood",
    )
    report_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )
    source_file_url: Mapped[str] = mapped_column(String(500), nullable=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=True)

    # OCR-extracted key/value pairs: {"ALT": {"value": 72, "unit": "U/L", "confidence": 0.92}, ...}
    extracted_values: Mapped[dict] = mapped_column(JSON, default=dict)

    # Overall extraction confidence 0.0 - 1.0
    extraction_confidence: Mapped[float] = mapped_column(Float, default=0.0)

    # Raw OCR text for debugging / re-parsing
    raw_text: Mapped[str] = mapped_column(Text, nullable=True, default="")

    notes: Mapped[str] = mapped_column(Text, nullable=True, default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    def __repr__(self) -> str:
        return f"<LabReport {self.report_type} ({self.report_date})>"
