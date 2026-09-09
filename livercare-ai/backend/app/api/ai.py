from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.user import User
from app.schemas.ai import (
    FullHealthProfileResponse,
    HealthScoresResponse,
    RiskPredictionResponse,
)
from app.services.risk_indicator import predict_risk
from app.services.scoring_service import compute_all_scores

router = APIRouter(prefix="/ai", tags=["AI Health Profile & Risk"])


async def _get_patient_and_labs(
    current_user: User, db: AsyncSession
) -> tuple[dict, dict, list[dict]]:
    """Helper to load patient profile, latest lab values, and trends."""
    result = await db.execute(
        select(Patient).where(Patient.user_id == current_user.id)
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Please complete profile registration.",
        )

    # Convert patient to dict
    patient_dict = {
        column.name: getattr(patient, column.name)
        for column in patient.__table__.columns
    }
    patient_dict["bmi"] = patient.bmi

    # Fetch lab reports
    labs_result = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.report_date.asc())
    )
    reports = list(labs_result.scalars().all())

    latest_labs: dict = {}
    trends: list[dict] = []

    if reports:
        latest_report = reports[-1]
        latest_labs = latest_report.extracted_values or {}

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
                    direction = "unchanged"
                    if delta > 0:
                        direction = "increased"
                    elif delta < 0:
                        direction = "decreased"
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

    return patient_dict, latest_labs, trends


@router.get("/health-profile", response_model=HealthScoresResponse)
async def get_health_scores(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Compute and return all 9 explainable health scores (0-100)
    based on patient profile and latest lab data.
    """
    patient_dict, latest_labs, trends = await _get_patient_and_labs(
        current_user, db
    )
    scores = compute_all_scores(patient_dict, latest_labs, trends)
    return scores


@router.get("/risk-indicator", response_model=RiskPredictionResponse)
async def get_risk_indicator(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Predict explainable liver health risk category (Low/Moderate/Elevated),
    confidence score, and top contributing feature importances.
    """
    patient_dict, latest_labs, _ = await _get_patient_and_labs(current_user, db)
    risk_output = predict_risk(patient_dict, latest_labs)
    return risk_output


@router.get("/overview", response_model=FullHealthProfileResponse)
async def get_full_ai_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get aggregated health scores and risk indicator in one call."""
    patient_dict, latest_labs, trends = await _get_patient_and_labs(
        current_user, db
    )
    scores = compute_all_scores(patient_dict, latest_labs, trends)
    risk_output = predict_risk(patient_dict, latest_labs)
    return {"scores": scores, "risk": risk_output}
