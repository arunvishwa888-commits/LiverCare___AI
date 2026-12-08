"""
Plan Integration Service.

Connects the Stage Identification & Dynamic Care-Level Engine to the
existing Personalized Diet and Personalized Exercise Engines.

Ensures the existing plan systems receive enriched clinical context:
- care_level (0 to 4)
- disease_state
- steatosis_status
- fibrosis_risk
- clinical_review_required
- assessment_confidence
"""

import logging
from typing import Any, Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.patient import Patient
from app.services.stage_assessment_service import (
    assess_patient_stage,
    get_latest_assessment,
)

logger = logging.getLogger(__name__)


# Dietary principles tailored to each application Care Level
CARE_LEVEL_DIET_GUIDELINES: dict[int, dict[str, Any]] = {
    0: {
        "focus": "Primary Prevention & Metabolic Balance",
        "guidance": (
            "Maintain an antioxidant-rich Mediterranean dietary pattern. Prioritize whole "
            "grains, cruciferous vegetables, and extra virgin olive oil to support baseline "
            "hepatocyte health and prevent lipid accumulation."
        ),
        "sodium_limit_mg": 2400,
        "protein_priority": "Standard balanced lean protein (1.0 g/kg).",
        "key_nutrients": ["Antioxidants", "Soluble Fiber", "Polyphenols"],
    },
    1: {
        "focus": "Hepatic Steatosis Reversal & Weight Optimization",
        "guidance": (
            "Target a moderate 500 kcal deficit to promote 7-10% gradual weight reduction for "
            "steatosis resolution. Strictly eliminate high-fructose corn syrup and sugary beverages. "
            "Emphasize dietary choline, legumes, and omega-3 fatty acids."
        ),
        "sodium_limit_mg": 2300,
        "protein_priority": "High plant-based and lean protein (1.2 g/kg) to preserve muscle mass.",
        "key_nutrients": ["Choline", "Omega-3 Fatty Acids", "Beta-Glucan", "Coffee Polyphenols"],
    },
    2: {
        "focus": "Anti-Inflammatory Hepatic Stabilization",
        "guidance": (
            "Strict anti-inflammatory protocol: zero trans fats, refined flours, or processed meats. "
            "Strict alcohol cessation. Prioritize low glycemic index legumes, leafy greens, berries, "
            "and nuts to reduce liver enzyme elevation and insulin resistance."
        ),
        "sodium_limit_mg": 2200,
        "protein_priority": "Sustained lean protein (1.2–1.3 g/kg) distributed evenly across meals.",
        "key_nutrients": ["Vitamin E Sources", "Sulforaphane", "Monounsaturated Fats", "Low-GI Carbs"],
    },
    3: {
        "focus": "Advanced Fibrosis Protection & Sarcopenia Prevention",
        "guidance": (
            "Advanced hepatoprotective protocol: moderate sodium intake (< 2000-2300 mg/day). "
            "Adequate high-quality protein (1.2–1.5 g/kg) to safeguard against liver-related "
            "muscle wasting (sarcopenia). Clinical review recommended."
        ),
        "sodium_limit_mg": 2000,
        "protein_priority": "Elevated lean protein with branched-chain amino acid (BCAA) rich sources.",
        "key_nutrients": ["BCAAs", "Complex Carbohydrates", "Controlled Sodium", "Antioxidants"],
    },
    4: {
        "focus": "Cirrhosis Metabolic Support & Decompensation Prevention",
        "guidance": (
            "Doctor-supervised nutrition: strict sodium restriction (< 2000 mg/day) to prevent "
            "fluid retention/ascites. Frequent small meals with a mandatory late-evening snack "
            "(carbohydrate + protein) to prevent accelerated starvation and overnight sarcopenia."
        ),
        "sodium_limit_mg": 2000,
        "protein_priority": "High-protein (1.2–1.5 g/kg) with dairy/vegetable sources and late-evening snack.",
        "key_nutrients": ["Late Evening Complex Snack", "Strict Low Sodium", "Hydration Monitoring"],
    },
}

