"""
Rule-based health scoring service.

Computes 0-100 scores for: Liver Health, Lifestyle, Nutrition, Exercise,
Hydration, Sleep, Medication Adherence, Lab Trend, and Overall Progress.

Each score is transparent and explainable — the factors list shows why.
"""

import logging

logger = logging.getLogger(__name__)


def _clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


def compute_liver_health_score(patient: dict, latest_labs: dict) -> dict:
    """Score liver health from lab values (LFT markers)."""
    score = 80.0  # baseline
    factors: list[str] = []

    alt = latest_labs.get("ALT", {}).get("value")
    ast = latest_labs.get("AST", {}).get("value")
    alp = latest_labs.get("ALP", {}).get("value")
    ggt = latest_labs.get("GGT", {}).get("value")
    t_bil = latest_labs.get("Total Bilirubin", {}).get("value")
    albumin = latest_labs.get("Albumin", {}).get("value")

    if alt is not None:
        if alt > 56:
            score -= min((alt - 56) * 0.5, 25)
            factors.append(f"ALT elevated at {alt} U/L (normal <56)")
        elif alt <= 40:
            score += 5
            factors.append(f"ALT normal at {alt} U/L")

    if ast is not None:
        if ast > 40:
            score -= min((ast - 40) * 0.5, 20)
            factors.append(f"AST elevated at {ast} U/L (normal <40)")
        else:
            factors.append(f"AST normal at {ast} U/L")

    if ggt is not None and ggt > 48:
        score -= min((ggt - 48) * 0.3, 15)
        factors.append(f"GGT elevated at {ggt} U/L")

    if t_bil is not None and t_bil > 1.2:
        score -= min((t_bil - 1.2) * 10, 15)
        factors.append(f"Total Bilirubin elevated at {t_bil} mg/dL")

    if albumin is not None and albumin < 3.5:
        score -= (3.5 - albumin) * 15
        factors.append(f"Albumin low at {albumin} g/dL (normal >3.5)")

    if not any([alt, ast, alp, ggt, t_bil, albumin]):
        score = 50.0
        factors.append("No lab data available — upload a report for accurate scoring")

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_lifestyle_score(patient: dict) -> dict:
    """Score lifestyle habits."""
    score = 70.0
    factors: list[str] = []

    alcohol = patient.get("alcohol_consumption", "None")
    smoking = patient.get("smoking_status", "Non-Smoker")
    stress = patient.get("stress_level", "Moderate")

    if "None" in alcohol or "Teetotaler" in alcohol:
        score += 15
        factors.append("No alcohol consumption — excellent for liver health")
    elif "Occasional" in alcohol:
        score += 5
        factors.append("Occasional alcohol — moderate impact")
    elif "Frequent" in alcohol:
        score -= 20
        factors.append("Frequent alcohol consumption — significant liver risk factor")

    if smoking == "Non-Smoker":
        score += 10
        factors.append("Non-smoker — positive health factor")
    elif smoking == "Current Smoker":
        score -= 15
        factors.append("Active smoking — increases oxidative stress on liver")

    if stress == "High":
        score -= 10
        factors.append("High stress level — can contribute to inflammation")
    elif stress == "Low":
        score += 5
        factors.append("Low stress — supportive of overall health")

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_nutrition_score(patient: dict) -> dict:
    """Score nutrition habits."""
    score = 65.0
    factors: list[str] = []

    sugary = patient.get("sugary_drink_frequency", "Rarely")
    fried = patient.get("fried_food_frequency", "Rarely")
    diet_type = patient.get("diet_type", "Non-Vegetarian")

    if "Never" in sugary or "Rarely" in sugary:
        score += 10
        factors.append("Low sugary drink intake — reduces fatty liver risk")
    elif "Daily" in sugary:
        score -= 15
        factors.append("Daily sugary drinks — high fructose increases liver fat")

    if "Never" in fried or "Rarely" in fried:
        score += 10
        factors.append("Low fried food intake — supports liver health")
    elif "Daily" in fried:
        score -= 15
        factors.append("Daily fried food — contributes to fat accumulation")

    if diet_type in ("Vegetarian", "Vegan", "Mediterranean"):
        score += 5
        factors.append(f"{diet_type} diet — generally liver-friendly")

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_exercise_score(patient: dict) -> dict:
    """Score exercise habits."""
    score = 50.0
    factors: list[str] = []

    freq = patient.get("exercise_frequency", "None")
    activity = patient.get("daily_activity_level", "Moderate")
    minutes = patient.get("available_minutes_per_day", 30)

    if "5+" in freq:
        score += 30
        factors.append("Exercising 5+ times/week — excellent")
    elif "3-4" in freq:
        score += 20
        factors.append("Exercising 3-4 times/week — good frequency")
    elif "1-2" in freq:
        score += 10
        factors.append("Exercising 1-2 times/week — room for improvement")
    else:
        factors.append("No regular exercise — physical activity helps reduce liver fat")

    if "Sedentary" in activity:
        score -= 10
        factors.append("Sedentary daily activity — try to add movement breaks")
    elif "Very Active" in activity:
        score += 10

    if minutes >= 45:
        score += 5

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_hydration_score(patient: dict) -> dict:
    """Score hydration."""
    score = 60.0
    factors: list[str] = []

    water = patient.get("water_intake_l", 2.0)

    if water >= 3.0:
        score = 95.0
        factors.append(f"Excellent hydration at {water}L/day")
    elif water >= 2.5:
        score = 85.0
        factors.append(f"Good hydration at {water}L/day")
    elif water >= 2.0:
        score = 70.0
        factors.append(f"Adequate hydration at {water}L/day — aim for 2.5-3L")
    elif water >= 1.5:
        score = 50.0
        factors.append(f"Below recommended hydration at {water}L/day")
    else:
        score = 30.0
        factors.append(f"Poor hydration at {water}L/day — increase water intake")

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_sleep_score(patient: dict) -> dict:
    """Score sleep quality and duration."""
    score = 60.0
    factors: list[str] = []

    hours = patient.get("sleep_hours", 7.0)
    quality = patient.get("sleep_quality", "Good")

    if 7 <= hours <= 9:
        score += 20
        factors.append(f"Healthy sleep duration at {hours} hours")
    elif 6 <= hours < 7:
        score += 5
        factors.append(f"Slightly below optimal sleep at {hours} hours")
    elif hours < 6:
        score -= 15
        factors.append(f"Insufficient sleep at {hours} hours — aim for 7-9 hours")
    elif hours > 9:
        score += 10
        factors.append(f"Extended sleep at {hours} hours")

    if quality in ("Restful", "Excellent", "Restful / Excellent"):
        score += 15
        factors.append("Excellent sleep quality")
    elif quality == "Good":
        score += 10
    elif "Poor" in quality or "Insomnia" in quality:
        score -= 15
        factors.append("Poor sleep quality — disrupted sleep affects liver repair cycles")

    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_medication_adherence_score(patient: dict) -> dict:
    """Stub: medication adherence tracking will be added when medication logging exists."""
    has_meds = bool(patient.get("current_medications", "").strip())
    if has_meds:
        return {
            "score": 50.0,
            "factors": ["Medication adherence tracking not yet active — log your doses to improve this score"],
        }
    return {
        "score": 100.0,
        "factors": ["No medications reported — no adherence tracking needed"],
    }


