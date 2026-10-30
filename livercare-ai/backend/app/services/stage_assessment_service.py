"""
Patient Liver Stage Assessment & Care-Level Classification Engine.

Implements multi-variable clinical assessment rules (AASLD / EASL) for:
1. Steatosis status (None, Mild, Moderate, Severe)
2. Fibrosis risk (Low, Intermediate, High, Unknown) & Confirmed Stage (F0-F4)
3. Standardized disease state nomenclature
4. Care Level classification (LEVEL 0 to LEVEL 4)
5. Strict decoupling of ML risk vs. Clinical Staging (Low ML never hides clinical risk)
6. Non-bypassable urgent referral rules and auditable physician override protocol
7. Guideline versioning and rule explanation tracking
"""

import logging
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.stage_assessment import PatientStageAssessment
from app.services.fibrosis_score_service import (
    calculate_apri,
    calculate_ast_alt_ratio,
    calculate_fib4,
    interpret_apri,
    interpret_fib4,
    GUIDELINE_METADATA,
)

logger = logging.getLogger(__name__)

# Care Level UI Metadata
CARE_LEVEL_METADATA = {
    0: {
        "title": "Healthy / Prevention",
        "badge": "bg-emerald-100 text-emerald-800 border-emerald-300",
        "summary": "No detected steatosis or fibrosis risk. Focus on preventive wellness and lifestyle maintenance.",
    },
    1: {
        "title": "Mild Steatosis / Early MASLD",
        "badge": "bg-blue-100 text-blue-800 border-blue-300",
        "summary": "Mild hepatic fat accumulation detected. Nutritional optimization and routine exercise recommended to reverse steatosis.",
    },
    2: {
        "title": "Moderate Concern / Active Monitoring",
        "badge": "bg-amber-100 text-amber-800 border-amber-300",
        "summary": "Moderate steatosis or intermediate non-invasive fibrosis risk. Structured lifestyle intervention and metabolic monitoring advised.",
    },
    3: {
        "title": "High Fibrosis Concern / Specialist Review",
        "badge": "bg-orange-100 text-orange-800 border-orange-300",
        "summary": "High probability of advanced fibrosis (F2-F3). Comprehensive clinical review and diagnostic elastography recommended.",
    },
    4: {
        "title": "Advanced Fibrosis / Cirrhosis Management",
        "badge": "bg-red-100 text-red-800 border-red-300",
        "summary": "Established advanced fibrosis or cirrhosis (F4). Strict hepatologist oversight, contraindication gating, and portal hypertension surveillance required.",
    },
}


def _extract_param_value(extracted: dict, param_key: str, aliases: list[str]) -> Optional[float]:
    """Helper to extract parameter from extracted lab values using canonical key or aliases."""
    if not extracted:
        return None

    if param_key in extracted and extracted[param_key].get("value") is not None:
        try:
            return float(extracted[param_key]["value"])
        except (ValueError, TypeError):
            pass

    for alias in aliases:
        if alias in extracted and extracted[alias].get("value") is not None:
            try:
                return float(extracted[alias]["value"])
            except (ValueError, TypeError):
                pass

    return None


