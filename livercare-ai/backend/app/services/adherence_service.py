import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.prescription import (
    MedicationAdherenceLog,
    Prescription,
    PrescriptionAuditLog,
    PrescriptionItem,
)
from app.models.stage_assessment import PatientStageAssessment
from app.models.user import User
from app.schemas.prescription import (
    DoctorPatientFullChart,
    DoctorPatientSummary,
    DoctorPracticeOverview,
    PatientAdherenceStats,
    PrescriptionResponse,
    TodayDoseItem,
)
from app.services.stage_assessment_service import CARE_LEVEL_METADATA


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _extract_slots_from_timing(timing_str: str) -> list[str]:
    """Extract which daily dose slots ('morning', 'afternoon', 'night') are scheduled."""
    t_lower = (timing_str or "").lower()
    slots = []
    if "morning" in t_lower:
        slots.append("morning")
    if "afternoon" in t_lower:
        slots.append("afternoon")
    if "night" in t_lower or "bedtime" in t_lower:
        slots.append("night")

    if not slots:
        # Default to once daily morning if no slot keyword found
        slots.append("morning")
    return slots


async def log_dose(
    patient_id: uuid.UUID,
    item_id: uuid.UUID,
    slot: str,
    dose_date: date | None,
    status: str,
    notes: str | None,
    current_user: User,
    db: AsyncSession,
) -> MedicationAdherenceLog:
    """Log a single dose as taken, missed, or skipped. Upserts if already logged today for this slot."""
    target_date = dose_date or datetime.now(timezone.utc).date()
    slot_clean = slot.strip().lower()
    if slot_clean not in {"morning", "afternoon", "night"}:
        slot_clean = "morning"

    # Find prescription item and verify it belongs to this patient
    item_res = await db.execute(
        select(PrescriptionItem)
        .join(Prescription, PrescriptionItem.prescription_id == Prescription.id)
        .where(
            PrescriptionItem.id == item_id,
            Prescription.patient_id == patient_id,
            Prescription.status == "active",
        )
    )
    item = item_res.scalar_one_or_none()
    if not item:
        raise ValueError("Active prescribed medication item not found for this patient.")

    # Check existing log
    log_res = await db.execute(
        select(MedicationAdherenceLog).where(
            MedicationAdherenceLog.patient_id == patient_id,
            MedicationAdherenceLog.prescription_item_id == item_id,
            MedicationAdherenceLog.dose_date == target_date,
            MedicationAdherenceLog.slot == slot_clean,
        )
    )
    existing_log = log_res.scalar_one_or_none()

    if existing_log:
        existing_log.status = status
        existing_log.taken_at = _utcnow()
        if notes:
            existing_log.notes = notes
        adherence_log = existing_log
    else:
        adherence_log = MedicationAdherenceLog(
            patient_id=patient_id,
            prescription_id=item.prescription_id,
            prescription_item_id=item.id,
            dose_date=target_date,
            slot=slot_clean,
            status=status,
            taken_at=_utcnow(),
            notes=notes or "",
        )
        db.add(adherence_log)

    # Record in PrescriptionAuditLog for immutable clinical tracing
    audit_entry = PrescriptionAuditLog(
        prescription_id=item.prescription_id,
        action="dose_logged",
        performed_by_id=current_user.id,
        performed_by_name=current_user.full_name,
        performed_by_role=current_user.role,
        notes=f"Patient logged dose ({slot_clean}) as '{status}' for {item.drug_name} {item.strength} on {target_date}",
    )
    db.add(audit_entry)

    await db.commit()
    await db.refresh(adherence_log)
    return adherence_log


