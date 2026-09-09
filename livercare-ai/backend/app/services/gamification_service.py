"""
Gamification & Healthy Plate Builder Service.

Rules:
- Game XP and achievements are strictly for engagement and wellness gamification.
- XP and game rewards are logically decoupled from clinical health scores.
"""

import logging
from typing import Any

logger = logging.getLogger(__name__)

LEVEL_THRESHOLDS = [
    {"level": 1, "title": "Liver Apprentice", "min_xp": 0, "max_xp": 150},
    {"level": 2, "title": "Health Explorer", "min_xp": 151, "max_xp": 350},
    {"level": 3, "title": "Vitality Guardian", "min_xp": 351, "max_xp": 650},
    {"level": 4, "title": "Hepatoprotective Champion", "min_xp": 651, "max_xp": 1100},
    {"level": 5, "title": "Cellular Wellness Master", "min_xp": 1101, "max_xp": 1800},
    {"level": 6, "title": "Grand Liver Luminary", "min_xp": 1801, "max_xp": 999999},
]

AVAILABLE_BADGES = [
    {
        "badge_id": "first_plate",
        "badge_name": "First Plate Built",
        "badge_icon": "🥗",
        "description": "Crafted and scored your very first balanced healthy plate.",
        "category": "nutrition",
    },
    {
        "badge_id": "green_champion",
        "badge_name": "Green Guardian",
        "badge_icon": "🥦",
        "description": "Included 2 or more leafy greens/cruciferous veggies in one meal.",
        "category": "nutrition",
    },
    {
        "badge_id": "fiber_dynamo",
        "badge_name": "Fiber Dynamo",
        "badge_icon": "🌾",
        "description": "Built a meal with over 10g of dietary soluble fiber.",
        "category": "nutrition",
    },
    {
        "badge_id": "omega3_boost",
        "badge_name": "Omega-3 Shield",
        "badge_icon": "🥑",
        "description": "Added anti-inflammatory healthy fats (walnuts, salmon, or chia).",
        "category": "nutrition",
    },
    {
        "badge_id": "hydration_hero",
        "badge_name": "Hydration Hero",
        "badge_icon": "💧",
        "description": "Paired your meal with pure water or antioxidant green tea.",
        "category": "lifestyle",
    },
    {
        "badge_id": "master_builder",
        "badge_name": "Plate Master (90+ Score)",
        "badge_icon": "🌟",
        "description": "Scored an exceptional 90+ on nutritional balance and liver support.",
        "category": "achievement",
    },
]


def calculate_level(total_xp: int) -> dict:
    """Calculate current player level, title, and progress percentage."""
    current_tier = LEVEL_THRESHOLDS[0]
    for tier in LEVEL_THRESHOLDS:
        if total_xp >= tier["min_xp"]:
            current_tier = tier

    # Calculate percentage progress to next level
    min_xp = current_tier["min_xp"]
    max_xp = current_tier["max_xp"]

    if max_xp >= 999999:
        progress_pct = 100
        xp_needed = 0
    else:
        tier_range = max_xp - min_xp
        tier_earned = max(0, total_xp - min_xp)
        progress_pct = min(100, round((tier_earned / tier_range) * 100))
        xp_needed = max(0, max_xp - total_xp + 1)

    return {
        "total_xp": total_xp,
        "level": current_tier["level"],
        "title": current_tier["title"],
        "progress_percent": progress_pct,
        "xp_to_next_level": xp_needed,
    }