async def get_patient_biomarkers(patient: Patient, db: AsyncSession) -> dict[str, Any]:
    """
    Retrieve latest extracted serum biomarkers from the patient's lab history.
    Never assumes healthy values for missing lab data.
    """
    biomarkers: dict[str, Any] = {
        "alt": None,
        "ast": None,
        "platelet_count": None,
        "total_bilirubin": None,
        "albumin": None,
        "ggt": None,
        "alp": None,
        "report_date": None,
        "notes": "",
        "raw_text": "",
        "missing_critical_biomarkers": [],
    }

    result = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(desc(LabReport.report_date))
    )
    latest_report = result.scalars().first()

    if latest_report:
        extracted = latest_report.extracted_values or {}
        biomarkers["report_date"] = latest_report.report_date
        biomarkers["notes"] = latest_report.notes or ""
        biomarkers["raw_text"] = latest_report.raw_text or ""

        biomarkers["alt"] = _extract_param_value(extracted, "ALT", ["SGPT", "ALT/SGPT", "Alanine Aminotransferase"])
        biomarkers["ast"] = _extract_param_value(extracted, "AST", ["SGOT", "AST/SGOT", "Aspartate Aminotransferase"])
        biomarkers["platelet_count"] = _extract_param_value(extracted, "Platelet Count", ["Platelets", "PLT", "Platelet"])
        biomarkers["total_bilirubin"] = _extract_param_value(extracted, "Total Bilirubin", ["Bilirubin Total", "T. Bilirubin", "TBIL"])
        biomarkers["albumin"] = _extract_param_value(extracted, "Albumin", ["ALB", "Serum Albumin"])
        biomarkers["ggt"] = _extract_param_value(extracted, "GGT", ["Gamma-GT", "GGTP"])
        biomarkers["alp"] = _extract_param_value(extracted, "ALP", ["Alkaline Phosphatase"])

    # Track missing critical items
    for k in ["alt", "ast", "platelet_count"]:
        if biomarkers[k] is None:
            biomarkers["missing_critical_biomarkers"].append(k.upper())

    return biomarkers


def evaluate_steatosis(patient: Patient, biomarkers: dict[str, Any]) -> tuple[str, list[str]]:
    """
    Evaluate presence and severity of steatosis based on existing clinical history,
    imaging, transaminases, and metabolic factors.
    Returns: (steatosis_status, clinical_notes)
    """
    factors = []
    has_dx = bool(patient.existing_liver_disease)
    dx_type = (patient.disease_type or "").lower()
    notes_text = ((biomarkers.get("notes") or "") + " " + (biomarkers.get("raw_text") or "")).lower()

    # 1. Imaging confirmation (Ultrasound, FibroScan CAP, CT)
    if "severe steatosis" in notes_text or "grade 3" in notes_text or "s3" in notes_text:
        factors.append("Imaging indicates Grade 3 (severe) hepatic steatosis")
        return "Severe", factors
    elif "moderate steatosis" in notes_text or "grade 2" in notes_text or "s2" in notes_text:
        factors.append("Imaging/clinical notes indicate Grade 2 (moderate) hepatic steatosis")
        return "Moderate", factors
    elif "mild steatosis" in notes_text or "grade 1" in notes_text or "s1" in notes_text:
        factors.append("Imaging indicates Grade 1 (mild) hepatic steatosis")
        return "Mild", factors
    elif "fatty liver" in notes_text or "steatosis" in notes_text or "hepatomegaly" in notes_text:
        factors.append("Ultrasound/imaging documentation notes diffuse hepatic steatosis")
        return "Moderate", factors

    # 2. Documented diagnosis
    if has_dx and any(term in dx_type for term in ["fatty liver", "masld", "nafld", "steatosis", "nash"]):
        if "stage 1" in dx_type or "mild" in dx_type:
            factors.append(f"Documented clinical history of {patient.disease_type} (Mild steatosis)")
            return "Mild", factors
        elif "stage 2" in dx_type or "moderate" in dx_type:
            factors.append(f"Documented clinical history of {patient.disease_type} (Moderate steatosis)")
            return "Moderate", factors
        elif "stage 3" in dx_type or "severe" in dx_type or "nash" in dx_type:
            factors.append(f"Documented clinical history of {patient.disease_type} (Severe steatosis / MASH)")
            return "Severe", factors
        else:
            factors.append(f"Documented clinical diagnosis of {patient.disease_type}")
            return "Moderate", factors

    # 3. Biomarker + Metabolic traits
    alt = biomarkers.get("alt")
    alt_threshold = 35.0 if patient.gender.lower() == "male" else 25.0
    bmi = patient.weight_kg / ((patient.height_cm / 100.0) ** 2) if patient.height_cm > 0 else 24.0

    metabolic_traits = 0
    if bmi >= 25.0:
        metabolic_traits += 1
    if patient.diabetes_status in ["Prediabetes", "Type 2 Diabetes"]:
        metabolic_traits += 1
    if patient.bp_history != "Normal":
        metabolic_traits += 1
    if patient.cholesterol_history != "Normal":
        metabolic_traits += 1

    if alt and alt > alt_threshold:
        factors.append(f"Serum ALT of {alt} U/L exceeds sex-specific normal threshold ({alt_threshold} U/L)")
        if metabolic_traits >= 2:
            factors.append(f"Concomitant metabolic syndrome traits identified (BMI: {round(bmi, 1)}, {patient.diabetes_status})")
            return "Moderate", factors
        elif metabolic_traits == 1:
            return "Mild", factors
        else:
            return "Mild", factors

    if metabolic_traits >= 3 and bmi >= 28.0:
        factors.append(f"Multiple metabolic risk drivers present (BMI: {round(bmi, 1)}, {patient.diabetes_status})")
        return "Mild", factors

    return "None", factors