async def get_today_doses(
    patient_id: uuid.UUID,
    db: AsyncSession,
) -> list[TodayDoseItem]:
    """Retrieve all scheduled medication doses for today across all active prescriptions."""
    today = datetime.now(timezone.utc).date()

    # Find active prescriptions for patient
    rx_res = await db.execute(
        select(Prescription)
        .where(Prescription.patient_id == patient_id, Prescription.status == "active")
        .order_by(Prescription.issued_date.desc())
    )
    prescriptions = list(rx_res.scalars().all())

    # Get today's logs
    logs_res = await db.execute(
        select(MedicationAdherenceLog).where(
            MedicationAdherenceLog.patient_id == patient_id,
            MedicationAdherenceLog.dose_date == today,
        )
    )
    logs = list(logs_res.scalars().all())
    log_map: dict[tuple[uuid.UUID, str], MedicationAdherenceLog] = {
        (l.prescription_item_id, l.slot): l for l in logs
    }

    result: list[TodayDoseItem] = []

    for rx in prescriptions:
        # Load items
        items_res = await db.execute(
            select(PrescriptionItem)
            .where(PrescriptionItem.prescription_id == rx.id)
            .order_by(PrescriptionItem.created_at)
        )
        items = list(items_res.scalars().all())

        for it in items:
            slots = _extract_slots_from_timing(it.timing)
            for sl in slots:
                log_entry = log_map.get((it.id, sl))
                is_taken = bool(log_entry and log_entry.status == "taken")

                result.append(
                    TodayDoseItem(
                        prescription_id=rx.id,
                        prescription_item_id=it.id,
                        drug_name=it.drug_name,
                        generic_name=it.generic_name or "",
                        strength=it.strength,
                        dosage=it.dosage,
                        frequency=it.frequency,
                        form=it.form or "Tablet",
                        route=it.route or "Oral",
                        meal_timing=it.meal_timing or "After food",
                        slot=sl,
                        is_scheduled=True,
                        is_taken=is_taken,
                        log_id=log_entry.id if log_entry else None,
                        taken_at=log_entry.taken_at if log_entry else None,
                        instructions=it.instructions or "",
                        standardized_instructions=it.standardized_instructions or [],
                    )
                )

    return result


async def calculate_patient_adherence_rate(
    patient_id: uuid.UUID,
    days: int,
    db: AsyncSession,
) -> tuple[int, int, float]:
    """
    Calculate scheduled doses, taken doses, and adherence percentage over the last `days` days.
    Returns (scheduled_count, taken_count, percentage).
    """
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)

    # 1. Fetch active prescriptions
    rx_res = await db.execute(
        select(Prescription)
        .where(Prescription.patient_id == patient_id, Prescription.status == "active")
    )
    prescriptions = list(rx_res.scalars().all())
    if not prescriptions:
        return 0, 0, 100.0  # No active medication -> 100% adherence / no missed doses

    # Count daily expected doses per item
    daily_expected_slots = 0
    for rx in prescriptions:
        items_res = await db.execute(
            select(PrescriptionItem).where(PrescriptionItem.prescription_id == rx.id)
        )
        for it in items_res.scalars().all():
            slots = _extract_slots_from_timing(it.timing)
            daily_expected_slots += len(slots)

    total_scheduled = daily_expected_slots * days
    if total_scheduled == 0:
        return 0, 0, 100.0

    # 2. Count taken doses logged in date range
    logs_res = await db.execute(
        select(func.count(MedicationAdherenceLog.id)).where(
            MedicationAdherenceLog.patient_id == patient_id,
            MedicationAdherenceLog.dose_date >= start_date,
            MedicationAdherenceLog.dose_date <= today,
            MedicationAdherenceLog.status == "taken",
        )
    )
    taken_count = logs_res.scalar() or 0

    rate = round(min(100.0, (taken_count / total_scheduled) * 100.0), 1)
    return total_scheduled, taken_count, rate


async def get_patient_adherence_stats(
    patient_id: uuid.UUID,
    db: AsyncSession,
) -> PatientAdherenceStats:
    """Compute 7-day and 30-day adherence statistics and current streak."""
    sched_7, taken_7, rate_7 = await calculate_patient_adherence_rate(patient_id, 7, db)
    sched_30, taken_30, rate_30 = await calculate_patient_adherence_rate(patient_id, 30, db)

    # Calculate streak (consecutive days with at least 1 dose taken)
    today = datetime.now(timezone.utc).date()
    streak = 0
    for d in range(30):
        check_date = today - timedelta(days=d)
        cnt_res = await db.execute(
            select(func.count(MedicationAdherenceLog.id)).where(
                MedicationAdherenceLog.patient_id == patient_id,
                MedicationAdherenceLog.dose_date == check_date,
                MedicationAdherenceLog.status == "taken",
            )
        )
        day_taken = cnt_res.scalar() or 0
        if day_taken > 0:
            streak += 1
        elif d > 0:  # Allow today to still be in progress
            break

    return PatientAdherenceStats(
        patient_id=patient_id,
        total_doses_scheduled_7d=sched_7,
        total_doses_taken_7d=taken_7,
        adherence_rate_7d=rate_7,
        total_doses_scheduled_30d=sched_30,
        total_doses_taken_30d=taken_30,
        adherence_rate_30d=rate_30,
        current_streak_days=streak,
    )


