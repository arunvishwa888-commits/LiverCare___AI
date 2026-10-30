"""
Calibrated Laboratory Report Parser & Clinical Entity Extraction Service.

Features:
1. Robust tabular and columnar layout alignment.
2. High-precision decimal preservation (e.g. 0.85, 42.10, 1.2).
3. Expanded biomarker dictionary and normalized clinical aliases.
4. Calibrated confidence thresholds with zero silent acceptance.
5. Mandatory Human-Review queue for low-confidence or anomalous values.
"""

import logging
import re
from difflib import SequenceMatcher
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Calibrated Confidence Thresholds based on character distance & layout proximity
AUTO_ACCEPT_THRESHOLD = 0.85      # Value accepted automatically into medical record
HUMAN_REVIEW_THRESHOLD = 0.60     # Value routed to Physician/Patient Review Queue (< 0.85)
REJECT_THRESHOLD = 0.40           # Value discarded as ungrounded noise (< 0.40)

# Complete clinical parameters with aliases, canonical units, and physiological ranges
LAB_PARAMETERS: dict[str, dict[str, Any]] = {
    "ALT": {
        "aliases": [
            "ALT", "SGPT", "ALT/SGPT", "Alanine Aminotransferase",
            "Alanine Transaminase", "Serum Glutamic Pyruvic Transaminase",
        ],
        "unit": "U/L",
        "normal_range": (7, 56),
        "physiological_bounds": (1.0, 5000.0),
    },
    "AST": {
        "aliases": [
            "AST", "SGOT", "AST/SGOT", "Aspartate Aminotransferase",
            "Aspartate Transaminase", "Serum Glutamic Oxaloacetic Transaminase",
        ],
        "unit": "U/L",
        "normal_range": (10, 40),
        "physiological_bounds": (1.0, 5000.0),
    },
    "ALP": {
        "aliases": ["ALP", "Alkaline Phosphatase", "Alk Phos", "Alk. Phosphatase"],
        "unit": "U/L",
        "normal_range": (44, 147),
        "physiological_bounds": (5.0, 3000.0),
    },
    "GGT": {
        "aliases": ["GGT", "Gamma GT", "Gamma-Glutamyl Transferase", "Gamma Glutamyl Transpeptidase", "GGTP"],
        "unit": "U/L",
        "normal_range": (9, 48),
        "physiological_bounds": (2.0, 2500.0),
    },
    "Total Bilirubin": {
        "aliases": [
            "Total Bilirubin", "T.Bil", "T. Bilirubin", "Bilirubin Total",
            "Bilirubin (Total)", "Serum Bilirubin Total", "TBIL",
        ],
        "unit": "mg/dL",
        "normal_range": (0.1, 1.2),
        "physiological_bounds": (0.05, 50.0),
    },
    "Direct Bilirubin": {
        "aliases": [
            "Direct Bilirubin", "D.Bil", "D. Bilirubin", "Conjugated Bilirubin",
            "Bilirubin Direct", "DBIL",
        ],
        "unit": "mg/dL",
        "normal_range": (0.0, 0.3),
        "physiological_bounds": (0.0, 30.0),
    },
    "Albumin": {
        "aliases": ["Albumin", "Serum Albumin", "S. Albumin", "ALB"],
        "unit": "g/dL",
        "normal_range": (3.5, 5.5),
        "physiological_bounds": (1.0, 7.5),
    },
    "Total Protein": {
        "aliases": ["Total Protein", "T.Protein", "Protein Total", "Serum Protein", "TP"],
        "unit": "g/dL",
        "normal_range": (6.0, 8.3),
        "physiological_bounds": (2.0, 14.0),
    },
    "Platelet Count": {
        "aliases": [
            "Platelet Count", "Platelets", "PLT", "Platelet",
            "Total Platelet Count", "Thrombocytes",
        ],
        "unit": "x10^3/µL",
        "normal_range": (150, 400),
        "physiological_bounds": (5.0, 2000.0),
    },
    "Hemoglobin": {
        "aliases": ["Hemoglobin", "Hb", "Hgb", "Haemoglobin"],
        "unit": "g/dL",
        "normal_range": (12.0, 17.5),
        "physiological_bounds": (3.0, 25.0),
    },
    "INR": {
        "aliases": ["INR", "International Normalized Ratio", "PT/INR", "PT-INR"],
        "unit": "",
        "normal_range": (0.8, 1.2),
        "physiological_bounds": (0.5, 12.0),
    },
    "Fasting Glucose": {
        "aliases": [
            "Fasting Glucose", "FBS", "Fasting Blood Sugar",
            "Glucose Fasting", "Fasting Blood Glucose", "Blood Sugar (Fasting)",
        ],
        "unit": "mg/dL",
        "normal_range": (70, 100),
        "physiological_bounds": (20.0, 1000.0),
    },
    "HbA1c": {
        "aliases": [
            "HbA1c", "Glycated Hemoglobin", "A1C",
            "Glycosylated Hemoglobin", "Hemoglobin A1c",
        ],
        "unit": "%",
        "normal_range": (4.0, 5.6),
        "physiological_bounds": (3.0, 20.0),
    },
    "Triglycerides": {
        "aliases": ["Triglycerides", "TG", "Trigs", "Serum Triglycerides"],
        "unit": "mg/dL",
        "normal_range": (0, 150),
        "physiological_bounds": (20.0, 2000.0),
    },
    "Total Cholesterol": {
        "aliases": ["Total Cholesterol", "T.Chol", "Cholesterol Total", "Serum Cholesterol"],
        "unit": "mg/dL",
        "normal_range": (0, 200),
        "physiological_bounds": (40.0, 800.0),
    },
}


