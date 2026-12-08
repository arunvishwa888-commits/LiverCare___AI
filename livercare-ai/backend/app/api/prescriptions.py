import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.patient import Patient
from app.models.prescription import Prescription, PrescriptionAuditLog
from app.models.stage_assessment import PatientStageAssessment
from app.models.user import User
from app.schemas.prescription import (
    DoctorPatientFullChart,
    DoctorPatientSummary,
    DoctorPracticeOverview,
    DoctorProfileUpdate,
    DoseLogCreate,
    DoseLogResponse,
    PatientAdherenceStats,
    PrescriptionCreate,
    PrescriptionResponse,
    PrescriptionSafetyCheckRequest,
    PrescriptionSafetyCheckResponse,
    PrescriptionStatusUpdate,
    TodayDoseItem,
)
from app.services import adherence_service, prescription_service
from app.services.safety_engine_service import STANDARDIZED_INSTRUCTIONS, evaluate_prescription_safety
from app.services.stage_assessment_service import CARE_LEVEL_METADATA

router = APIRouter(prefix="/prescriptions", tags=["Prescription Management"])


def _require_doctor(user: User) -> None:
    """Strict role guard: only doctors can access clinical prescription management endpoints."""
    if user.role != "doctor" and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted: Only licensed physicians may create or modify prescriptions.",
        )