async def get_practice_overview(db: AsyncSession) -> DoctorPracticeOverview:
    """Section 3: Aggregate practice overview cards and distribution across all patients."""
    patients_res = await db.execute(select(Patient).order_by(Patient.name))
    patients = list(patients_res.scalars().all())

    total_patients = len(patients)

    # Active prescriptions
    active_rx_res = await db.execute(
        select(func.count(Prescription.id)).where(Prescription.status == "active")
    )
    active_prescriptions = active_rx_res.scalar() or 0

    high_risk_count = 0
    total_adherence_sum = 0.0
    adherence_counts = {"< 50%": 0, "50-79%": 0, "80-100%": 0}
    care_level_dist = {
        "Level 1: Steatosis": 0,
        "Level 2: MASLD Early": 0,
        "Level 3: Steatohepatitis": 0,
        "Level 4: Cirrhosis": 0,
    }

    for p in patients:
        # Check care level
        stage_res = await db.execute(
            select(PatientStageAssessment)
            .where(PatientStageAssessment.patient_id == p.id)
            .order_by(PatientStageAssessment.assessment_date.desc())
            .limit(1)
        )
        stage = stage_res.scalar_one_or_none()
        care_lvl = stage.care_level if stage else 1

        if care_lvl >= 3:
            high_risk_count += 1

        if care_lvl == 1:
            care_level_dist["Level 1: Steatosis"] += 1
        elif care_lvl == 2:
            care_level_dist["Level 2: MASLD Early"] += 1
        elif care_lvl == 3:
            care_level_dist["Level 3: Steatohepatitis"] += 1
        elif care_lvl >= 4:
            care_level_dist["Level 4: Cirrhosis"] += 1

        # Real adherence
        _, _, rate = await calculate_patient_adherence_rate(p.id, 7, db)
        total_adherence_sum += rate

        if rate < 50:
            adherence_counts["< 50%"] += 1
        elif rate < 80:
            adherence_counts["50-79%"] += 1
        else:
            adherence_counts["80-100%"] += 1

    avg_adherence = round(total_adherence_sum / max(1, total_patients), 1)

    return DoctorPracticeOverview(
        total_patients=total_patients,
        active_prescriptions=active_prescriptions,
        high_risk_patients_count=high_risk_count,
        average_adherence_rate=avg_adherence,
        care_level_distribution=care_level_dist,
        adherence_distribution=adherence_counts,
    )


