import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Patient(Base):
    """Patient medical and lifestyle profile."""

    __tablename__ = "patients"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )

    # Relationship to User
    user = relationship("User", backref="patient_profile")

    # Personal Information
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[str] = mapped_column(String(50), nullable=False)
    height_cm: Mapped[float] = mapped_column(Float, nullable=False)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    blood_group: Mapped[str] = mapped_column(String(10), nullable=True, default="")
    occupation: Mapped[str] = mapped_column(String(255), nullable=True, default="")
    preferred_language: Mapped[str] = mapped_column(String(50), nullable=False, default="English")
    emergency_contact: Mapped[str] = mapped_column(String(255), nullable=True, default="")

    # Medical History
    existing_liver_disease: Mapped[bool] = mapped_column(Boolean, default=False)
    disease_type: Mapped[str] = mapped_column(String(255), nullable=True, default="")
    diagnosis_date: Mapped[str] = mapped_column(String(100), nullable=True, default="")
    diabetes_status: Mapped[str] = mapped_column(String(100), nullable=True, default="None")
    bp_history: Mapped[str] = mapped_column(String(100), nullable=True, default="Normal")
    cholesterol_history: Mapped[str] = mapped_column(String(100), nullable=True, default="Normal")
    family_history: Mapped[str] = mapped_column(Text, nullable=True, default="")
    previous_surgeries: Mapped[str] = mapped_column(Text, nullable=True, default="")
    current_medications: Mapped[str] = mapped_column(Text, nullable=True, default="")
    allergies: Mapped[str] = mapped_column(Text, nullable=True, default="")
    other_conditions: Mapped[str] = mapped_column(Text, nullable=True, default="")
    doctor_restrictions: Mapped[str] = mapped_column(Text, nullable=True, default="")

    # Lifestyle Habits
    alcohol_consumption: Mapped[str] = mapped_column(String(100), nullable=False, default="None")
    smoking_status: Mapped[str] = mapped_column(String(100), nullable=False, default="Non-Smoker")
    water_intake_l: Mapped[float] = mapped_column(Float, nullable=False, default=2.0)
    sleep_hours: Mapped[float] = mapped_column(Float, nullable=False, default=7.0)
    sleep_quality: Mapped[str] = mapped_column(String(50), nullable=False, default="Good")
    daily_activity_level: Mapped[str] = mapped_column(String(100), nullable=False, default="Moderate")
    exercise_frequency: Mapped[str] = mapped_column(String(100), nullable=False, default="3-4 times/week")
    stress_level: Mapped[str] = mapped_column(String(50), nullable=False, default="Moderate")
    sedentary_hours: Mapped[float] = mapped_column(Float, nullable=False, default=6.0)

    # Food Preferences
    diet_type: Mapped[str] = mapped_column(String(100), nullable=False, default="Non-Vegetarian")
    cuisine_preference: Mapped[str] = mapped_column(String(255), nullable=True, default="Indian")
    food_allergies: Mapped[str] = mapped_column(Text, nullable=True, default="")
    food_dislikes: Mapped[str] = mapped_column(Text, nullable=True, default="")
    typical_breakfast: Mapped[str] = mapped_column(Text, nullable=True, default="")
    typical_lunch: Mapped[str] = mapped_column(Text, nullable=True, default="")
    typical_dinner: Mapped[str] = mapped_column(Text, nullable=True, default="")
    snack_habits: Mapped[str] = mapped_column(Text, nullable=True, default="")
    sugary_drink_frequency: Mapped[str] = mapped_column(String(100), nullable=False, default="Rarely")
    fried_food_frequency: Mapped[str] = mapped_column(String(100), nullable=False, default="Rarely")
    budget_preference: Mapped[str] = mapped_column(String(50), nullable=False, default="Moderate")

    # Fitness Details
    fitness_level: Mapped[str] = mapped_column(String(50), nullable=False, default="Intermediate")
    gym_access: Mapped[bool] = mapped_column(Boolean, default=False)
    home_workout_only: Mapped[bool] = mapped_column(Boolean, default=True)
    available_minutes_per_day: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    home_equipment: Mapped[str] = mapped_column(Text, nullable=True, default="None / Bodyweight")
    exercise_limitations: Mapped[str] = mapped_column(Text, nullable=True, default="")

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
    )

    @property
    def bmi(self) -> float:
        """Calculate BMI automatically from height and weight."""
        if self.height_cm and self.height_cm > 0:
            height_m = self.height_cm / 100.0
            return round(self.weight_kg / (height_m * height_m), 1)
        return 0.0

    def __repr__(self) -> str:
        return f"<Patient {self.name} (User ID: {self.user_id})>"