# Exercise intensity and safety constraints tailored to each Care Level
CARE_LEVEL_WORKOUT_GUIDELINES: dict[int, dict[str, Any]] = {
    0: {
        "intensity": "Moderate to Progressive",
        "modality": "Standard Aerobic & Strength Conditioning",
        "safety_notes": "Standard exertion guidelines apply. Hydrate adequately before and during sessions.",
        "valsalva_restricted": False,
    },
    1: {
        "intensity": "Moderate",
        "modality": "Steady Zone-2 Aerobic & Bodyweight Resistance",
        "safety_notes": (
            "Focus on sustained aerobic sessions (brisk walking, cycling) to stimulate hepatic fatty "
            "acid beta-oxidation. Combine with light-to-moderate resistance."
        ),
        "valsalva_restricted": False,
    },
    2: {
        "intensity": "Low-Impact Therapeutic",
        "modality": "Joint-Friendly Aerobic & Controlled Resistance",
        "safety_notes": (
            "Medical notice: Moderate care level active. Maintain low-impact aerobic activity (walking, "
            "swimming, stationary cycling) and avoid overexertion. Ensure complete hydration."
        ),
        "valsalva_restricted": False,
    },
    3: {
        "intensity": "Low-Impact Gentle",
        "modality": "Gentle Walking & Mobility Protocols",
        "safety_notes": (
            "Clinical Clearance Recommended: Advanced fibrosis concern. High-intensity lifts and heavy "
            "valsalva maneuvers (breath-holding under strain) are strictly omitted to prevent intra-abdominal "
            "pressure spikes. Focus on gentle walking, balance, and diaphragmatic breathing."
        ),
        "valsalva_restricted": True,
    },
    4: {
        "intensity": "Very Low / Supervised",
        "modality": "Restorative Mobility & Supervised Walking",
        "safety_notes": (
            "Physician Clearance Mandatory: Cirrhosis/Advanced care protocol. Exercise is restricted to "
            "gentle mobility, fall-prevention balance, and short leisurely walking under clinician supervision. "
            "Stop immediately if lightheaded, fatigued, or experiencing abdominal discomfort."
        ),
        "valsalva_restricted": True,
    },
}


async def get_care_level_context(patient: Patient, db: AsyncSession) -> dict[str, Any]:
    """
    Retrieve or compute the current care-level context for plan integration.
    Guarantees that a valid assessment exists.
    """
    assessment = await get_latest_assessment(patient.id, db)
    if not assessment:
        assessment = await assess_patient_stage(patient, db)

    return {
        "assessment_id": assessment.id,
        "care_level": assessment.care_level,
        "disease_state": assessment.disease_state,
        "steatosis_status": assessment.steatosis_status,
        "fibrosis_risk": assessment.fibrosis_risk,
        "confirmed_fibrosis_stage": assessment.confirmed_fibrosis_stage,
        "fib4_score": assessment.fib4_score,
        "apri_score": assessment.apri_score,
        "clinical_review_required": assessment.clinical_review_required,
        "assessment_confidence": assessment.assessment_confidence,
        "plan_update_required": assessment.plan_update_required,
        "stage_changed": assessment.stage_changed,
    }


def enrich_diet_plan_with_care_level(diet_plan: dict, care_context: dict[str, Any]) -> dict:
    """
    Enriches an existing generated meal plan with Care-Level context without
    replacing or breaking the existing meal database or structure.
    """
    level = care_context.get("care_level", 1)
    guidelines = CARE_LEVEL_DIET_GUIDELINES.get(level, CARE_LEVEL_DIET_GUIDELINES[1])

    enriched = dict(diet_plan)
    enriched["care_level_context"] = {
        "care_level": level,
        "disease_state": care_context.get("disease_state"),
        "steatosis_status": care_context.get("steatosis_status"),
        "fibrosis_risk": care_context.get("fibrosis_risk"),
        "clinical_review_required": care_context.get("clinical_review_required", False),
        "diet_focus": guidelines["focus"],
        "clinical_guidance": guidelines["guidance"],
        "sodium_limit_mg": guidelines["sodium_limit_mg"],
        "protein_priority": guidelines["protein_priority"],
        "key_nutrients": guidelines["key_nutrients"],
    }

    # Append care-level clinical reasoning to the overall explanation
    existing_explanation = enriched.get("explanation", "")
    enriched["explanation"] = (
        f"{existing_explanation} [Care Level {level} Active: {guidelines['focus']} — {guidelines['guidance']}]"
    )

    return enriched


def enrich_workout_plan_with_care_level(workout_plan: dict, care_context: dict[str, Any]) -> dict:
    """
    Enriches an existing generated workout plan with Care-Level intensity and safety rules
    without replacing or breaking the existing workout structure.
    """
    level = care_context.get("care_level", 1)
    guidelines = CARE_LEVEL_WORKOUT_GUIDELINES.get(level, CARE_LEVEL_WORKOUT_GUIDELINES[1])

    enriched = dict(workout_plan)
    enriched["care_level_context"] = {
        "care_level": level,
        "disease_state": care_context.get("disease_state"),
        "fibrosis_risk": care_context.get("fibrosis_risk"),
        "clinical_review_required": care_context.get("clinical_review_required", False),
        "target_intensity": guidelines["intensity"],
        "modality_recommendation": guidelines["modality"],
        "valsalva_restricted": guidelines["valsalva_restricted"],
    }

    # If Care Level >= 2, ensure safety_notes reflects the clinical guidelines
    if level >= 2:
        enriched["safety_notes"] = guidelines["safety_notes"]
        enriched["explanation"] = (
            f"Care Level {level} ({care_context.get('disease_state')}): "
            f"{guidelines['modality']} tailored to clinical safety protocols."
        )

    return enriched