async def get_doctor_patient_full_chart(
    patient_id: uuid.UUID,
    db: AsyncSession,
) -> DoctorPatientFullChart:
    """Sections 5, 6, 7: Fetch complete patient chart bundle for doctor portal."""
    # 1. Patient
    p_res = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = p_res.scalar_one_or_none()
    if not patient:
        raise ValueError("Patient not found")

    # 2. Stage Assessment & Care Level
    stage_res = await db.execute(
        select(PatientStageAssessment)
        .where(PatientStageAssessment.patient_id == patient_id)
        .order_by(PatientStageAssessment.assessment_date.desc())
        .limit(1)
    )
    latest_stage = stage_res.scalar_one_or_none()
    care_lvl = latest_stage.care_level if latest_stage else 1
    care_title = CARE_LEVEL_METADATA.get(care_lvl, {}).get("title", f"Care Level {care_lvl}")

    stage_dict = None
    if latest_stage:
        stage_dict = {
            "care_level": latest_stage.care_level,
            "care_level_title": care_title,
            "disease_state": latest_stage.disease_state,
            "steatosis_status": latest_stage.steatosis_status,
            "fibrosis_risk": latest_stage.fibrosis_risk,
            "confirmed_fibrosis_stage": latest_stage.confirmed_fibrosis_stage,
            "fib4_score": latest_stage.fib4_score,
            "apri_score": latest_stage.apri_score,
            "assessment_confidence": latest_stage.assessment_confidence,
            "assessment_limitations": latest_stage.assessment_limitations,
            "clinical_review_required": latest_stage.clinical_review_required,
            "contributing_factors": latest_stage.contributing_factors or [],
            "assessment_date": latest_stage.assessment_date.isoformat() if latest_stage.assessment_date else None,
        }

    # 3. Lab Reports & Biomarker History
    labs_res = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient_id)
        .order_by(LabReport.report_date.desc())
    )
    all_labs = list(labs_res.scalars().all())

    latest_labs_dict = {}
    biomarker_history = []
    if all_labs:
        latest_labs_dict = all_labs[0].extracted_values or {}
        for lb in reversed(all_labs):
            biomarker_history.append({
                "date": lb.report_date.isoformat() if lb.report_date else "",
                "report_type": lb.report_type,
                "parameters": lb.extracted_values or {},
            })

    # 4. Prescriptions
    rx_active_res = await db.execute(
        select(Prescription)
        .options(selectinload(Prescription.items), selectinload(Prescription.audit_logs))
        .where(Prescription.patient_id == patient_id, Prescription.status == "active")
        .order_by(Prescription.issued_date.desc())
    )
    active_rxs = [PrescriptionResponse.model_validate(r) for r in rx_active_res.scalars().all()]

    rx_past_res = await db.execute(
        select(Prescription)
        .options(selectinload(Prescription.items), selectinload(Prescription.audit_logs))
        .where(Prescription.patient_id == patient_id, Prescription.status != "active")
        .order_by(Prescription.issued_date.desc())
    )
    past_rxs = [PrescriptionResponse.model_validate(r) for r in rx_past_res.scalars().all()]

    # 5. Adherence stats
    adherence_stats = await get_patient_adherence_stats(patient_id, db)
    today_doses = await get_today_doses(patient_id, db)

    # 6. Patient Summary
    summary = DoctorPatientSummary(
        id=patient.id,
        name=patient.name,
        age=patient.age,
        gender=patient.gender,
        bmi=round(patient.bmi, 1) if getattr(patient, "bmi", None) else None,
        blood_group=patient.blood_group or "",
        disease_type=patient.disease_type or "",
        current_medications=patient.current_medications or "",
        allergies=patient.allergies or "",
        food_allergies=patient.food_allergies or "",
        care_level=care_lvl,
        care_level_title=care_title,
        fibrosis_stage=latest_stage.confirmed_fibrosis_stage if latest_stage else None,
        fibrosis_risk=latest_stage.fibrosis_risk if latest_stage else None,
        active_prescriptions_count=len(active_rxs),
        adherence_rate=adherence_stats.adherence_rate_7d,
        last_visit_date=all_labs[0].report_date.isoformat() if all_labs and all_labs[0].report_date else None,
    )

    demographics = {
        "name": patient.name,
        "age": patient.age,
        "gender": patient.gender,
        "height_cm": patient.height_cm,
        "weight_kg": patient.weight_kg,
        "bmi": round(patient.bmi, 1) if getattr(patient, "bmi", None) else None,
        "blood_group": patient.blood_group or "N/A",
        "occupation": patient.occupation or "N/A",
        "emergency_contact": patient.emergency_contact or "Not listed",
        "preferred_language": patient.preferred_language,
    }

    comorbidities = {
        "existing_liver_disease": patient.existing_liver_disease,
        "disease_type": patient.disease_type or "None listed",
        "diabetes_status": patient.diabetes_status or "None",
        "bp_history": patient.bp_history or "Normal",
        "cholesterol_history": patient.cholesterol_history or "Normal",
        "allergies": patient.allergies or "None reported",
        "food_allergies": patient.food_allergies or "None reported",
        "current_medications": patient.current_medications or "None listed",
        "doctor_restrictions": patient.doctor_restrictions or "None",
        "alcohol_consumption": patient.alcohol_consumption,
        "smoking_status": patient.smoking_status,
    }

    return DoctorPatientFullChart(
        patient=summary,
        demographics=demographics,
        comorbidities=comorbidities,
        stage_assessment=stage_dict,
        latest_labs=latest_labs_dict,
        biomarker_history=biomarker_history,
        active_prescriptions=active_rxs,
        past_prescriptions=past_rxs,
        adherence_stats=adherence_stats,
        today_doses=today_doses,
    )