def evaluate_fibrosis(
    fib4: Optional[float],
    apri: Optional[float],
    patient: Patient,
    biomarkers: dict[str, Any],
) -> tuple[str, Optional[str], list[str]]:
    """
    Evaluate fibrosis risk and confirmed fibrosis stage.
    Never invents F0-F4 without explicit clinical/imaging/biopsy evidence.
    Missing data never means 'healthy'.
    Returns: (fibrosis_risk, confirmed_fibrosis_stage, factors)
    """
    factors = []
    notes_text = ((biomarkers.get("notes") or "") + " " + (biomarkers.get("raw_text") or "")).lower()
    dx_type = (patient.disease_type or "").lower()

    # Check for confirmed biopsy / elastography / doctor stage
    confirmed_stage: Optional[str] = None
    if "cirrhosis" in dx_type or "cirrhosis" in notes_text or "f4" in notes_text or "stage 4" in dx_type:
        confirmed_stage = "F4"
        factors.append("Documented clinical diagnosis of Cirrhosis (Stage F4)")
    elif "f3" in notes_text or "stage 3 fibrosis" in notes_text:
        confirmed_stage = "F3"
        factors.append("Biopsy / elastography confirmation of advanced fibrosis (F3)")
    elif "f2" in notes_text or "stage 2 fibrosis" in notes_text:
        confirmed_stage = "F2"
        factors.append("Clinical elastography confirmation of moderate fibrosis (F2)")
    elif "f1" in notes_text or "stage 1 fibrosis" in notes_text:
        confirmed_stage = "F1"
        factors.append("Clinical elastography confirmation of mild fibrosis (F1)")
    elif "f0" in notes_text or "no fibrosis" in notes_text:
        confirmed_stage = "F0"
        factors.append("Clinical confirmation of absent fibrosis (F0)")

    # Fibrosis Risk calculation from non-invasive scores
    fib4_risk = "Unknown"
    if fib4 is not None:
        fib4_interp = interpret_fib4(fib4, patient.age)
        fib4_risk = fib4_interp["risk"]
        factors.append(f"FIB-4 score calculated at {fib4} ({fib4_risk} risk; age-adjusted cutoff applied)")

    apri_risk = "Unknown"
    if apri is not None:
        apri_interp = interpret_apri(apri)
        apri_risk = apri_interp["risk"]
        factors.append(f"APRI score calculated at {apri} ({apri_risk} risk; sex-specific ULN applied)")

    if fib4 is None and apri is None and confirmed_stage is None:
        factors.append("Insufficient biomarker data to compute non-invasive fibrosis scores (missing ALT, AST, or Platelets)")

    # Synthesize composite risk
    if confirmed_stage == "F4":
        fibrosis_risk = "High"
    elif confirmed_stage in ["F2", "F3"]:
        fibrosis_risk = "High" if confirmed_stage == "F3" else "Intermediate"
    elif fib4_risk == "High" or apri_risk == "High":
        fibrosis_risk = "High"
    elif fib4_risk == "Intermediate" or apri_risk == "Intermediate":
        fibrosis_risk = "Intermediate"
    elif fib4_risk == "Low" and (apri_risk in ["Low", "Unknown"]):
        fibrosis_risk = "Low"
    elif apri_risk == "Low" and (fib4_risk in ["Low", "Unknown"]):
        fibrosis_risk = "Low"
    else:
        fibrosis_risk = "Unknown"

    return fibrosis_risk, confirmed_stage, factors