def score_healthy_plate(components: dict) -> dict:
    """
    Score player's custom plate components:
    components: {
      "vegetables": ["Broccoli", "Spinach"],
      "protein": ["Grilled Tofu" or "Salmon"],
      "grains": ["Quinoa" or "Brown Rice"],
      "healthy_fats": ["Olive Oil" or "Walnuts"],
      "fruit": ["Blueberries"],
      "hydration": "Water" or "Green Tea" or "None",
    }
    """
    veggies = components.get("vegetables", [])
    protein = components.get("protein", [])
    grains = components.get("grains", [])
    fats = components.get("healthy_fats", [])
    fruit = components.get("fruit", [])
    hydration = components.get("hydration", "Water")

    score = 40.0
    strengths: list[str] = []
    improvements: list[str] = []
    badges_earned_candidates: list[str] = ["first_plate"]

    # 1. Vegetables check (ideal: at least 2 portions or 50% plate)
    if len(veggies) >= 2:
        score += 25
        strengths.append("Excellent veggie variety: Half the plate dedicated to antioxidant plant foods.")
        badges_earned_candidates.append("green_champion")
    elif len(veggies) == 1:
        score += 15
        strengths.append("Vegetables included for micronutrient density.")
        improvements.append("Aim for at least 2 colorful vegetables to reach the ideal 50% plate portion.")
    else:
        improvements.append("No vegetables added! High-fiber greens stimulate liver detox pathways.")

    # 2. Lean Protein check
    if protein:
        score += 15
        p_name = protein[0].lower() if isinstance(protein, list) else str(protein).lower()
        if any(w in p_name for w in ["salmon", "tofu", "chicken", "dal", "paneer", "egg", "chickpea"]):
            score += 5
            strengths.append(f"High-quality lean protein ({protein[0] if isinstance(protein, list) else protein}) prevents muscle wasting.")
            if "salmon" in p_name or "tofu" in p_name:
                badges_earned_candidates.append("omega3_boost")
    else:
        improvements.append("Missing a protein source — essential for hepatic enzyme synthesis.")

    # 3. Whole Grains check
    if grains:
        g_name = grains[0].lower() if isinstance(grains, list) else str(grains).lower()
        if any(w in g_name for w in ["quinoa", "brown rice", "oats", "millet", "ragi", "multigrain"]):
            score += 10
            strengths.append(f"Complex whole grain ({grains[0] if isinstance(grains, list) else grains}) provides steady low-GI energy.")
        else:
            score += 5
            improvements.append("Prefer whole grains (quinoa, millets, brown rice) over refined white flours.")
    else:
        score += 5  # low carb is acceptable

    # 4. Healthy Fats & Antioxidants
    if fats:
        score += 10
        strengths.append("Added monounsaturated/omega-3 healthy fats to enhance fat-soluble vitamin absorption.")
        badges_earned_candidates.append("omega3_boost")

    # 5. Hydration
    if hydration in ["Water", "Green Tea", "Lemon Water"]:
        score += 5
        strengths.append(f"Optimal fluid pairing ({hydration}) supports renal and bile clearance.")
        badges_earned_candidates.append("hydration_hero")
    elif hydration in ["Soda", "Sugary Juice"]:
        score -= 15
        improvements.append("Sugary beverages spike fructose rapidly in the liver. Switch to water or green tea.")

    # Clamp score
    final_score = min(100, max(10, round(score)))

    # Estimate macros
    est_calories = 380 + (len(veggies) * 35) + (len(protein) * 140) + (len(grains) * 120) + (len(fats) * 80)
    est_fiber = (len(veggies) * 3.5) + (len(grains) * 3.0) + (len(fruit) * 2.5)

    if est_fiber >= 10:
        badges_earned_candidates.append("fiber_dynamo")

    if final_score >= 90:
        grade = "S"
        xp_earned = 120
        badges_earned_candidates.append("master_builder")
    elif final_score >= 75:
        grade = "A"
        xp_earned = 90
    elif final_score >= 60:
        grade = "B"
        xp_earned = 60
    else:
        grade = "C"
        xp_earned = 40

    return {
        "meal_score": final_score,
        "grade": grade,
        "xp_earned": xp_earned,
        "strengths": strengths,
        "improvements": improvements,
        "nutrition_breakdown": {
            "estimated_calories": est_calories,
            "estimated_fiber_g": round(est_fiber, 1),
            "carbs_pct": 45,
            "protein_pct": 30,
            "fat_pct": 25,
        },
        "badge_candidates": badges_earned_candidates,
    }
