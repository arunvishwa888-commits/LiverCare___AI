from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import datetime
import urllib.parse
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.voice_config import get_voice_config_summary
from app.models.food_log import FoodLogEntry
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.user import User
from app.schemas.voice import (
    TTSRequest,
    VoiceCommandRequest,
    VoiceCommandResponse,
    VoiceConfigResponse,
    VoiceLanguageInfo,
)
from app.services.nutrition_service import generate_daily_meal_plan
from app.services.risk_indicator import predict_risk
from app.services.scoring_service import compute_all_scores
from app.services.stage_assessment_service import get_latest_assessment
from app.services.tts_service import generate_speech_audio
from app.services.voice_service import (
    SUPPORTED_LANGUAGES,
    process_voice_query,
)
from app.services.workout_service import generate_weekly_workout_plan

router = APIRouter(prefix="/voice", tags=["Voice AI (Multi-lingual)"])


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        patient = Patient(
            user_id=user.id,
            name=user.full_name or "Patient",
            age=35,
            gender="Other",
            height_cm=170.0,
            weight_kg=70.0,
        )
        db.add(patient)
        await db.commit()
        await db.refresh(patient)
    return patient


@router.get("/languages", response_model=list[VoiceLanguageInfo])
async def get_supported_languages():
    """Get list of supported languages (English, Tamil, Hindi) and voice prompts."""
    return SUPPORTED_LANGUAGES


@router.get("/config", response_model=VoiceConfigResponse)
async def get_voice_configuration():
    """
    Get centralized Voice AI configuration, including active provider,
    supported languages, and available high-definition neural voices.
    """
    return get_voice_config_summary()


@router.get("/tts")
async def stream_tts_audio_get(
    text: str = Query(..., min_length=1, description="Text to synthesize to speech"),
    language: str = Query("en", description="Language code: en, ta, or hi"),
    voice: Optional[str] = Query(None, description="Neural voice identifier"),
    rate: Optional[str] = Query(None, description="Speed variation, e.g. +0%, -10%, +15%"),
    pitch: Optional[str] = Query(None, description="Pitch variation, e.g. +0Hz"),
):
    """
    Synthesize and stream studio-quality 24kHz neural speech audio (MP3).
    Allows direct HTML5 <audio> streaming.
    """
    try:
        audio_bytes = await generate_speech_audio(
            text=text,
            language=language,
            voice=voice,
            rate=rate,
            pitch=pitch,
        )
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "Content-Type": "audio/mpeg",
                "Accept-Ranges": "bytes",
                "Content-Length": str(len(audio_bytes)),
                "Cache-Control": "public, max-age=86400",
            },
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Speech synthesis error: {str(exc)}",
        )


@router.post("/tts")
async def generate_tts_audio_post(body: TTSRequest):
    """
    POST endpoint to synthesize speech audio for longer texts or structured payloads.
    """
    try:
        audio_bytes = await generate_speech_audio(
            text=body.text,
            language=body.language,
            voice=body.voice,
            rate=body.rate,
            pitch=body.pitch,
        )
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "Content-Type": "audio/mpeg",
                "Accept-Ranges": "bytes",
                "Content-Length": str(len(audio_bytes)),
                "Cache-Control": "public, max-age=86400",
            },
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Speech synthesis error: {str(exc)}",
        )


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
    patient_dict["bmi"] = patient.bmi

    # Fetch all lab reports to compute trends and health scores
    labs_res = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.report_date.asc())
    )
    reports = list(labs_res.scalars().all())
    latest_report = reports[-1] if reports else None
    latest_labs = latest_report.extracted_values if latest_report else {}

    trends = []
    if len(reports) >= 2:
        prev_report = reports[-2]
        prev_vals = prev_report.extracted_values or {}
        curr_vals = latest_labs
        all_params = set(prev_vals.keys()) | set(curr_vals.keys())
        for param in all_params:
            prev_v = prev_vals.get(param, {}).get("value")
            curr_v = curr_vals.get(param, {}).get("value")
            try:
                p_f = float(prev_v) if prev_v is not None else None
                c_f = float(curr_v) if curr_v is not None else None
                if p_f is not None and c_f is not None:
                    delta = round(c_f - p_f, 2)
                    direction = "increased" if delta > 0 else ("decreased" if delta < 0 else "unchanged")
                    trends.append(
                        {
                            "parameter": param,
                            "previous_value": p_f,
                            "current_value": c_f,
                            "delta": delta,
                            "direction": direction,
                        }
                    )
            except (ValueError, TypeError):
                continue

    scores = compute_all_scores(patient_dict, latest_labs, trends)
    risk = predict_risk(patient_dict, latest_labs)

    # Optional clinical stage context
    stage_info = None
    try:
        stage_assessment = await get_latest_assessment(patient.id, db)
        if stage_assessment:
            stage_info = {
                "fibrosis_stage": stage_assessment.fibrosis_stage,
                "care_level": stage_assessment.care_level,
                "fib4_score": stage_assessment.fib4_score,
                "apri_score": stage_assessment.apri_score,
            }
    except Exception:
        pass

    # Today's personalized workout
    today_workout = None
    try:
        workout_plan = generate_weekly_workout_plan(patient_dict)
        day_name = datetime.datetime.now().strftime("%A").lower()
        today_workout = workout_plan.get("weekly_schedule", {}).get(day_name)
    except Exception:
        pass

    # Today's personalized meal recommendations
    meal_plan = None
    try:
        meal_plan = generate_daily_meal_plan(patient_dict, latest_labs)
    except Exception:
        pass

    clinical_context = {
        "scores": scores,
        "risk": risk,
        "stage": stage_info,
        "today_workout": today_workout,
        "meal_plan": meal_plan,
    }

    result = process_voice_query(
        transcript=body.transcript,
        lang=body.language,
        patient=patient_dict,
        latest_labs=latest_labs,
        clinical_context=clinical_context,
    )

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

    # Generate direct neural audio streaming URL
    if result.get("answer_text"):
        query_str = urllib.parse.urlencode({
            "text": result["answer_text"],
            "language": body.language,
        })
        result["audio_url"] = f"/api/voice/tts?{query_str}"

    return result
