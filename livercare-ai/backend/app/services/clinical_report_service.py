"""
Clinical Report & Summary Service (Phases 11 & 12).

Generates structured clinical documentation for gastroenterologists and caregivers,
combining patient profile, lab trend deltas, ML risk assessment, and lifestyle adherence.
"""

from datetime import datetime, timezone


def generate_clinical_summary_report(
    patient: dict,
    latest_labs: dict,
    scores: dict,
    risk: dict,
    trends: list[dict],
) -> dict:
    """Generate comprehensive clinical report for physician review & PDF export."""
    now = datetime.now(timezone.utc)

    return {
        "report_id": f"LCR-{now.strftime('%Y%m%d')}-{str(patient.get('id', '1234'))[:6]}",
        "generated_at": now.strftime("%B %d, %Y - %H:%M UTC"),
        "patient_demographics": {
            "name": patient.get("name", "Unknown"),
            "age": patient.get("age"),
            "gender": patient.get("gender"),
            "bmi": patient.get("bmi"),
            "blood_group": patient.get("blood_group", "N/A"),
            "primary_diagnosis": patient.get("disease_type") or "Metabolic Liver Screening",
            "comorbidities": f"Diabetes: {patient.get('diabetes_status', 'None')}, BP: {patient.get('bp_history', 'Normal')}, Cholesterol: {patient.get('cholesterol_history', 'Normal')}",
            "allergies": patient.get("allergies") or "None reported",
            "current_medications": patient.get("current_medications") or "None reported",
        },
        "biomarker_status": {
            "alt_sgpt": latest_labs.get("ALT", {}).get("value", "N/A"),
            "ast_sgot": latest_labs.get("AST", {}).get("value", "N/A"),
            "alp": latest_labs.get("ALP", {}).get("value", "N/A"),
            "ggt": latest_labs.get("GGT", {}).get("value", "N/A"),
            "total_bilirubin": latest_labs.get("Total Bilirubin", {}).get("value", "N/A"),
            "albumin": latest_labs.get("Albumin", {}).get("value", "N/A"),
            "platelet_count": latest_labs.get("Platelet Count", {}).get("value", "N/A"),
        },
        "longitudinal_trends": trends,
        "ai_risk_evaluation": {
            "category": risk.get("prediction", "Moderate"),
            "model_confidence": f"{int(risk.get('confidence', 0.85) * 100)}%",
            "top_risk_drivers": risk.get("top_factors", []),
            "clinical_notes": risk.get("explanation", ""),
        },
        "lifestyle_adherence": {
            "overall_health_score": f"{scores.get('overall_progress', {}).get('score', 70)}/100",
            "diet_type": patient.get("diet_type"),
            "water_intake": f"{patient.get('water_intake_l', 2.0)} L/day",
            "exercise_frequency": patient.get("exercise_frequency", "None"),
            "alcohol_consumption": patient.get("alcohol_consumption", "None"),
            "smoking_status": patient.get("smoking_status", "Non-Smoker"),
            "sleep_duration": f"{patient.get('sleep_hours', 7)} hours",
        },
        "clinician_signoff_section": {
            "attending_physician": "Dr. ___________________________",
            "medical_license": "Reg No. ________________________",
            "clinical_recommendations": "____________________________________________________________",
            "signature": "________________________  Date: ______________",
        },
        "disclaimer": "LiverCare AI decision support documentation is intended solely for clinical review by licensed healthcare professionals.",
    }