def compute_lab_trend_score(trends: list[dict]) -> dict:
    """Score lab trends (improving vs worsening markers)."""
    if not trends:
        return {
            "score": 50.0,
            "factors": ["No lab trend data available — upload at least two reports"],
        }

    improving = 0
    worsening = 0
    factors: list[str] = []

    liver_params = {"ALT", "AST", "ALP", "GGT", "Total Bilirubin"}
    for trend in trends:
        param = trend.get("parameter", "")
        direction = trend.get("direction", "unchanged")
        delta = trend.get("delta", 0)

        if param in liver_params:
            if direction == "decreased" and param != "Albumin":
                improving += 1
                factors.append(f"{param} decreased by {abs(delta)} — improving")
            elif direction == "increased" and param != "Albumin":
                worsening += 1
                factors.append(f"{param} increased by {abs(delta)} — worsening")

    total = improving + worsening
    if total == 0:
        return {"score": 50.0, "factors": ["No significant liver marker changes detected"]}

    score = 50 + (improving - worsening) / total * 40
    return {"score": round(_clamp(score), 1), "factors": factors}


def compute_all_scores(patient: dict, latest_labs: dict, trends: list[dict]) -> dict:
    """
    Compute all health scores and an overall progress score.
    Returns a dict with each score category containing score + factors.
    """
    liver = compute_liver_health_score(patient, latest_labs)
    lifestyle = compute_lifestyle_score(patient)
    nutrition = compute_nutrition_score(patient)
    exercise = compute_exercise_score(patient)
    hydration = compute_hydration_score(patient)
    sleep = compute_sleep_score(patient)
    medication = compute_medication_adherence_score(patient)
    lab_trend = compute_lab_trend_score(trends)

    # Overall progress: weighted average
    weights = {
        "liver_health": 0.25,
        "lifestyle": 0.15,
        "nutrition": 0.15,
        "exercise": 0.10,
        "hydration": 0.05,
        "sleep": 0.10,
        "medication_adherence": 0.05,
        "lab_trend": 0.15,
    }

    scores_map = {
        "liver_health": liver,
        "lifestyle": lifestyle,
        "nutrition": nutrition,
        "exercise": exercise,
        "hydration": hydration,
        "sleep": sleep,
        "medication_adherence": medication,
        "lab_trend": lab_trend,
    }

    overall = sum(
        scores_map[key]["score"] * weight for key, weight in weights.items()
    )
    overall_factors = [
        f for s in scores_map.values() for f in s["factors"][:1]  # top factor from each
    ]

    scores_map["overall_progress"] = {
        "score": round(_clamp(overall), 1),
        "factors": overall_factors,
    }

    return scores_map
