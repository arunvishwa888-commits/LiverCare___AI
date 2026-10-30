"""
Fibrosis Scoring Service.

Implements validated, evidence-grounded non-invasive liver fibrosis calculators:
1. FIB-4 Index (Fibrosis-4)
   Formula: (Age [years] × AST [U/L]) / (Platelets [10^9/L or 10^3/µL] × √ALT [U/L])
   Citation:
   - Sterling RK, Lissen E, Clumeck N, et al. Development of a simple noninvasive
     index to predict significant fibrosis in patients with HIV/HCV coinfection.
     Hepatology. 2006;43(6):1317-1325.
   - Shah AG, Lydecker A, Murray K, et al. Comparison of noninvasive markers of
     fibrosis in patients with nonalcoholic fatty liver disease. Clin Gastroenterol
     Hepatol. 2009;7(10):1104-1112.
   - McPherson S, Hardy T, Dufour JF, et al. Age as a confounding factor for the
     accurate non-invasive diagnosis of advanced NAFLD fibrosis. Am J Gastroenterol.
     2017;112(5):740-751.
   - Rinella ME, Neuschwander-Tetri BA, Siddiqui MS, et al. AASLD Practice Guidance
     on the clinical assessment and management of nonalcoholic fatty liver disease.
     Hepatology. 2023;77(5):1797-1835.

2. APRI (AST to Platelet Ratio Index)
   Formula: [(AST / AST_ULN) × 100] / Platelets [10^9/L or 10^3/µL]
   Citation:
   - Wai CT, Greenson JK, Fontana RJ, et al. A simple noninvasive index can predict
     both significant fibrosis and cirrhosis in patients with chronic hepatitis C.
     Hepatology. 2003;38(2):518-526.
   - Lin ZH, Xin YN, Dong QJ, et al. Performance of the aspartate aminotransferase-to-
     platelet ratio index for the staging of hepatitis C-related fibrosis:
     an updated meta-analysis. Hepatology. 2011;53(3):726-736.

3. De Ritis Ratio (AST/ALT)
   Formula: AST / ALT
   Citation:
   - De Ritis F, Coltorti M, Giusti G. An enzymic test for the diagnosis of viral
     hepatitis: the transaminase serum activities. Clin Chim Acta. 1957;2(1):70-74.

These algorithms serve solely as risk-stratification tools within clinical decision
support and do not replace histopathologic biopsy or transient elastography.
"""

import math
from typing import Any, Optional


# =====================================================================
# Configuration-Based Cutoff Thresholds (Published Guidelines)
# =====================================================================

GUIDELINE_METADATA: dict[str, str] = {
    "version": "AASLD-2023 / EASL-2021",
    "last_reviewed": "2026-10-30",
    "primary_reference": "Rinella et al. Hepatology 2023;77:1797-1835",
    "samd_disclaimer": (
        "Non-invasive calculators (FIB-4, APRI, De Ritis) are validated risk-stratification aids. "
        "They do not replace elastography, histology, or clinical evaluation."
    ),
}

FIB4_THRESHOLDS: dict[str, Any] = {
    # Standard adult cutoff (< 65 years old)
    "standard": {
        "low": 1.30,      # High Negative Predictive Value (>90%) for ruling out F3-F4
        "high": 2.67,     # High Positive Predictive Value for advanced fibrosis (F3-F4)
    },
    # Age-adjusted cutoff for elderly (>= 65 years old) to prevent false positives
    "elderly": {
        "age_threshold": 65,
        "low": 2.00,      # Adjusted lower cutoff recommended by AASLD/EASL guidelines
        "high": 2.67,
    },
}

APRI_THRESHOLDS: dict[str, float] = {
    "low": 0.50,          # High NPV for ruling out significant fibrosis (F2-F4)
    "high": 1.50,         # High risk of significant fibrosis (F2-F4)
    "cirrhosis": 2.00,    # High specificity for cirrhosis (F4)
}

# Standard Upper Limit of Normal (ULN) for AST
DEFAULT_AST_ULN = 40.0
GENDER_AST_ULN = {
    "female": 35.0,
    "male": 40.0,
}


def calculate_fib4(
    age: Optional[int],
    ast: Optional[float],
    alt: Optional[float],
    platelet_count: Optional[float],
) -> Optional[float]:
    """
    Calculate the FIB-4 non-invasive fibrosis index.
    
    Formula: (Age × AST) / (Platelet Count × √ALT)
    Platelet count must be in 10^3/µL (e.g. 210 for 210,000/µL).
    Guards strictly against None, zero, negative numbers, and math overflow.
    """
    if age is None or ast is None or alt is None or platelet_count is None:
        return None

    try:
        age_val = int(age)
        ast_val = float(ast)
        alt_val = float(alt)
        plt_val = float(platelet_count)
    except (ValueError, TypeError):
        return None

    if age_val <= 0 or ast_val <= 0.0 or alt_val <= 0.0 or plt_val <= 0.0:
        return None

    try:
        score = (age_val * ast_val) / (plt_val * math.sqrt(alt_val))
        return round(float(score), 2)
    except (ZeroDivisionError, ValueError, OverflowError):
        return None


