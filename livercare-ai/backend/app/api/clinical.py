import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.food_log import FoodLogEntry
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.user import User
from app.models.workout import WorkoutLog
from app.services.clinical_report_service import generate_clinical_summary_report
from app.services.predictive_service import generate_predictive_trajectories
from app.services.risk_indicator import predict_risk
from app.services.scoring_service import compute_all_scores

router = APIRouter(prefix="/clinical", tags=["Predictive Analytics, Doctor & Caregiver Portals"])


async def _get_patient_bundle(user: User, db: AsyncSession):
    res = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = res.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")

    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    patient_dict["bmi"] = patient.bmi

    # Labs
    labs_res = await db.execute(
        select(LabReport).where(LabReport.patient_id == patient.id).order_by(LabReport.report_date.asc())
    )
    reports = list(labs_res.scalars().all())
    latest_labs = reports[-1].extracted_values if reports else {}

    # Trends
    trends = []
    if len(reports) >= 2:
        p_vals = reports[-2].extracted_values or {}
        c_vals = latest_labs
        for param in set(p_vals.keys()) | set(c_vals.keys()):
            p_f = p_vals.get(param, {}).get("value")
            c_f = c_vals.get(param, {}).get("value")
            try:
                if p_f is not None and c_f is not None:
                    delta = round(float(c_f) - float(p_f), 2)
                    trends.append({"parameter": param, "previous": float(p_f), "current": float(c_f), "delta": delta})
            except (ValueError, TypeError):
                pass

    return patient, patient_dict, latest_labs, trends


@router.get("/predictive-forecast")
async def get_predictive_forecast(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Phase 10: 90-Day time-series predictive trajectory model."""
    _, patient_dict, latest_labs, _ = await _get_patient_bundle(current_user, db)
    return generate_predictive_trajectories(patient_dict, latest_labs)


@router.get("/doctor-view")
async def get_doctor_dashboard_view(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Phase 11: Read-only aggregated clinical portal for physicians."""
    patient, patient_dict, latest_labs, trends = await _get_patient_bundle(current_user, db)
    scores = compute_all_scores(patient_dict, latest_labs, trends)
    risk = predict_risk(patient_dict, latest_labs)

    # Recent adherence logs
    food_res = await db.execute(
        select(FoodLogEntry).where(FoodLogEntry.patient_id == patient.id).order_by(FoodLogEntry.timestamp.desc()).limit(5)
    )
    workout_res = await db.execute(
        select(WorkoutLog).where(WorkoutLog.patient_id == patient.id).order_by(WorkoutLog.created_at.desc()).limit(5)
    )

    return {
        "patient_summary": patient_dict,
        "latest_labs": latest_labs,
        "biomarker_trends": trends,
        "clinical_scores": scores,
        "ai_risk_indicator": risk,
        "recent_food_logs": list(food_res.scalars().all()),
        "recent_workout_logs": list(workout_res.scalars().all()),
        "access_granted": True,
    }


@router.get("/caregiver-view")
async def get_caregiver_dashboard_view(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Phase 11: Simplified daily routine monitoring portal for family & caregivers."""
    patient, patient_dict, latest_labs, trends = await _get_patient_bundle(current_user, db)
    scores = compute_all_scores(patient_dict, latest_labs, trends)

    # Today's logs
    food_res = await db.execute(
        select(FoodLogEntry).where(FoodLogEntry.patient_id == patient.id).order_by(FoodLogEntry.timestamp.desc()).limit(3)
    )

    return {
        "patient_name": patient.name,
        "today_adherence": {
            "water_intake_goal": f"{patient.water_intake_l} L",
            "sleep_goal": f"{patient.sleep_hours} hrs",
            "medications_scheduled": patient.current_medications or "None",
            "overall_wellness_score": scores.get("overall_progress", {}).get("score", 75),
        },
        "recent_meals": list(food_res.scalars().all()),
        "emergency_contact": patient.emergency_contact or "Not listed",
    }


@router.get("/report")
async def get_clinical_report(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Phase 12: Comprehensive structured medical report export."""
    _, patient_dict, latest_labs, trends = await _get_patient_bundle(current_user, db)
    scores = compute_all_scores(patient_dict, latest_labs, trends)
    risk = predict_risk(patient_dict, latest_labs)

    return generate_clinical_summary_report(patient_dict, latest_labs, scores, risk, trends)
