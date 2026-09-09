"""
Lab report parser: extracts known lab parameters from raw OCR text
using regex patterns and fuzzy matching.

Returns structured key/value pairs with confidence scores.
Flags uncertain extractions instead of guessing.
"""

import logging
import re
from difflib import SequenceMatcher

logger = logging.getLogger(__name__)

# Known lab parameters with their aliases and expected units
LAB_PARAMETERS: dict[str, dict] = {
    "ALT": {
        "aliases": ["ALT", "SGPT", "Alanine Aminotransferase", "Alanine Transaminase"],
        "unit": "U/L",
        "normal_range": (7, 56),
    },
    "AST": {
        "aliases": ["AST", "SGOT", "Aspartate Aminotransferase", "Aspartate Transaminase"],
        "unit": "U/L",
        "normal_range": (10, 40),
    },
    "ALP": {
        "aliases": ["ALP", "Alkaline Phosphatase"],
        "unit": "U/L",
        "normal_range": (44, 147),
    },
    "GGT": {
        "aliases": ["GGT", "Gamma GT", "Gamma-Glutamyl Transferase", "Gamma Glutamyl Transpeptidase"],
        "unit": "U/L",
        "normal_range": (9, 48),
    },
    "Total Bilirubin": {
        "aliases": ["Total Bilirubin", "T.Bil", "T. Bilirubin", "Bilirubin Total", "Bilirubin (Total)"],
        "unit": "mg/dL",
        "normal_range": (0.1, 1.2),
    },
    "Direct Bilirubin": {
        "aliases": ["Direct Bilirubin", "D.Bil", "D. Bilirubin", "Conjugated Bilirubin", "Bilirubin Direct"],
        "unit": "mg/dL",
        "normal_range": (0.0, 0.3),
    },
    "Albumin": {
        "aliases": ["Albumin", "Serum Albumin"],
        "unit": "g/dL",
        "normal_range": (3.5, 5.5),
    },
    "Total Protein": {
        "aliases": ["Total Protein", "T.Protein", "Protein Total", "Serum Protein"],
        "unit": "g/dL",
        "normal_range": (6.0, 8.3),
    },
    "Platelet Count": {
        "aliases": ["Platelet Count", "Platelets", "PLT", "Platelet"],
        "unit": "x10^3/µL",
        "normal_range": (150, 400),
    },
    "Hemoglobin": {
        "aliases": ["Hemoglobin", "Hb", "Hgb", "Haemoglobin"],
        "unit": "g/dL",
        "normal_range": (12.0, 17.5),
    },
    "INR": {
        "aliases": ["INR", "International Normalized Ratio", "PT/INR"],
        "unit": "",
        "normal_range": (0.8, 1.2),
    },
    "Total Cholesterol": {
        "aliases": ["Total Cholesterol", "T.Chol", "Cholesterol Total", "Cholesterol"],
        "unit": "mg/dL",
        "normal_range": (0, 200),
    },
    "HDL": {
        "aliases": ["HDL", "HDL Cholesterol", "HDL-C", "High Density Lipoprotein"],
        "unit": "mg/dL",
        "normal_range": (40, 60),
    },
    "LDL": {
        "aliases": ["LDL", "LDL Cholesterol", "LDL-C", "Low Density Lipoprotein"],
        "unit": "mg/dL",
        "normal_range": (0, 100),
    },
    "Triglycerides": {
        "aliases": ["Triglycerides", "TG", "Trigs", "Triglyceride"],
        "unit": "mg/dL",
        "normal_range": (0, 150),
    },
    "Fasting Glucose": {
        "aliases": ["Fasting Glucose", "FBS", "Fasting Blood Sugar", "Glucose Fasting", "Fasting Blood Glucose"],
        "unit": "mg/dL",
        "normal_range": (70, 100),
    },
    "HbA1c": {
        "aliases": ["HbA1c", "Glycated Hemoglobin", "A1C", "Glycosylated Hemoglobin", "Hemoglobin A1c"],
        "unit": "%",
        "normal_range": (4.0, 5.6),
    },
    "Creatinine": {
        "aliases": ["Creatinine", "Serum Creatinine", "S.Creatinine", "Creat"],
        "unit": "mg/dL",
        "normal_range": (0.7, 1.3),
    },
}

