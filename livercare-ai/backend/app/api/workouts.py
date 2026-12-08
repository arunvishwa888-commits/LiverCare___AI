from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.patient import Patient
from app.models.user import User
from app.models.workout import WorkoutLog, WorkoutPlan
from app.schemas.workout import (
    DailyRoutineResponse,
    WorkoutLogCreate,
    WorkoutLogResponse,
    WorkoutPlanResponse,
)
from app.services.plan_integration_service import (
    enrich_workout_plan_with_care_level,
    get_care_level_context,
)
from app.services.workout_service import (
    generate_daily_routine,
    generate_weekly_workout_plan,
)

router = APIRouter(prefix="/workouts", tags=["Workout Planner & Daily Routine"])


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete profile registration first.",
        )
    return patient


@router.get("/plan", response_model=WorkoutPlanResponse)
async def get_or_generate_workout_plan(
    modality: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate or fetch current personalized weekly workout plan
    tailored to gym/home access, time, and clinical limitations.
    Supports optional modality override ("home" or "gym").
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    care_context = await get_care_level_context(patient, db)
    patient_dict["care_level"] = care_context.get("care_level", 1)
    patient_dict["care_context"] = care_context
    plan_data = generate_weekly_workout_plan(patient_dict, modality_override=modality)
    return enrich_workout_plan_with_care_level(plan_data, care_context)


@router.get("/daily-routine", response_model=DailyRoutineResponse)
async def get_daily_routine(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate an ordered 24-hour daily timeline merging wake, hydration,
    meals, medications, workout slot, and sleep schedules.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    routine_data = generate_daily_routine(patient_dict)
    return routine_data


@router.post("/log", response_model=WorkoutLogResponse, status_code=status.HTTP_201_CREATED)
async def log_workout_exercise(
    body: WorkoutLogCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log an exercise completion."""
    patient = await _get_patient(current_user, db)

    log_entry = WorkoutLog(
        patient_id=patient.id,
        date=body.date,
        day_of_week=body.day_of_week,
        exercise_name=body.exercise_name,
        category=body.category,
        duration_minutes=body.duration_minutes,
        sets=body.sets,
        reps=body.reps,
        completed=body.completed,
        perceived_exertion=body.perceived_exertion,
        notes=body.notes,
    )
    db.add(log_entry)
    await db.flush()
    await db.refresh(log_entry)
    return log_entry


@router.get("/logs", response_model=list[WorkoutLogResponse])
async def get_workout_logs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all workout exercise logs for patient."""
    patient = await _get_patient(current_user, db)
    result = await db.execute(
        select(WorkoutLog)
        .where(WorkoutLog.patient_id == patient.id)
        .order_by(WorkoutLog.created_at.desc())
    )
    return list(result.scalars().all())
