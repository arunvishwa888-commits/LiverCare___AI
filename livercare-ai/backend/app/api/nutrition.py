import os
import uuid
from datetime import datetime, timezone, date, timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.food_log import FoodLogEntry
from app.models.patient import Patient
from app.models.user import User
from app.schemas.nutrition import (
    FoodLogCreate,
    FoodLogResponse,
    FoodPhotoRecognitionResponse,
    MealPlanResponse,
)
from app.services.nutrition_service import (
    classify_food_photo,
    generate_daily_meal_plan,
    lookup_food_nutrition,
)

router = APIRouter(prefix="/nutrition", tags=["Personalized Nutrition & Food AI"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "food")
os.makedirs(UPLOAD_DIR, exist_ok=True)


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete profile registration first.",
        )
    return patient


@router.get("/lookup")
async def lookup_food(
    query: str = Query(..., min_length=1),
    portion: float = Query(1.0, ge=0.2, le=5.0),
):
    """Search nutritional database for food calorie and macro metrics."""
    try:
        return lookup_food_nutrition(query, portion)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/recognize-photo", response_model=FoodPhotoRecognitionResponse)
async def recognize_food_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Accept an uploaded food image, classify the dish, and estimate
    approximate calories & macros with uncertainty indicators.
    """
    await _get_patient(current_user, db)
    file_bytes = await file.read()
    try:
        return classify_food_photo(file.filename, file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/meal-plan", response_model=MealPlanResponse)
async def get_meal_plan(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate an explainable daily meal suggestion plan customized to the patient's
    dietary preferences, cuisine, and clinical liver score.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    return generate_daily_meal_plan(patient_dict)


@router.post("/log", response_model=FoodLogResponse, status_code=status.HTTP_201_CREATED)
async def log_food_entry(
    body: FoodLogCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log a meal entry (manual text or verified photo recognition)."""
    patient = await _get_patient(current_user, db)

    entry = FoodLogEntry(
        patient_id=patient.id,
        meal_type=body.meal_type,
        input_method=body.input_method,
        food_items=[item.model_dump() for item in body.food_items],
        estimated_calories=body.estimated_calories,
        estimated_macros=body.estimated_macros,
        image_url=body.image_url,
        confidence=body.confidence,
        notes=body.notes,
    )
    db.add(entry)
    await db.flush()
    await db.refresh(entry)
    return entry


@router.get("/logs/today", response_model=list[FoodLogResponse])
async def get_today_food_logs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all food entries logged today by the patient (UTC date)."""
    patient = await _get_patient(current_user, db)
    today_start = datetime.combine(date.today(), datetime.min.time(), tzinfo=timezone.utc)
    today_end = today_start + timedelta(days=1)
    result = await db.execute(
        select(FoodLogEntry)
        .where(
            and_(
                FoodLogEntry.patient_id == patient.id,
                FoodLogEntry.timestamp >= today_start,
                FoodLogEntry.timestamp < today_end,
            )
        )
        .order_by(FoodLogEntry.timestamp.desc())
    )
    return list(result.scalars().all())