# Confidence thresholds
HIGH_CONFIDENCE = 0.85
MEDIUM_CONFIDENCE = 0.60


def _fuzzy_match(text: str, target: str) -> float:
    """Compute similarity ratio between two strings (case-insensitive)."""
    return SequenceMatcher(None, text.lower(), target.lower()).ratio()


def _find_value_near_label(text: str, label_position: int, window: int = 80) -> tuple[float | None, float]:
    """
    Search for a numeric value near a label position in the text.
    Returns (value, confidence).
    """
    search_region = text[label_position : label_position + window]

    # Pattern: look for numbers (including decimals) after colon, equals, spaces, or tabs
    patterns = [
        r'[:\s=]+\s*(\d+\.?\d*)',        # label: 72 or label = 72
        r'\s+(\d+\.?\d*)\s*(?:U/L|mg/dL|g/dL|%|x10|/µL)',  # 72 U/L
        r'\s+(\d+\.?\d*)\s',              # just a number after whitespace
    ]

    for pattern in patterns:
        match = re.search(pattern, search_region)
        if match:
            try:
                value = float(match.group(1))
                return value, HIGH_CONFIDENCE
            except ValueError:
                continue

    return None, 0.0


def parse_lab_values(raw_text: str) -> dict:
    """
    Parse raw OCR text to extract known lab parameters.

    Returns a dict of:
    {
        "parameter_name": {
            "value": <float>,
            "unit": "<unit>",
            "confidence": <0.0-1.0>,
            "flagged": <bool>   # True if low confidence
        },
        ...
    }
    """
    if not raw_text or not raw_text.strip():
        return {}

    results: dict = {}
    text_lower = raw_text.lower()
    lines = raw_text.split("\n")

    for param_name, param_info in LAB_PARAMETERS.items():
        best_match = None
        best_confidence = 0.0
        best_value = None

        for alias in param_info["aliases"]:
            alias_lower = alias.lower()

            # Strategy 1: Direct substring search
            pos = text_lower.find(alias_lower)
            if pos >= 0:
                value, conf = _find_value_near_label(raw_text, pos)
                if value is not None and conf > best_confidence:
                    best_value = value
                    best_confidence = conf
                    best_match = alias
                continue

            # Strategy 2: Line-by-line fuzzy matching
            for line in lines:
                line_stripped = line.strip()
                if not line_stripped:
                    continue

                similarity = _fuzzy_match(
                    line_stripped[: len(alias) + 10],  # check beginning of line
                    alias,
                )

                if similarity >= 0.75:
                    # Found a fuzzy match — try to extract value from this line
                    value_match = re.search(r'(\d+\.?\d*)', line_stripped[len(alias) - 5:])
                    if value_match:
                        try:
                            value = float(value_match.group(1))
                            conf = similarity * 0.9  # Slightly reduce confidence for fuzzy
                            if conf > best_confidence:
                                best_value = value
                                best_confidence = conf
                                best_match = alias
                        except ValueError:
                            pass

        if best_value is not None and best_confidence > 0.3:
            flagged = best_confidence < MEDIUM_CONFIDENCE
            results[param_name] = {
                "value": best_value,
                "unit": param_info["unit"],
                "confidence": round(best_confidence, 2),
                "flagged": flagged,
                "matched_alias": best_match,
            }

    return results


def compute_overall_confidence(extracted_values: dict) -> float:
    """Compute overall extraction confidence as average of individual confidences."""
    if not extracted_values:
        return 0.0
    confidences = [v.get("confidence", 0) for v in extracted_values.values()]
    return round(sum(confidences) / len(confidences), 2)


def get_flagged_parameters(extracted_values: dict) -> list[str]:
    """Return list of parameter names that were flagged as uncertain."""
    return [name for name, v in extracted_values.items() if v.get("flagged", False)]