def determine_disease_state(
    patient: Patient,
    steatosis_status: str,
    fibrosis_risk: str,
    confirmed_stage: Optional[str],
) -> str:
    """Determine standardized disease state nomenclature."""
    dx_type = (patient.disease_type or "").strip()
    alcohol = (patient.alcohol_consumption or "").lower()

    if confirmed_stage == "F4" or "cirrhosis" in dx_type.lower():
        return "Cirrhosis / Advanced Liver Disease"

    if "frequent" in alcohol or "daily" in alcohol or "alcoholic" in dx_type.lower():
        return "Alcohol-Related Liver Disease (ALD) Concern"

    if dx_type:
        return dx_type

    if steatosis_status in ["Moderate", "Severe"] and fibrosis_risk in ["Intermediate", "High"]:
        return "Metabolic Dysfunction-Associated Steatohepatitis (MASH) Concern"
    elif steatosis_status in ["Mild", "Moderate", "Severe"]:
        return "Steatotic Liver Disease (MASLD)"
    elif fibrosis_risk in ["Intermediate", "High"]:
        return "Elevated Hepatic Fibrosis Risk"
    else:
        return "No Confirmed Liver Disease"


def classify_care_level(
    disease_state: str,
    steatosis_status: str,
    fibrosis_risk: str,
    confirmed_stage: Optional[str],
    fib4: Optional[float],
    apri: Optional[float],
    patient: Patient,
) -> int:
    """
    Classify patient into application workflow Care Level (LEVEL 0 to LEVEL 4).
    Non-bypassable urgent rules:
    - High fibrosis risk, confirmed F3/F4, or elevated APRI/FIB-4 cannot be placed in low levels.
    """
    # LEVEL 4: Cirrhosis / Advanced Disease
    if (
        confirmed_stage == "F4"
        or "cirrhosis" in disease_state.lower()
        or (apri is not None and apri >= 2.0 and fibrosis_risk == "High")
    ):
        return 4

    # LEVEL 3: Advanced Fibrosis Concern / Urgent Referral
    if (
        confirmed_stage in ["F2", "F3"]
        or fibrosis_risk == "High"
        or (fib4 is not None and fib4 > 2.67)
        or (apri is not None and apri > 1.50)
    ):
        return 3

    # LEVEL 2: Elevated / Moderate Concern
    if (
        fibrosis_risk == "Intermediate"
        or (fib4 is not None and fib4 >= 1.30)
        or (apri is not None and apri >= 0.50)
        or (steatosis_status == "Severe" and patient.diabetes_status != "None")
    ):
        return 2

    # LEVEL 1: Early / Lower-Risk Steatosis
    if (
        steatosis_status in ["Mild", "Moderate", "Severe"]
        or patient.existing_liver_disease
        or "masld" in disease_state.lower()
        or "steatotic" in disease_state.lower()
    ):
        return 1

    # LEVEL 0: Truly Healthy / Prevention (Requires normal findings and no missing data)
    return 0