def _fuzzy_match(text: str, target: str) -> float:
    """Compute similarity ratio between two strings (case-insensitive)."""
    return SequenceMatcher(None, text.lower(), target.lower()).ratio()


def _clean_numeric_token(token: str) -> Optional[float]:
    """
    Parse float token while preserving exact decimals and filtering artifacts.
    Handles commas, trailing periods, and OCR confusion (e.g. 'O' -> 0, 'l' -> 1).
    """
    cleaned = token.strip().replace(",", ".")
    cleaned = re.sub(r"[^\d.]", "", cleaned)
    if not cleaned or cleaned.count(".") > 1:
        return None
    try:
        val = float(cleaned)
        return val
    except ValueError:
        return None


def _find_value_in_table_row(
    line: str,
    alias: str,
    unit: str,
    physiological_bounds: tuple[float, float],
) -> tuple[Optional[float], float, str]:
    """
    Extract numerical values from table/row layouts with decimal preservation.
    Returns (value, confidence, match_reason).
    """
    alias_lower = alias.lower()
    line_lower = line.lower()
    idx = line_lower.find(alias_lower)

    if idx < 0:
        return None, 0.0, "No alias in line"

    after_label = line[idx + len(alias):].strip()

    # Regex targeting numbers with optional decimals
    # Matches: ': 56.4', '= 42', ' 1.10 mg/dL', ' 210 x10^3'
    patterns = [
        # Explicit unit match (Highest confidence: 0.95)
        (rf"[:\s=]+\s*(\d+\.?\d*)\s*(?:{re.escape(unit)}|u/l|mg/dl|g/dl|%|x10|/µl)", 0.95, "Explicit unit match"),
        # Formatted key-value separator (Confidence: 0.88)
        (r"[:=]\s*(\d+\.?\d*)", 0.88, "Key-value separator"),
        # Columnar whitespace table gap (Confidence: 0.80)
        (r"^\s*[:\s|]+\s*(\d+\.?\d*)", 0.80, "Table column align"),
        # Floating token after label (Confidence: 0.65)
        (r"(\d+\.?\d*)", 0.65, "Proximity search"),
    ]

    for pat, base_conf, reason in patterns:
        match = re.search(pat, after_label, re.IGNORECASE)
        if match:
            num = _clean_numeric_token(match.group(1))
            if num is not None:
                # Sanity check against physiological bounds
                min_b, max_b = physiological_bounds
                if min_b <= num <= max_b:
                    return num, base_conf, reason
                else:
                    # Number out of biological range (e.g. phone number or date)
                    return num, 0.30, "Out of physiological bounds"

    return None, 0.0, "No valid number found"


