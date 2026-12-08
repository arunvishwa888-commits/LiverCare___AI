import logging
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.user import User
from app.schemas.lab_report import (
    LabReportResponse,
    LabTimelineResponse,
    LabTrendItem,
    OCRExtractionResult,
)
from app.services.lab_parser import (
    compute_overall_confidence,
    get_flagged_parameters,
    parse_lab_values,
)
from app.services.ocr_service import extract_text

router = APIRouter(prefix="/labs", tags=["Lab Reports"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "labs")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".webp"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    """Helper to fetch the logged-in user's patient profile."""
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete profile registration first.",
        )
    return patient


@router.post("/upload", response_model=OCRExtractionResult)
async def upload_and_extract(
    file: UploadFile = File(...),
    report_type: str = Form("blood"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a lab report (PDF or image) and extract lab values via OCR.
    Returns extracted values for review before saving.
    """
    await _get_patient(current_user, db)

    # Validate file
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided.")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Maximum 20 MB.")

    # Run OCR text extraction
    raw_text = extract_text(file_bytes, file.filename)

    if not raw_text:
        return OCRExtractionResult(
            extracted_values={},
            raw_text="",
            overall_confidence=0.0,
            flagged_parameters=[],
        )

    # Parse lab parameters
    extracted_values = parse_lab_values(raw_text)
    overall_confidence = compute_overall_confidence(extracted_values)
    flagged = get_flagged_parameters(extracted_values)

    return OCRExtractionResult(
        extracted_values=extracted_values,
        raw_text=raw_text,
        overall_confidence=overall_confidence,
        flagged_parameters=flagged,
    )


@router.post("/save", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
async def save_lab_report(
    file: UploadFile = File(None),
    report_type: str = Form("blood"),
    report_date: str = Form(None),
    extracted_values_json: str = Form("{}"),
    notes: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Save a lab report after the user has reviewed and corrected OCR-extracted values.
    Optionally stores the original file.
    """
    import json

    patient = await _get_patient(current_user, db)

    # Parse the extracted values JSON
    try:
        extracted_values = json.loads(extracted_values_json)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid extracted_values_json format.")

    # Save the file if provided
    source_file_url = None
    original_filename = None
    if file and file.filename:
        original_filename = file.filename
        file_id = str(uuid.uuid4())
        ext = os.path.splitext(file.filename)[1].lower()
        save_path = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
        file_bytes = await file.read()
        with open(save_path, "wb") as f:
            f.write(file_bytes)
        source_file_url = save_path

    # Parse report_date
    parsed_date = datetime.now(timezone.utc)
    if report_date:
        try:
            parsed_date = datetime.fromisoformat(report_date)
        except ValueError:
            pass

    overall_confidence = compute_overall_confidence(extracted_values)

    lab_report = LabReport(
        patient_id=patient.id,
        report_type=report_type,
        report_date=parsed_date,
        source_file_url=source_file_url,
        original_filename=original_filename,
        extracted_values=extracted_values,
        extraction_confidence=overall_confidence,
        notes=notes,
    )

    db.add(lab_report)
    await db.flush()
    await db.refresh(lab_report)

    # Automatically re-evaluate liver stage and care level with new lab values
    try:
        from app.services.stage_assessment_service import assess_patient_stage
        await assess_patient_stage(patient, db)
    except Exception as e:
        logger.warning(f"Automatic stage reassessment after lab save encountered error: {e}")

    return lab_report


@router.get("/history", response_model=LabTimelineResponse)
async def get_lab_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the patient's full lab report history sorted by date,
    with trend deltas computed between consecutive reports for each parameter.
    """
    patient = await _get_patient(current_user, db)

    result = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.report_date.asc())
    )
    reports = list(result.scalars().all())

    # Compute trends between consecutive reports
    trends: list[LabTrendItem] = []
    if len(reports) >= 2:
        prev_report = reports[-2]
        curr_report = reports[-1]

        prev_vals = prev_report.extracted_values or {}
        curr_vals = curr_report.extracted_values or {}

        # Collect all parameter names
        all_params = set(prev_vals.keys()) | set(curr_vals.keys())

        for param in sorted(all_params):
            prev_data = prev_vals.get(param, {})
            curr_data = curr_vals.get(param, {})

            prev_value = prev_data.get("value") if isinstance(prev_data, dict) else None
            curr_value = curr_data.get("value") if isinstance(curr_data, dict) else None

            # Convert to float for comparison
            try:
                prev_float = float(prev_value) if prev_value is not None else None
            except (ValueError, TypeError):
                prev_float = None
            try:
                curr_float = float(curr_value) if curr_value is not None else None
            except (ValueError, TypeError):
                curr_float = None

            direction = "unchanged"
            delta = None
            if prev_float is not None and curr_float is not None:
                delta = round(curr_float - prev_float, 2)
                if delta > 0:
                    direction = "increased"
                elif delta < 0:
                    direction = "decreased"

            unit = ""
            if isinstance(curr_data, dict):
                unit = curr_data.get("unit", "")
            elif isinstance(prev_data, dict):
                unit = prev_data.get("unit", "")

            trends.append(
                LabTrendItem(
                    parameter=param,
                    previous_value=prev_float,
                    current_value=curr_float,
                    unit=unit,
                    direction=direction,
                    delta=delta,
                    previous_date=prev_report.report_date,
                    current_date=curr_report.report_date,
                )
            )

    return LabTimelineResponse(reports=reports, trends=trends)


@router.get("/{report_id}", response_model=LabReportResponse)
async def get_lab_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific lab report by ID."""
    patient = await _get_patient(current_user, db)

    try:
        report_uuid = uuid.UUID(report_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid report ID format.")

    result = await db.execute(
        select(LabReport).where(
            LabReport.id == report_uuid,
            LabReport.patient_id == patient.id,
        )
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    return report