def calculate_apri(
    ast: Optional[float],
    platelet_count: Optional[float],
    gender: Optional[str] = None,
    custom_uln: Optional[float] = None,
) -> Optional[float]:
    """
    Calculate the APRI (AST to Platelet Ratio Index).
    
    Formula: [(AST / AST_ULN) × 100] / Platelet Count
    Platelet count must be in 10^3/µL.
    Guards strictly against None, zero, negative numbers, and math overflow.
    """
    if ast is None or platelet_count is None:
        return None

    try:
        ast_val = float(ast)
        plt_val = float(platelet_count)
    except (ValueError, TypeError):
        return None

    if ast_val <= 0.0 or plt_val <= 0.0:
        return None

    uln = custom_uln or (
        GENDER_AST_ULN.get((gender or "").lower(), DEFAULT_AST_ULN)
    )

    if uln <= 0.0:
        uln = DEFAULT_AST_ULN

    try:
        score = ((ast_val / uln) * 100.0) / plt_val
        return round(float(score), 2)
    except (ZeroDivisionError, ValueError, OverflowError):
        return None


def calculate_ast_alt_ratio(
    ast: Optional[float],
    alt: Optional[float],
) -> Optional[float]:
    """
    Calculate the De Ritis Ratio (AST/ALT).
    Ratios > 1.0 or > 2.0 can indicate advanced fibrosis or alcoholic etiology.
    Guards strictly against None, zero, negative numbers, and division by zero.
    """
    if ast is None or alt is None:
        return None

    try:
        ast_val = float(ast)
        alt_val = float(alt)
    except (ValueError, TypeError):
        return None

    if ast_val <= 0.0 or alt_val <= 0.0:
        return None

    try:
        return round(float(ast_val / alt_val), 2)
    except (ZeroDivisionError, ValueError, OverflowError):
        return None


def interpret_fib4(score: Optional[float], age: Optional[int]) -> dict[str, str]:
    """
    Interpret FIB-4 score based on published age-adjusted cutoffs.
    """
    if score is None or age is None:
        return {
            "risk": "Unknown",
            "clinical_significance": "Insufficient data to compute FIB-4.",
            "recommendation": "Obtain baseline LFT and platelet count.",
        }

    thresholds = (
        FIB4_THRESHOLDS["elderly"]
        if age >= FIB4_THRESHOLDS["elderly"]["age_threshold"]
        else FIB4_THRESHOLDS["standard"]
    )
    low_cutoff = thresholds["low"]
    high_cutoff = thresholds["high"]

    if score < low_cutoff:
        return {
            "risk": "Low",
            "clinical_significance": (
                f"FIB-4 of {score} is below the {low_cutoff} cutoff. "
                "High negative predictive value (>90%) for advanced fibrosis (F3-F4)."
            ),
            "recommendation": "Routine monitoring; lifestyle optimization and repeat scoring in 1-2 years.",
        }
    elif score <= high_cutoff:
        return {
            "risk": "Intermediate",
            "clinical_significance": (
                f"FIB-4 of {score} falls in the indeterminate/intermediate range ({low_cutoff}–{high_cutoff}). "
                "Advanced fibrosis cannot be excluded non-invasively."
            ),
            "recommendation": "Secondary non-invasive assessment (e.g. FibroScan/VCTE or ELF) or hepatology review.",
        }
    else:
        return {
            "risk": "High",
            "clinical_significance": (
                f"FIB-4 of {score} exceeds the {high_cutoff} cutoff. "
                "High probability of advanced liver fibrosis (F3-F4)."
            ),
            "recommendation": "Hepatology consultation and elastography/liver specialist evaluation recommended.",
        }


def interpret_apri(score: Optional[float]) -> dict[str, str]:
    """
    Interpret APRI score based on standard cutoffs.
    """
    if score is None:
        return {
            "risk": "Unknown",
            "clinical_significance": "Insufficient data to compute APRI.",
            "recommendation": "Obtain AST and platelet count.",
        }

    low_cutoff = APRI_THRESHOLDS["low"]
    high_cutoff = APRI_THRESHOLDS["high"]
    cirrhosis_cutoff = APRI_THRESHOLDS["cirrhosis"]

    if score < low_cutoff:
        return {
            "risk": "Low",
            "clinical_significance": (
                f"APRI of {score} is below {low_cutoff}. "
                "Effectively rules out significant fibrosis with high confidence."
            ),
            "recommendation": "Standard metabolic and lifestyle management.",
        }
    elif score <= high_cutoff:
        return {
            "risk": "Intermediate",
            "clinical_significance": (
                f"APRI of {score} is in the intermediate zone ({low_cutoff}–{high_cutoff}). "
                "Potential moderate fibrosis (F1-F2)."
            ),
            "recommendation": "Correlate with FIB-4 and imaging. Consider hepatology follow-up.",
        }
    elif score < cirrhosis_cutoff:
        return {
            "risk": "High",
            "clinical_significance": (
                f"APRI of {score} exceeds {high_cutoff}. "
                "Suggests significant to advanced fibrosis (F2-F3 or higher)."
            ),
            "recommendation": "Clinical review and diagnostic elastography recommended.",
        }
    else:
        return {
            "risk": "High",
            "clinical_significance": (
                f"APRI of {score} is >= {cirrhosis_cutoff}. "
                "High specificity for advanced fibrosis or cirrhosis (F4)."
            ),
            "recommendation": "Urgent hepatology evaluation and cirrhosis screening recommended.",
        }