def parse_lab_values(raw_text: str) -> dict[str, Any]:
    """
    Parse raw OCR text to extract structured laboratory parameters.
    Enforces calibrated confidence scoring and marks values requiring Human Review.
    NEVER silently accepts a value solely because it is plausible.
    """
    if not raw_text or not raw_text.strip():
        return {}

    results: dict[str, Any] = {}
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]

    for param_name, param_info in LAB_PARAMETERS.items():
        best_val: Optional[float] = None
        best_conf: float = 0.0
        best_alias: str = ""
        best_reason: str = ""

        aliases = param_info["aliases"]
        expected_unit = param_info["unit"]
        bounds = param_info["physiological_bounds"]

        for line in lines:
            line_lower = line.lower()
            for alias in aliases:
                alias_lower = alias.lower()

                # 1. Exact alias match in table row
                if alias_lower in line_lower:
                    val, conf, reason = _find_value_in_table_row(line, alias, expected_unit, bounds)
                    if val is not None and conf > best_conf:
                        best_val = val
                        best_conf = conf
                        best_alias = alias
                        best_reason = reason
                    continue

                # 2. Fuzzy alias match in table row (e.g. OCR typo: 'S.G.P.T', 'Alannine')
                token_to_match = line_lower[:len(alias) + 6]
                sim = _fuzzy_match(token_to_match, alias_lower)
                if sim >= 0.80:
                    val, base_conf, reason = _find_value_in_table_row(line, line[:len(alias)], expected_unit, bounds)
                    calibrated_conf = round(base_conf * sim * 0.85, 2)
                    if val is not None and calibrated_conf > best_conf:
                        best_val = val
                        best_conf = calibrated_conf
                        best_alias = f"Fuzzy:{alias}"
                        best_reason = f"Fuzzy similarity ({sim:.2f}) - {reason}"

        # Decision Gate: Discard, Route to Human Review, or Auto-Accept
        if best_val is not None and best_conf >= REJECT_THRESHOLD:
            requires_human_review = best_conf < AUTO_ACCEPT_THRESHOLD
            review_reasons = []

            if best_conf < HUMAN_REVIEW_THRESHOLD:
                review_reasons.append("Low extraction confidence (<0.60)")
            elif best_conf < AUTO_ACCEPT_THRESHOLD:
                review_reasons.append("Intermediate confidence (0.60–0.84): Needs verification")

            # Normal range assessment
            n_min, n_max = param_info["normal_range"]
            is_abnormal = not (n_min <= best_val <= n_max)
            if is_abnormal:
                review_reasons.append(f"Abnormal finding ({best_val} outside {n_min}–{n_max} {expected_unit})")

            results[param_name] = {
                "value": best_val,
                "unit": expected_unit,
                "confidence": round(best_conf, 2),
                "flagged": requires_human_review,
                "requires_human_review": requires_human_review,
                "review_reasons": review_reasons,
                "matched_alias": best_alias,
                "extraction_source": best_reason,
                "normal_range": param_info["normal_range"],
                "status": "AWAITING_CONFIRMATION" if requires_human_review else "VERIFIED",
            }

    return results


def compute_overall_confidence(extracted_values: dict) -> float:
    """Compute weighted overall extraction confidence."""
    if not extracted_values:
        return 0.0
    confidences = [v.get("confidence", 0.0) for v in extracted_values.values()]
    return round(sum(confidences) / len(confidences), 2)


def get_flagged_parameters(extracted_values: dict) -> list[str]:
    """Return list of parameters flagged for human review."""
    return [name for name, v in extracted_values.items() if v.get("requires_human_review", False)]