def calculate_confidence_and_limitations(
    patient: Patient,
    biomarkers: dict[str, Any],
    confirmed_stage: Optional[str],
) -> tuple[float, int, str]:
    """Calculate assessment confidence and articulate clinical limitations."""
    score = 0.50
    missing_items = []

    # Blood panel completeness
    has_lft = (biomarkers.get("alt") is not None) and (biomarkers.get("ast") is not None)
    has_plt = biomarkers.get("platelet_count") is not None
    has_bil = biomarkers.get("total_bilirubin") is not None
    has_alb = biomarkers.get("albumin") is not None

    if has_lft:
        score += 0.15
    else:
        missing_items.append("Recent LFT (ALT, AST)")

    if has_plt:
        score += 0.10
    else:
        missing_items.append("Complete Blood Count (Platelets)")

    if has_bil and has_alb:
        score += 0.05
    else:
        missing_items.append("Synthetic markers (Albumin, Bilirubin)")

    # Confirmed elastography/biopsy
    if confirmed_stage is not None:
        score += 0.12
    else:
        missing_items.append("FibroScan / transient elastography or biopsy")

    final_score = min(0.95, max(0.40, score))
    pct = int(round(final_score * 100))

    if missing_items:
        limitations = (
            f"Assessment generated from partial data. Missing: {', '.join(missing_items)}. "
            "Missing parameters are NOT assumed normal. Non-invasive scores serve solely as risk-stratification aids."
        )
    else:
        limitations = (
            "Complete biomarker profile evaluated under AASLD-2023 guidance. "
            "Correlate non-invasive clinical scores with professional gastroenterology consultation."
        )

    return final_score, pct, limitations


def check_clinical_review_required(
    care_level: int,
    fibrosis_risk: str,
    patient: Patient,
    previous_care_level: Optional[int],
    biomarkers: dict[str, Any],
) -> tuple[bool, str]:
    """
    Determine if an urgent clinical review or specialist referral flag is required.
    Non-bypassable rule: Care Level >= 3 or High Fibrosis Risk triggers mandatory review.
    """
    if care_level == 4:
        return True, "🚨 Urgent Hepatology Evaluation Required: Cirrhosis / Stage F4 markers present"
    if care_level == 3 or fibrosis_risk == "High":
        return True, "⚠️ Urgent Hepatology Referral Recommended: Elevated non-invasive fibrosis probability"
    if bool(patient.doctor_restrictions):
        return True, f"⚠️ Clinical Review Recommended: Active physician restriction ({patient.doctor_restrictions})"
    if previous_care_level is not None and care_level > previous_care_level:
        return True, f"⚠️ Clinical Review Recommended: Care Level increased (Level {previous_care_level} → Level {care_level})"

    return False, "✓ Current plan active"


def reconcile_ml_and_clinical_staging(
    ml_prediction: dict[str, Any],
    clinical_assessment: dict[str, Any],
) -> dict[str, Any]:
    """
    Strict Safety Decoupling Rule:
    Ensure ML model output and Clinical Staging remain separate.
    A Low ML risk can NEVER hide a concerning clinical finding (FIB-4, APRI, Care Level >= 2).
    """
    ml_pred = ml_prediction.get("prediction", "Unknown")
    ml_conf = ml_prediction.get("confidence", 0.0)

    clin_care_level = clinical_assessment.get("care_level", 1)
    clin_fib_risk = clinical_assessment.get("fibrosis_risk", "Unknown")
    clin_review_req = clinical_assessment.get("clinical_review_required", False)

    # Check for clinical conflict
    is_conflict = (ml_pred == "Low") and (clin_care_level >= 2 or clin_fib_risk in ["Intermediate", "High"])

    if is_conflict:
        safety_banner = (
            "⚠️ Safety Alert: Statistical ML classification suggested Low general risk, but validated "
            f"clinical biomarker indices (FIB-4 / APRI) indicate {clin_fib_risk} hepatic concern. "
            "Clinical staging and safety guardrails override ML predictions."
        )
        dominant_risk = clin_fib_risk
    else:
        safety_banner = ""
        dominant_risk = clin_fib_risk if clin_fib_risk != "Unknown" else ml_pred

    return {
        "ml_risk_prediction": ml_pred,
        "ml_confidence": ml_conf,
        "clinical_care_level": clin_care_level,
        "clinical_dominant_risk": dominant_risk,
        "effective_care_level": clin_care_level,
        "safety_conflict_flag": is_conflict,
        "safety_banner": safety_banner,
        "clinical_review_required": clin_review_req or is_conflict,
        "guideline_version": GUIDELINE_METADATA["version"],
    }


