from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class ExerciseItem(BaseModel):
    name: str
    reps_or_time: str
    category: str
    image_url: Optional[str] = None
    spoken_explanation: Optional[dict[str, str]] = None
    instructions: Optional[dict[str, str]] = None
    why_included: Optional[dict[str, str]] = None


class WorkoutPlanResponse(BaseModel):
    id: Optional[UUID] = None
    patient_id: Optional[UUID] = None
    fitness_level: str
    modality: str
    available_minutes_per_day: int
    safety_notes: str
    explanation: str
    weekly_schedule: dict
    care_level_context: Optional[dict] = None


class WorkoutLogCreate(BaseModel):
    date: str
    day_of_week: str
    exercise_name: str
    category: str = "General"
    duration_minutes: int = 15
    sets: int = 1
    reps: int = 1
    completed: bool = True
    perceived_exertion: int = Field(5, ge=1, le=10)
    notes: Optional[str] = ""


class WorkoutLogResponse(BaseModel):
    id: UUID
    patient_id: UUID
    date: str
    day_of_week: str
    exercise_name: str
    category: str
    duration_minutes: int
    sets: int
    reps: int
    completed: bool
    perceived_exertion: int
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class RoutineTimelineItem(BaseModel):
    time: str
    type: str
    title: str
    description: str
    icon: str
    completed: bool = False


class DailyRoutineResponse(BaseModel):
    date_today: str
    hydration_target_liters: float
    sleep_target_hours: float
    timeline: list[RoutineTimelineItem]
