from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.food_log import FoodLogEntry
from app.models.patient import Patient
from app.models.user import User
from app.schemas.voice import (
    VoiceCommandRequest,
    VoiceCommandResponse,
    VoiceLanguageInfo,
)
from app.services.voice_service import (
    SUPPORTED_LANGUAGES,
    process_voice_query,
)

router = APIRouter(prefix="/voice", tags=["Voice AI (Multi-lingual)"])


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete registration first.",
        )
    return patient


@router.get("/languages", response_model=list[VoiceLanguageInfo])
async def get_supported_languages():
    """Get list of supported languages (English, Tamil, Hindi) and voice prompts."""
    return SUPPORTED_LANGUAGES


@router.post("/command", response_model=VoiceCommandResponse)
async def process_voice_command(
    body: VoiceCommandRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Process spoken voice input in English, Tamil, or Hindi.
    Answers liver health queries or executes voice meal logging directly.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}

    result = process_voice_query(body.transcript, body.language, patient_dict)

    # If action is meal logging, persist directly into FoodLogEntry database
    if result["action_type"] == "meal_logged" and result["action_data"]:
        meal_data = result["action_data"]
        entry = FoodLogEntry(
            patient_id=patient.id,
            meal_type=meal_data["meal_type"],
            input_method="voice",
            food_items=meal_data["food_items"],
            estimated_calories=meal_data["estimated_calories"],
            estimated_macros=meal_data["estimated_macros"],
            confidence=meal_data["confidence"],
            notes=meal_data["notes"],
        )
        db.add(entry)
        await db.flush()

    return result