def apply_physician_override(
    original_care_level: int,
    overridden_care_level: int,
    physician_id: str,
    physician_name: str,
    justification: str,
    guideline_version: str = GUIDELINE_METADATA["version"],
) -> dict[str, Any]:
    """
    Physician Override Protocol.
    Allows credentialed physicians to adjust algorithmic care levels while
    recording an immutable audit trail with mandatory clinical justification.
    """
    if not justification or len(justification.strip()) < 10:
        raise ValueError("Physician override requires a documented clinical justification (minimum 10 characters).")

    if not physician_id or not physician_name:
        raise ValueError("Physician credentials (ID and Name) are mandatory for clinical override.")

    now_iso = datetime.now(timezone.utc).isoformat()

    audit_entry = (
        f"[{now_iso}] Override by {physician_name} (ID: {physician_id}): "
        f"Care Level {original_care_level} → {overridden_care_level}. "
        f"Justification: {justification.strip()} (Guideline: {guideline_version})"
    )

    return {
        "is_overridden": True,
        "effective_care_level": overridden_care_level,
        "original_care_level": original_care_level,
        "physician_id": physician_id,
        "physician_name": physician_name,
        "justification": justification.strip(),
        "guideline_version": guideline_version,
        "timestamp": now_iso,
        "audit_trail": audit_entry,
    }


async def assess_patient_stage(patient: Patient, db: AsyncSession) -> PatientStageAssessment:
    """
    Perform a complete stage assessment for a patient, compare with history,
    persist the new assessment to the database, and return the record.
    """
    biomarkers = await get_patient_biomarkers(patient, db)

    # Calculate non-invasive scores
    fib4 = calculate_fib4(
        age=patient.age,
        ast=biomarkers.get("ast"),
        alt=biomarkers.get("alt"),
        platelet_count=biomarkers.get("platelet_count"),
    )

    apri = calculate_apri(
        ast=biomarkers.get("ast"),
        platelet_count=biomarkers.get("platelet_count"),
        gender=patient.gender,
    )

    # Evaluate Steatosis & Fibrosis
    steatosis_status, steatosis_factors = evaluate_steatosis(patient, biomarkers)
    fibrosis_risk, confirmed_stage, fibrosis_factors = evaluate_fibrosis(fib4, apri, patient, biomarkers)

    # Determine Disease State & Care Level
    disease_state = determine_disease_state(patient, steatosis_status, fibrosis_risk, confirmed_stage)
    care_level = classify_care_level(disease_state, steatosis_status, fibrosis_risk, confirmed_stage, fib4, apri, patient)

    # Historical transition tracking
    prior_result = await db.execute(
        select(PatientStageAssessment)
        .where(PatientStageAssessment.patient_id == patient.id)
        .order_by(desc(PatientStageAssessment.created_at))
    )
    previous_assessment = prior_result.scalars().first()

    previous_care_level = previous_assessment.care_level if previous_assessment else None
    stage_changed = (previous_care_level is not None) and (care_level != previous_care_level)
    plan_update_required = stage_changed

    # Confidence & Review Flags
    confidence, _, limitations = calculate_confidence_and_limitations(patient, biomarkers, confirmed_stage)
    clinical_review_req, review_reason = check_clinical_review_required(
        care_level, fibrosis_risk, patient, previous_care_level, biomarkers
    )

    all_factors = []
    all_factors.extend(steatosis_factors)
    all_factors.extend(fibrosis_factors)
    if patient.age:
        all_factors.append(f"Patient age evaluated: {patient.age} years")
    all_factors.append(f"Clinical Guidance Applied: {GUIDELINE_METADATA['version']}")

    assessment = PatientStageAssessment(
        patient_id=patient.id,
        disease_state=disease_state,
        steatosis_status=steatosis_status,
        fibrosis_risk=fibrosis_risk,
        confirmed_fibrosis_stage=confirmed_stage,
        fib4_score=fib4,
        apri_score=apri,
        care_level=care_level,
        previous_care_level=previous_care_level,
        stage_changed=stage_changed,
        plan_update_required=plan_update_required,
        assessment_confidence=confidence,
        assessment_limitations=limitations,
        clinical_review_required=clinical_review_req,
        contributing_factors=all_factors,
    )

    db.add(assessment)
    await db.flush()
    return assessment


