"""
Stage & Care-Level Engine API Endpoints.

Provides:
- POST /api/stage/assess/{patient_id}
- GET  /api/stage/current/{patient_id}
- GET  /api/stage/history/{patient_id}
- GET  /api/stage/scores/{patient_id}
- POST /api/stage/reassess/{patient_id}
"""

import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.patient import Patient
from app.models.user import User
from app.schemas.stage import (
    ReassessResponse,
    StageAssessmentResponse,
    StageHistoryResponse,
    StageScoresResponse,
)
from app.services.fibrosis_score_service import (
    calculate_apri,
    calculate_ast_alt_ratio,
    calculate_fib4,
    interpret_apri,
    interpret_fib4,
)
from app.services.plan_integration_service import get_care_level_context
from app.services.stage_assessment_service import (
    assess_patient_stage,
    format_assessment_response,
    get_assessment_history,
    get_latest_assessment,
    get_patient_biomarkers,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/stage", tags=["Liver Stage & Care-Level Engine"])


async def _resolve_patient(patient_id: UUID, current_user: User, db: AsyncSession) -> Patient:
    """Helper to verify patient exists and is accessible by current user."""
    result = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with id '{patient_id}' not found.",
        )
    # Check access: patient owner or doctor/admin
    if patient.user_id != current_user.id and current_user.role not in ["doctor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this patient profile.",
        )
    return patient


@router.post("/assess/{patient_id}", response_model=StageAssessmentResponse)
async def run_stage_assessment(
    patient_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Run a full clinical assessment on the patient's existing data,
    evaluating steatosis, calculating FIB-4 and APRI, and classifying Care Level.
    """
    patient = await _resolve_patient(patient_id, current_user, db)
    assessment = await assess_patient_stage(patient, db)
    await db.commit()
    return format_assessment_response(assessment)


@router.get("/current/{patient_id}", response_model=StageAssessmentResponse)
async def get_current_stage(
    patient_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the patient's current (latest) stage assessment and Care Level.
    If no assessment exists yet, runs an initial assessment automatically.
    """
    patient = await _resolve_patient(patient_id, current_user, db)
    assessment = await get_latest_assessment(patient.id, db)
    if not assessment:
        assessment = await assess_patient_stage(patient, db)
        await db.commit()
    return format_assessment_response(assessment)


@router.get("/history/{patient_id}", response_model=StageHistoryResponse)
async def get_stage_history(
    patient_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get dated historical stage assessments for the dashboard care-level timeline.
    """
    patient = await _resolve_patient(patient_id, current_user, db)
    return await get_assessment_history(patient.id, db)


@router.get("/scores/{patient_id}", response_model=StageScoresResponse)
async def get_fibrosis_scores(
    patient_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Calculate and interpret non-invasive FIB-4 and APRI scores using
    the patient's age and latest extracted laboratory transaminases and platelets.
    """
    patient = await _resolve_patient(patient_id, current_user, db)
    biomarkers = await get_patient_biomarkers(patient, db)

    ast = biomarkers.get("ast")
    alt = biomarkers.get("alt")
    platelets = biomarkers.get("platelet_count")

    fib4 = calculate_fib4(patient.age, ast, alt, platelets) if (ast and alt and platelets) else None
    apri = calculate_apri(ast, platelets, gender=patient.gender) if (ast and platelets) else None
    ast_alt_ratio = calculate_ast_alt_ratio(ast, alt) if (ast and alt) else None

    fib4_risk = "Unknown"
    fib4_interp = None
    if fib4 is not None:
        fib4_interp = interpret_fib4(fib4, patient.age)
        fib4_risk = fib4_interp["risk"]

    apri_risk = "Unknown"
    apri_interp = None
    if apri is not None:
        apri_interp = interpret_apri(apri)
        apri_risk = apri_interp["risk"]

    return StageScoresResponse(
        patient_id=patient.id,
        age=patient.age,
        ast=ast,
        alt=alt,
        platelet_count=platelets,
        fib4_score=fib4,
        fib4_risk=fib4_risk,
        fib4_interpretation=fib4_interp,
        apri_score=apri,
        apri_risk=apri_risk,
        apri_interpretation=apri_interp,
        ast_alt_ratio=ast_alt_ratio,
        lab_date=biomarkers.get("report_date"),
    )


@router.post("/reassess/{patient_id}", response_model=ReassessResponse)
async def reassess_stage(
    patient_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Re-evaluate stage and care level after new data (e.g. lab report or weight) is added.
    Compares current level against previous level to flag stage changes and plan updates.
    """
    patient = await _resolve_patient(patient_id, current_user, db)
    new_assessment = await assess_patient_stage(patient, db)
    await db.commit()

    stage_changed = new_assessment.stage_changed
    plan_update_required = new_assessment.plan_update_required

    # Synchronize care level context with plan integration
    await get_care_level_context(patient, db)

    if stage_changed:
        msg = (
            f"Care level transitioned: Level {new_assessment.previous_care_level} → "
            f"Level {new_assessment.care_level}. Personalized diet and exercise plans flagged for update."
        )
    else:
        msg = f"Care level maintained at Level {new_assessment.care_level}. Current personalized care plan remains active."

    return ReassessResponse(
        assessment=format_assessment_response(new_assessment),
        stage_changed=stage_changed,
        plan_update_required=plan_update_required,
        diet_updated=True,
        workout_updated=True,
        message=msg,
    )