@router.post("/safety-check", response_model=PrescriptionSafetyCheckResponse)
async def check_prescription_safety_endpoint(
    payload: PrescriptionSafetyCheckRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Section 15 Clinical Safety Engine:
    Evaluates proposed prescription items against patient context (allergies, duplicates,
    drug interactions, contraindications, and required lab monitoring).
    Returns GREEN, AMBER, or RED report.
    """
    _require_doctor(current_user)
    items_dicts = [itm.model_dump() for itm in payload.items]
    report = await evaluate_prescription_safety(payload.patient_id, items_dicts, db)
    return report


@router.get("/standardized-instructions")
async def get_standardized_instructions_endpoint(
    current_user: User = Depends(get_current_user),
):
    """
    Section 14: Return standardized clinical instructions categorized by type
    (meal timing, administration guidance, lifestyle precautions, and safety monitoring).
    """
    return STANDARDIZED_INSTRUCTIONS


@router.post("/", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
async def create_prescription_endpoint(
    payload: PrescriptionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Doctor-only endpoint: Issue or draft a new multi-item prescription with complete audit tracking
    and safety engine validation.
    Never uses AI to suggest or modify drug choices, dosages, or durations.
    """
    _require_doctor(current_user)
    try:
        rx = await prescription_service.create_prescription(current_user, payload, db)
        return rx
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to issue prescription: {str(e)}")


@router.post("/{prescription_id}/sign", response_model=PrescriptionResponse)
async def sign_prescription_endpoint(
    prescription_id: uuid.UUID,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Doctor-only endpoint: Sign and issue a saved draft prescription, moving it to ACTIVE status.
    Requires physician acknowledgment and rationale if RED alert is present.
    """
    _require_doctor(current_user)
    try:
        override_ack = payload.get("override_acknowledged", False)
        override_reason = payload.get("override_reason", "")
        rx = await prescription_service.sign_prescription(
            current_user, prescription_id, override_ack, override_reason, db
        )
        return rx
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/doctor/patients", response_model=list[DoctorPatientSummary])
async def get_doctor_patients(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Doctor-only endpoint: List all registered patients for the physician workspace
    including demographic summary, allergies, disease type, and active Rx count.
    """
    _require_doctor(current_user)

    res = await db.execute(select(Patient).order_by(Patient.name.asc()))
    patients = list(res.scalars().all())

    summaries = []
    for p in patients:
        # Check active prescription count
        rx_count_res = await db.execute(
            select(Prescription).where(Prescription.patient_id == p.id, Prescription.status == "active")
        )
        active_count = len(list(rx_count_res.scalars().all()))

        # Check stage care level if available
        stage_res = await db.execute(
            select(PatientStageAssessment)
            .where(PatientStageAssessment.patient_id == p.id)
            .order_by(PatientStageAssessment.assessment_date.desc())
            .limit(1)
        )
        latest_stage = stage_res.scalar_one_or_none()

        care_lvl = latest_stage.care_level if latest_stage else None
        care_title = None
        if care_lvl is not None and care_lvl in CARE_LEVEL_METADATA:
            care_title = CARE_LEVEL_METADATA[care_lvl]["title"]

        # Calculate real dynamic 7-day adherence rate
        _, _, adherence_pct = await adherence_service.calculate_patient_adherence_rate(p.id, 7, db)

        summaries.append(
            DoctorPatientSummary(
                id=p.id,
                name=p.name,
                age=p.age,
                gender=p.gender,
                bmi=round(p.bmi, 1) if getattr(p, "bmi", None) else None,
                blood_group=p.blood_group or "",
                disease_type=p.disease_type or "",
                current_medications=p.current_medications or "",
                allergies=p.allergies or "",
                food_allergies=p.food_allergies or "",
                care_level=care_lvl,
                care_level_title=care_title,
                fibrosis_stage=latest_stage.confirmed_fibrosis_stage if latest_stage else None,
                fibrosis_risk=latest_stage.fibrosis_risk if latest_stage else None,
                active_prescriptions_count=active_count,
                adherence_rate=adherence_pct,
            )
        )

    return summaries



@router.get("/doctor/profile")
async def get_doctor_profile(
    current_user: User = Depends(get_current_user),
):
    """Get the authenticated doctor's profile details."""
    _require_doctor(current_user)
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "qualification": current_user.qualification or "",
        "medical_registration_id": current_user.medical_registration_id or "",
    }


@router.put("/doctor/profile")
async def update_doctor_profile(
    payload: DoctorProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the doctor's qualification and medical registration number."""
    _require_doctor(current_user)

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.qualification is not None:
        current_user.qualification = payload.qualification.strip()
    if payload.medical_registration_id is not None:
        current_user.medical_registration_id = payload.medical_registration_id.strip()

    await db.commit()
    return {
        "message": "Doctor profile updated successfully",
        "full_name": current_user.full_name,
        "qualification": current_user.qualification,
        "medical_registration_id": current_user.medical_registration_id,
    }


@router.get("/my", response_model=list[PrescriptionResponse])
async def get_my_prescriptions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Patient endpoint: Read-only access to all prescriptions issued to the logged-in patient.
    """
    res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = res.scalar_one_or_none()
    if not patient:
        return []

    return await prescription_service.get_patient_prescriptions(patient.id, db)


@router.get("/patient/{patient_id}", response_model=list[PrescriptionResponse])
async def get_prescriptions_for_patient(
    patient_id: uuid.UUID,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve prescriptions for a patient:
    Accessible by doctors or the patient owning this patient record.
    Supports status and search filtering.
    """
    if current_user.role != "doctor" and current_user.role != "admin":
        # Verify patient ownership
        res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
        patient = res.scalar_one_or_none()
        if not patient or patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You may only view your own prescriptions.",
            )

    return await prescription_service.get_patient_prescriptions(
        patient_id, db, status_filter=status, search_query=search
    )


@router.get("/{prescription_id}", response_model=PrescriptionResponse)
async def get_single_prescription(
    prescription_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve single prescription record with items and audit trail."""
    rx = await prescription_service.get_prescription_by_id(prescription_id, db)
    if not rx:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found.")

    if current_user.role != "doctor" and current_user.role != "admin":
        res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
        patient = res.scalar_one_or_none()
        if not patient or patient.id != rx.patient_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return rx


@router.post("/{prescription_id}/status", response_model=PrescriptionResponse)
async def update_prescription_status_endpoint(
    prescription_id: uuid.UUID,
    payload: PrescriptionStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Doctor-only endpoint: Mark an issued prescription as completed or discontinued.
    Records audit entry; never silently edits prescription contents.
    """
    _require_doctor(current_user)
    try:
        rx = await prescription_service.update_prescription_status(current_user, prescription_id, payload, db)
        return rx
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{prescription_id}/pdf")
async def download_prescription_pdf(
    prescription_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate and stream a professional, printable pharmacy prescription PDF.
    Contains physician details, patient demographics, medication table with timings,
    doctor digital signature block, and mandatory non-e-prescribing notice.
    """
    rx = await prescription_service.get_prescription_by_id(prescription_id, db)
    if not rx:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found.")

    # Authorization check
    if current_user.role != "doctor" and current_user.role != "admin":
        res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
        patient = res.scalar_one_or_none()
        if not patient or patient.id != rx.patient_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # Record immutable audit log for PDF generation/export (Section 28)
    audit_entry = PrescriptionAuditLog(
        prescription_id=rx.id,
        action="pdf_exported",
        performed_by_id=current_user.id,
        performed_by_name=current_user.full_name,
        performed_by_role=current_user.role,
        notes=f"Prescription PDF exported/downloaded by {current_user.role} {current_user.full_name}",
    )
    db.add(audit_entry)
    await db.commit()

    pdf_bytes = prescription_service.generate_pharmacy_pdf(rx)
    filename = f"Prescription_{rx.prescription_id}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{filename}"',
            "Cache-Control": "no-cache",
        },
    )


# --- Medication Adherence Endpoints (Section 21) ---

@router.post("/adherence/log", response_model=DoseLogResponse)
async def log_dose_endpoint(
    payload: DoseLogCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Patient endpoint: Mark a daily medication dose as taken, missed, or skipped.
    Updates the real-time adherence record and logs an immutable audit trail entry.
    """
    p_res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
    patient = p_res.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient medical chart profile not found for this account.",
        )

    try:
        log = await adherence_service.log_dose(
            patient_id=patient.id,
            item_id=payload.prescription_item_id,
            slot=payload.slot,
            dose_date=payload.dose_date,
            status=payload.status,
            notes=payload.notes,
            current_user=current_user,
            db=db,
        )
        return log
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/adherence/today", response_model=list[TodayDoseItem])
async def get_today_doses_endpoint(
    patient_id: Optional[uuid.UUID] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve today's scheduled medication doses with taken/pending status.
    Patients view their own doses; doctors can view for a specified patient_id.
    """
    target_patient_id: Optional[uuid.UUID] = None

    if current_user.role == "doctor" or current_user.role == "admin":
        if not patient_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Doctor must specify patient_id query parameter.",
            )
        target_patient_id = patient_id
    else:
        p_res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
        patient = p_res.scalar_one_or_none()
        if not patient:
            return []
        target_patient_id = patient.id

    return await adherence_service.get_today_doses(target_patient_id, db)


@router.get("/adherence/stats", response_model=PatientAdherenceStats)
async def get_adherence_stats_endpoint(
    patient_id: Optional[uuid.UUID] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve 7-day and 30-day medication adherence metrics and current streak."""
    target_patient_id: Optional[uuid.UUID] = None

    if current_user.role == "doctor" or current_user.role == "admin":
        if not patient_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Doctor must specify patient_id query parameter.",
            )
        target_patient_id = patient_id
    else:
        p_res = await db.execute(select(Patient).where(Patient.user_id == current_user.id))
        patient = p_res.scalar_one_or_none()
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient profile not found.",
            )
        target_patient_id = patient.id

    return await adherence_service.get_patient_adherence_stats(target_patient_id, db)


# --- Doctor Portal Clinical Endpoints (Sections 3, 5, 6, 7) ---

@router.get("/doctor/practice-overview", response_model=DoctorPracticeOverview)
async def get_doctor_practice_overview_endpoint(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Section 3: Aggregated clinical practice overview cards and distribution metrics
    (Total patients, Active Rx count, High-risk MASLD count, Practice Average Adherence).
    """
    _require_doctor(current_user)
    return await adherence_service.get_practice_overview(db)


@router.get("/doctor/patient/{patient_id}/full-chart", response_model=DoctorPatientFullChart)
async def get_doctor_patient_full_chart_endpoint(
    patient_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Sections 5, 6, 7: Comprehensive patient chart bundle for doctor portal, including
    demographics, comorbidities, Care Level stage assessment, longitudinal lab progression,
    active/past prescriptions, and real dynamic adherence stats.
    """
    _require_doctor(current_user)
    try:
        return await adherence_service.get_doctor_patient_full_chart(patient_id, db)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