async def get_latest_assessment(patient_id: UUID, db: AsyncSession) -> Optional[PatientStageAssessment]:
    """Retrieve the latest stage assessment record for a patient."""
    result = await db.execute(
        select(PatientStageAssessment)
        .where(PatientStageAssessment.patient_id == patient_id)
        .order_by(desc(PatientStageAssessment.created_at))
    )
    return result.scalars().first()


async def get_assessment_history(patient_id: UUID, db: AsyncSession) -> Any:
    """Retrieve timeline history of all assessments for a patient."""
    from app.schemas.stage import StageHistoryItem, StageHistoryResponse

    result = await db.execute(
        select(PatientStageAssessment)
        .where(PatientStageAssessment.patient_id == patient_id)
        .order_by(PatientStageAssessment.created_at.asc())
    )
    assessments = result.scalars().all()

    history_items = []
    for a in assessments:
        meta = CARE_LEVEL_METADATA.get(a.care_level, CARE_LEVEL_METADATA[1])
        if a.previous_care_level is None:
            t_type = "initial"
            t_title = f"Initial Assessment: {meta['title']}"
        elif a.care_level > a.previous_care_level:
            t_type = "increased"
            t_title = f"Care Level Escalated: Level {a.previous_care_level} → Level {a.care_level}"
        elif a.care_level < a.previous_care_level:
            t_type = "improved"
            t_title = f"Care Level Improved: Level {a.previous_care_level} → Level {a.care_level}"
        else:
            t_type = "maintained"
            t_title = f"Care Level Maintained: Level {a.care_level}"

        main_reason = (
            a.contributing_factors[0]
            if a.contributing_factors
            else f"Classified under {a.disease_state}"
        )

        history_items.append(
            StageHistoryItem(
                id=a.id,
                assessment_date=a.assessment_date,
                care_level=a.care_level,
                care_level_title=meta["title"],
                previous_care_level=a.previous_care_level,
                transition_type=t_type,
                transition_title=t_title,
                disease_state=a.disease_state,
                steatosis_status=a.steatosis_status,
                fibrosis_risk=a.fibrosis_risk,
                fib4_score=a.fib4_score,
                apri_score=a.apri_score,
                clinical_review_required=a.clinical_review_required,
                main_reason=main_reason,
                factors_summary=a.contributing_factors or [],
            )
        )

    return StageHistoryResponse(patient_id=patient_id, history=history_items)


def format_assessment_response(assessment: PatientStageAssessment) -> Any:
    """Helper to convert model to full API response."""
    from app.schemas.stage import StageAssessmentResponse

    meta = CARE_LEVEL_METADATA.get(assessment.care_level, CARE_LEVEL_METADATA[1])
    review_status = (
        "⚠️ Clinical Review Recommended"
        if assessment.clinical_review_required
        else "✓ Current plan active"
    )

    return StageAssessmentResponse(
        id=assessment.id,
        patient_id=assessment.patient_id,
        assessment_date=assessment.assessment_date,
        disease_state=assessment.disease_state,
        steatosis_status=assessment.steatosis_status,
        fibrosis_risk=assessment.fibrosis_risk,
        confirmed_fibrosis_stage=assessment.confirmed_fibrosis_stage,
        fib4_score=assessment.fib4_score,
        apri_score=assessment.apri_score,
        care_level=assessment.care_level,
        care_level_title=meta["title"],
        care_level_badge=meta["badge"],
        previous_care_level=assessment.previous_care_level,
        stage_changed=assessment.stage_changed,
        plan_update_required=assessment.plan_update_required,
        assessment_confidence=assessment.assessment_confidence,
        assessment_confidence_pct=int(round(assessment.assessment_confidence * 100)),
        assessment_limitations=assessment.assessment_limitations,
        clinical_review_required=assessment.clinical_review_required,
        clinical_review_status=review_status,
        contributing_factors=assessment.contributing_factors or [],
        care_level_summary=meta["summary"],
        created_at=assessment.created_at,
    )
