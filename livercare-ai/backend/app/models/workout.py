import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class WorkoutPlan(Base):
    """Generated weekly workout plan customized to patient limitations & fitness level."""

    __tablename__ = "workout_plans"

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

    patient = relationship("Patient", backref="workout_plans")

    week_start: Mapped[str] = mapped_column(String(50), nullable=False)
    # Plan JSON: {"monday": {"type": "Cardio & Mobility", "duration_mins": 30, "exercises": [...]}, ...}
    plan_json: Mapped[dict] = mapped_column(JSON, default=dict)
    explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    safety_notes: Mapped[str] = mapped_column(Text, nullable=True, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    def __repr__(self) -> str:
        return f"<WorkoutPlan {self.week_start} for Patient {self.patient_id}>"


class WorkoutLog(Base):
    """Daily log of completed workout exercises."""

    __tablename__ = "workout_logs"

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

    patient = relationship("Patient", backref="workout_logs")

    date: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    day_of_week: Mapped[str] = mapped_column(String(20), nullable=False)
    exercise_name: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="General")
    duration_minutes: Mapped[int] = mapped_column(Integer, default=15)
    sets: Mapped[int] = mapped_column(Integer, default=1)
    reps: Mapped[int] = mapped_column(Integer, default=1)
    completed: Mapped[bool] = mapped_column(Boolean, default=True)
    perceived_exertion: Mapped[int] = mapped_column(Integer, default=5)  # RPE 1-10
    notes: Mapped[str] = mapped_column(Text, nullable=True, default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    def __repr__(self) -> str:
        return f"<WorkoutLog {self.exercise_name} ({self.date})>"
