import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PatientStageAssessment(Base):
    """
    Patient stage assessment record.
    Tracks disease state, steatosis status, fibrosis risk, confirmed stage,
    clinical non-invasive scores (FIB-4, APRI), application care level,
    assessment confidence, and clinical review recommendations.
    """

    __tablename__ = "patient_stage_assessments"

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

    # Relationship to Patient
    patient = relationship("Patient", backref="stage_assessments")

    # Assessment timestamp
    assessment_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        nullable=False,
    )

    # Distinct Clinical Outputs
    disease_state: Mapped[str] = mapped_column(String(255), nullable=False)
    steatosis_status: Mapped[str] = mapped_column(String(50), nullable=False)
    fibrosis_risk: Mapped[str] = mapped_column(String(50), nullable=False)
    confirmed_fibrosis_stage: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, default=None)

    # Validated Non-Invasive Clinical Risk Scores
    fib4_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True, default=None)
    apri_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True, default=None)

    # Application Care Level Workflow (LEVEL 0 to LEVEL 4)
    care_level: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    previous_care_level: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, default=None)

    # Dynamic Transition & Plan Triggers
    stage_changed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    plan_update_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Confidence, Limitations & Clinical Review Flag
    assessment_confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.85)
    assessment_limitations: Mapped[str] = mapped_column(Text, nullable=False, default="")
    clinical_review_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Human-readable contributing factors for "Why am I in this care level?"
    contributing_factors: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        nullable=False,
    )
