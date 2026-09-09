import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FoodLogEntry(Base):
    """Log of meals/food items logged by the patient."""

    __tablename__ = "food_logs"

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

    patient = relationship("Patient", backref="food_logs")

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        index=True,
    )
    meal_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="breakfast",  # breakfast, lunch, dinner, snack
    )
    input_method: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="manual",  # text, voice, photo, manual
    )

    # Food items list e.g. [{"name": "Oatmeal with Almonds", "portion": "1 bowl", "calories": 250, "macros": {"carbs": 40, "protein": 8, "fat": 6, "fiber": 5}}]
    food_items: Mapped[list] = mapped_column(JSON, default=list)

    estimated_calories: Mapped[float] = mapped_column(Float, default=0.0)
    # Macros: {"carbs_g": 45, "protein_g": 15, "fat_g": 10, "fiber_g": 6}
    estimated_macros: Mapped[dict] = mapped_column(JSON, default=dict)

    image_url: Mapped[str] = mapped_column(String(500), nullable=True)
    confidence: Mapped[float] = mapped_column(Float, default=1.0)
    notes: Mapped[str] = mapped_column(Text, nullable=True, default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )

    def __repr__(self) -> str:
        return f"<FoodLogEntry {self.meal_type} ({self.timestamp})>"
