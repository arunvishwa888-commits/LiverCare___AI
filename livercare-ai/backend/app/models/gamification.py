import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class XPLedger(Base):
    """Ledger tracking XP earned from games and wellness achievements."""

    __tablename__ = "xp_ledger"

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

    patient = relationship("Patient", backref="xp_transactions")

    source: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="plate_builder_game",
    )
    amount: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    details: Mapped[dict] = mapped_column(JSON, default=dict)

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        index=True,
    )

    def __repr__(self) -> str:
        return f"<XPLedger +{self.amount} XP from {self.source}>"


class Achievement(Base):
    """Badges and trophies earned by the patient."""

    __tablename__ = "achievements"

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

    patient = relationship("Patient", backref="achievements")

    badge_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    badge_name: Mapped[str] = mapped_column(String(255), nullable=False)
    badge_icon: Mapped[str] = mapped_column(String(50), nullable=False, default="🏆")
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="nutrition")

    earned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    def __repr__(self) -> str:
        return f"<Achievement {self.badge_name} for Patient {self.patient_id}>"
