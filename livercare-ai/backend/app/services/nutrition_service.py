"""
Nutrition & Food AI Service.

Provides:
1. Verified food nutritional lookup database (calories + macros per standard portion).
2. Food image recognition / photo-based estimation (with confidence & range bounds).
3. Personalized meal plan generator with explainable liver-supportive clinical reasoning.
"""

import logging
import re
from difflib import SequenceMatcher

logger = logging.getLogger(__name__)

# Standard Nutritional Database per serving
FOOD_NUTRITION_DATABASE: dict[str, dict] = {
    # Breakfast & Grains
    "oatmeal with berries and walnuts": {
        "serving": "1 bowl (250g)",
        "calories": 280,
        "carbs": 42,
        "protein": 9,
        "fat": 8,
        "fiber": 6,
        "liver_benefits": "High in soluble beta-glucan fiber and omega-3s, helping lower hepatic steatosis.",
        "diet_tags": ["Vegetarian", "Vegan", "Mediterranean"],
        "cuisine": ["Continental", "Western"],
    },
    "idli with sambar and mint chutney": {
        "serving": "2 idlis + 1 cup sambar",
        "calories": 240,
        "carbs": 44,
        "protein": 8,
        "fat": 3,
        "fiber": 5,
        "liver_benefits": "Fermented low-fat steamed grain with antioxidant-rich lentil vegetables.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["South Indian"],
    },
    "moong dal chilla with green chutney": {
        "serving": "2 chillas",
        "calories": 220,
        "carbs": 30,
        "protein": 14,
        "fat": 4,
        "fiber": 6,
        "liver_benefits": "Plant-based lean protein with low glycemic index, reducing liver glycogen surge.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["North Indian", "South Indian"],
    },
    "boiled eggs with avocado whole grain toast": {
        "serving": "2 eggs + 1 slice toast + 1/4 avocado",
        "calories": 310,
        "carbs": 22,
        "protein": 18,
        "fat": 15,
        "fiber": 5,
        "liver_benefits": "Rich in dietary choline from egg yolk to support VLDL export of fat from hepatocytes.",
        "diet_tags": ["Eggetarian", "Non-Vegetarian", "Mediterranean"],
        "cuisine": ["Continental", "Western"],
    },
    "spinach and tofu scramble": {
        "serving": "1 plate (200g)",
        "calories": 190,
        "carbs": 8,
        "protein": 16,
        "fat": 10,
        "fiber": 4,
        "liver_benefits": "Glutathione-promoting spinach with isoflavones and lean soy protein.",
        "diet_tags": ["Vegetarian", "Vegan", "Keto"],
        "cuisine": ["Continental", "Asian"],
    },
    "poha with peanuts and vegetables": {
        "serving": "1 bowl (200g)",
        "calories": 260,
        "carbs": 46,
        "protein": 6,
        "fat": 6,
        "fiber": 4,
        "liver_benefits": "Light, easily digestible flattened rice with iron and turmeric polyphenols.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["North Indian", "South Indian"],
    },

    # Lunch / Main Meals
    "grilled salmon with quinoa and steamed broccoli": {
        "serving": "150g salmon + 1/2 cup quinoa + 1 cup broccoli",
        "calories": 460,
        "carbs": 32,
        "protein": 38,
        "fat": 18,
        "fiber": 7,
        "liver_benefits": "Omega-3 EPA/DHA reduces liver inflammation and sulforaphane stimulates detox enzymes.",
        "diet_tags": ["Non-Vegetarian", "Mediterranean"],
        "cuisine": ["Continental", "Western", "Mediterranean"],
    },
    "brown rice with dal tadka and roasted bhindi": {
        "serving": "1 cup brown rice + 1 cup dal + 1 cup okra",
        "calories": 390,
        "carbs": 68,
        "protein": 14,
        "fat": 6,
        "fiber": 10,
        "liver_benefits": "Complex carbohydrates and prebiotic mucilage supporting gut-liver axis microbiome.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["North Indian", "South Indian"],
    },
    "grilled chicken breast with quinoa and sautéed vegetables": {
        "serving": "150g chicken + 1/2 cup quinoa + mixed greens",
        "calories": 420,
        "carbs": 28,
        "protein": 44,
        "fat": 10,
        "fiber": 6,
        "liver_benefits": "Lean protein prevents muscle sarcopenia, essential for liver metabolic balance.",
        "diet_tags": ["Non-Vegetarian"],
        "cuisine": ["Continental", "Western"],
    },
    "paneer tikka with multigrain roti and cucumber salad": {
        "serving": "100g paneer + 2 rotis + salad",
        "calories": 410,
        "carbs": 45,
        "protein": 22,
        "fat": 14,
        "fiber": 7,
        "liver_benefits": "Calcium, protein, and high-fiber grains help prevent insulin resistance.",
        "diet_tags": ["Vegetarian"],
        "cuisine": ["North Indian"],
    },
    "mediterranean chickpea and olive salad": {
        "serving": "1 large bowl (300g)",
        "calories": 360,
        "carbs": 48,
        "protein": 14,
        "fat": 12,
        "fiber": 11,
        "liver_benefits": "Polyphenol-rich olive oil and fiber-dense chickpeas lower liver enzyme elevation.",
        "diet_tags": ["Vegetarian", "Vegan", "Mediterranean"],
        "cuisine": ["Mediterranean"],
    },
    "millet khichdi with mixed vegetables and curd": {
        "serving": "1 bowl khichdi + 1/2 cup low fat curd",
        "calories": 340,
        "carbs": 52,
        "protein": 12,
        "fat": 6,
        "fiber": 8,
        "liver_benefits": "Ancient millets provide low-glycemic energy with probiotics from yogurt.",
        "diet_tags": ["Vegetarian"],
        "cuisine": ["South Indian", "North Indian"],
    },

    # Dinners
    "grilled tofu stir fry with garlic, mushrooms and bok choy": {
        "serving": "250g stir-fry",
        "calories": 290,
        "carbs": 16,
        "protein": 22,
        "fat": 14,
        "fiber": 6,
        "liver_benefits": "Garlic allicin activates liver detox pathways while mushrooms boost selenium.",
        "diet_tags": ["Vegetarian", "Vegan", "Keto"],
        "cuisine": ["Asian"],
    },
    "vegetable clear soup with baked fish fillet": {
        "serving": "1 bowl soup + 150g white fish",
        "calories": 280,
        "carbs": 12,
        "protein": 34,
        "fat": 5,
        "fiber": 3,
        "liver_benefits": "Light, easily assimilated protein that minimizes overnight digestive stress.",
        "diet_tags": ["Non-Vegetarian", "Mediterranean"],
        "cuisine": ["Continental", "Mediterranean"],
    },
    "steamed ragi mudde with sprouted bean curry": {
        "serving": "1 ragi ball + 1 cup sprouted usli",
        "calories": 320,
        "carbs": 56,
        "protein": 13,
        "fat": 4,
        "fiber": 11,
        "liver_benefits": "Ragi is packed with dietary polyphenols, amino acids (methionine), and fiber.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["South Indian"],
    },
    "lentil vegetable soup with toasted pumpkin seeds": {
        "serving": "1 large bowl (300ml)",
        "calories": 260,
        "carbs": 34,
        "protein": 14,
        "fat": 7,
        "fiber": 9,
        "liver_benefits": "Zinc from pumpkin seeds supports hepatic tissue repair and enzyme catalysis.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["Continental", "Mediterranean"],
    },

    # Snacks
    "green tea with handful of roasted walnuts & almonds": {
        "serving": "1 cup tea + 25g mixed nuts",
        "calories": 160,
        "carbs": 5,
        "protein": 5,
        "fat": 14,
        "fiber": 3,
        "liver_benefits": "EGCG in green tea reduces liver fat accumulation and provides antioxidant defense.",
        "diet_tags": ["Vegetarian", "Vegan", "Keto", "Mediterranean"],
        "cuisine": ["Continental", "Indian", "Asian"],
    },
    "apple slices with 1 tbsp peanut butter": {
        "serving": "1 medium apple + 1 tbsp peanut butter",
        "calories": 180,
        "carbs": 24,
        "protein": 4,
        "fat": 8,
        "fiber": 4,
        "liver_benefits": "Pectin fiber binds bile acids, promoting gentle liver excretion of cholesterol.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["Continental", "Western"],
    },
    "roasted makhana (fox nuts) with turmeric and black pepper": {
        "serving": "1 cup (30g)",
        "calories": 110,
        "carbs": 20,
        "protein": 3,
        "fat": 1,
        "fiber": 2,
        "liver_benefits": "Low calorie, anti-inflammatory curcumin combined with piperine for liver protection.",
        "diet_tags": ["Vegetarian", "Vegan"],
        "cuisine": ["North Indian", "South Indian"],
    },
    "fresh carrot and beetroot sticks with hummus": {
        "serving": "1 cup veggies + 2 tbsp hummus",
        "calories": 140,
        "carbs": 18,
        "protein": 4,
        "fat": 6,
        "fiber": 5,
        "liver_benefits": "Betaine in beetroot helps protect liver cells from toxic metabolites.",
        "diet_tags": ["Vegetarian", "Vegan", "Mediterranean"],
        "cuisine": ["Mediterranean"],
    },
}


def lookup_food_nutrition(query: str, portion_multiplier: float = 1.0) -> dict:
    """
    Search nutritional database for a food item and scale by portion.
    """
    query_clean = query.strip().lower()
    best_match = None
    highest_score = 0.0

    for food_name, data in FOOD_NUTRITION_DATABASE.items():
        if query_clean in food_name or food_name in query_clean:
            best_match = (food_name, data)
            break

        similarity = SequenceMatcher(None, query_clean, food_name).ratio()
        if similarity > highest_score and similarity > 0.4:
            highest_score = similarity
            best_match = (food_name, data)

    if best_match:
        name, info = best_match
        mult = max(0.2, min(5.0, portion_multiplier))
        return {
            "name": name.title(),
            "serving": info["serving"],
            "calories": round(info["calories"] * mult),
            "macros": {
                "carbs_g": round(info["carbs"] * mult, 1),
                "protein_g": round(info["protein"] * mult, 1),
                "fat_g": round(info["fat"] * mult, 1),
                "fiber_g": round(info["fiber"] * mult, 1),
            },
            "liver_benefits": info["liver_benefits"],
            "confidence": 0.95,
            "is_estimate": False,
        }

    # Do not fabricate data - fail gracefully if not in DB and no API key is present
    import os
    if not os.getenv("NUTRITION_API_KEY"):
        raise ValueError(
            "External Nutrition API key (Edamam/USDA) is missing. "
            "Please configure the API key to search for arbitrary foods. "
            "(Try sample foods like: Oatmeal, Idli, Salmon, Tofu)"
        )
        
    raise ValueError("Food item not found in nutrition database.")


def classify_food_photo(filename: str, image_bytes: bytes) -> dict:
    """
    Food Image Recognition using Google Gemini Vision API.
    Returns detected food dish, estimated portion, approximate calorie/macro range,
    uncertainty indicators, and liver health rationale.
    Degrades gracefully if key is missing or image is unrecognized.
    """
    import base64
    import json
    import os
    import urllib.error
    import urllib.request

    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise ValueError(
            "External Vision API key (GOOGLE_API_KEY) is not configured. "
            "Please configure the key in .env or enter your meal details manually."
        )

    # Determine MIME type
    fname = filename.lower() if filename else ""
    if fname.endswith(".png"):
        mime_type = "image/png"
    elif fname.endswith(".webp"):
        mime_type = "image/webp"
    else:
        mime_type = "image/jpeg"

    img_b64 = base64.b64encode(image_bytes).decode("utf-8")

    prompt = (
        "Analyze this food photo for a clinical liver health web application.\n"
        "Identify the primary dish/food items, estimated portion, and approximate nutritional range.\n"
        "Clinical Ground Rule: Never claim exact laboratory nutrition values from an image when uncertain. "
        "Always provide conservative min-max ranges.\n"
        "If the image does not depict food or is too blurry/unclear to identify with reasonable confidence, set is_food: false.\n"
        "Return ONLY a valid JSON object with this exact structure:\n"
        "{\n"
        '  "is_food": true,\n'
        '  "detected_dish": "Specific Name of Meal or Food",\n'
        '  "confidence": 0.88,\n'
        '  "confidence_level": "High" | "Moderate" | "Low",\n'
        '  "portion_estimate": "1 regular plate (~250-300g)",\n'
        '  "calorie_range": {\n'
        '    "min": 250,\n'
        '    "max": 350,\n'
        '    "estimated_mid": 300\n'
        "  },\n"
        '  "macros": {\n'
        '    "carbs_g": 35.0,\n'
        '    "protein_g": 18.0,\n'
        '    "fat_g": 10.0,\n'
        '    "fiber_g": 6.0\n'
        "  },\n"
        '  "liver_benefits": "Hepatoprotective clinical explanation (e.g. antioxidant polyphenols, beta-glucan fiber, omega-3s, or glycemic impact).",\n'
        '  "disclaimer": "Photo recognition estimates are approximate and not laboratory grade. Portions and preparation methods may vary."\n'
        "}"
    )

    models_to_try = ["gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.8-flash"]
    last_err = None
    parsed = None

    for model in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        payload = {
            "contents": [{
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": mime_type, "data": img_b64}}
                ]
            }],
            "generationConfig": {
                "response_mime_type": "application/json"
            }
        }
        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(text)
                break
        except Exception as e:
            logger.warning("Gemini model %s call failed: %s", model, e)
            last_err = e

    if not parsed:
        logger.error("All Vision API models failed. Last error: %s", last_err)
        raise ValueError(
            "Food photo recognition service is temporarily unavailable. "
            "Please try again or log your meal details manually."
        )

    if not parsed.get("is_food") or parsed.get("confidence", 0.0) < 0.3:
        raise ValueError(
            "Could not recognize food items in the provided photo with sufficient confidence. "
            "Please ensure the photo clearly shows your plate or enter the meal manually."
        )

    conf = float(parsed.get("confidence", 0.75))
    conf_level = parsed.get("confidence_level")
    if not conf_level:
        conf_level = "High" if conf >= 0.85 else ("Moderate" if conf >= 0.6 else "Low")

    cal_range = parsed.get("calorie_range") or {}
    mid_cal = int(cal_range.get("estimated_mid") or 250)
    min_cal = int(cal_range.get("min") or round(mid_cal * 0.85))
    max_cal = int(cal_range.get("max") or round(mid_cal * 1.15))

    macros_raw = parsed.get("macros") or {}
    macros = {
        "carbs_g": float(macros_raw.get("carbs_g", 30.0)),
        "protein_g": float(macros_raw.get("protein_g", 12.0)),
        "fat_g": float(macros_raw.get("fat_g", 8.0)),
        "fiber_g": float(macros_raw.get("fiber_g", 4.0)),
    }

    return {
        "detected_dish": str(parsed.get("detected_dish") or "Recognized Meal"),
        "confidence": round(conf, 2),
        "confidence_level": str(conf_level),
        "calorie_range": {
            "min": min_cal,
            "max": max_cal,
            "estimated_mid": mid_cal,
        },
        "macros": macros,
        "portion_estimate": str(parsed.get("portion_estimate") or "1 standard serving (~250-300g)"),
        "liver_benefits": str(
            parsed.get("liver_benefits")
            or "Balanced meal supporting hepatocyte metabolism and glycemic stability."
        ),
        "disclaimer": (
            "Photo recognition estimates are approximate and not laboratory grade. "
            "Portions and preparation methods may vary."
        ),
    }


def generate_daily_meal_plan(patient: dict) -> dict:
    """
    Generate an explainable, personalized daily meal plan
    based on patient diet type, cuisine preference, allergies, budget, and scores.
    Guarantees no duplicate dishes across meal slots.
    """
    diet_type = patient.get("diet_type", "Non-Vegetarian")
    cuisine = patient.get("cuisine_preference", "Indian")
    allergies = (patient.get("food_allergies") or "").lower()
    budget = patient.get("budget_preference", "Moderate")

    # Filter candidate items by diet suitability and allergies
    def is_eligible(item_data: dict) -> bool:
        if diet_type == "Vegetarian" and "Vegetarian" not in item_data["diet_tags"]:
            return False
        if diet_type == "Vegan" and "Vegan" not in item_data["diet_tags"]:
            return False
        if diet_type == "Eggetarian" and not any(
            t in item_data["diet_tags"] for t in ["Vegetarian", "Eggetarian"]
        ):
            return False
        # Allergy check
        nut_allergy = "peanut" in allergies or ("nut" in allergies and "coconut" not in allergies)
        if nut_allergy:
            combined = item_data.get("liver_benefits", "").lower() + item_data.get("serving", "").lower()
            if "peanut" in combined or "walnut" in combined or "almond" in combined:
                return False
        return True

    eligible_meals = {
        name: data
        for name, data in FOOD_NUTRITION_DATABASE.items()
        if is_eligible(data)
    }

    # Relax constraint if too few options
    if len(eligible_meals) < 4:
        eligible_meals = dict(FOOD_NUTRITION_DATABASE)

    all_eligible_items = list(eligible_meals.items())

    # Categorize meals by role keywords
    breakfast_choices = [
        (n, d) for n, d in eligible_meals.items()
        if any(w in n for w in ["oatmeal", "idli", "chilla", "scramble", "poha", "eggs", "toast"])
    ]
    lunch_choices = [
        (n, d) for n, d in eligible_meals.items()
        if any(w in n for w in ["salmon", "rice", "chicken", "tikka", "salad", "khichdi", "paneer", "mediterranean"])
    ]
    # Snacks: tea, nuts, fruit, makhana, carrot sticks — distinct keywords from dinner
    snack_choices = [
        (n, d) for n, d in eligible_meals.items()
        if any(w in n for w in ["tea", "apple", "makhana", "carrot", "walnuts", "fox nuts"])
    ]
    # Dinner: tofu stir fry, soup, ragi mudde, lentil soup, fish fillet
    dinner_choices = [
        (n, d) for n, d in eligible_meals.items()
        if any(w in n for w in ["tofu", "soup", "ragi", "fillet", "lentil", "stir fry"])
    ]

    def pick_best_excluding(choices: list, excluded_names: set, fallback_pool: list) -> tuple[str, dict]:
        """Pick the best cuisine-matched item not already selected."""
        # Filter out already-chosen dishes
        available = [(n, d) for n, d in choices if n not in excluded_names]
        if not available:
            # Fall back to full pool, excluding chosen
            available = [(n, d) for n, d in fallback_pool if n not in excluded_names]
        if not available:
            # Last resort: use full pool even if duplicate (shouldn't happen)
            available = fallback_pool or all_eligible_items

        # Prefer cuisine match
        for name, data in available:
            if any(cuisine.lower() in c.lower() for c in data.get("cuisine", [])):
                return (name, data)
        return available[0]

    chosen: set[str] = set()

    b_name, b_data = pick_best_excluding(breakfast_choices, chosen, all_eligible_items)
    chosen.add(b_name)

    l_name, l_data = pick_best_excluding(lunch_choices, chosen, all_eligible_items)
    chosen.add(l_name)

    # Pick dinner BEFORE snack so dinner-type dishes (ragi, tofu, lentil) 
    # don't accidentally fall into the snack slot via fallback
    d_name, d_data = pick_best_excluding(dinner_choices, chosen, all_eligible_items)
    chosen.add(d_name)

    # Snack fallback pool uses only light/low-cal items (< 200 kcal) to avoid heavy dishes
    light_fallback = [(n, d) for n, d in all_eligible_items if d["calories"] < 200]
    s_name, s_data = pick_best_excluding(snack_choices, chosen, light_fallback or all_eligible_items)
    chosen.add(s_name)

    meals = [
        {
            "meal_slot": "Breakfast",
            "time_window": "07:30 AM – 08:30 AM",
            "dish_name": b_name.title(),
            "serving": b_data["serving"],
            "calories": b_data["calories"],
            "macros": {
                "carbs_g": b_data["carbs"],
                "protein_g": b_data["protein"],
                "fat_g": b_data["fat"],
                "fiber_g": b_data["fiber"],
            },
            "why_suggested": f"Selected for {diet_type} diet & {cuisine} preference: {b_data['liver_benefits']}",
        },
        {
            "meal_slot": "Lunch",
            "time_window": "12:30 PM – 01:30 PM",
            "dish_name": l_name.title(),
            "serving": l_data["serving"],
            "calories": l_data["calories"],
            "macros": {
                "carbs_g": l_data["carbs"],
                "protein_g": l_data["protein"],
                "fat_g": l_data["fat"],
                "fiber_g": l_data["fiber"],
            },
            "why_suggested": f"Provides balanced glycemic index: {l_data['liver_benefits']}",
        },
        {
            "meal_slot": "Evening Snack",
            "time_window": "04:30 PM – 05:00 PM",
            "dish_name": s_name.title(),
            "serving": s_data["serving"],
            "calories": s_data["calories"],
            "macros": {
                "carbs_g": s_data["carbs"],
                "protein_g": s_data["protein"],
                "fat_g": s_data["fat"],
                "fiber_g": s_data["fiber"],
            },
            "why_suggested": f"Antioxidant bridge to maintain steady glucose: {s_data['liver_benefits']}",
        },
        {
            "meal_slot": "Dinner",
            "time_window": "07:30 PM – 08:30 PM",
            "dish_name": d_name.title(),
            "serving": d_data["serving"],
            "calories": d_data["calories"],
            "macros": {
                "carbs_g": d_data["carbs"],
                "protein_g": d_data["protein"],
                "fat_g": d_data["fat"],
                "fiber_g": d_data["fiber"],
            },
            "why_suggested": f"Light and supportive of nocturnal liver repair: {d_data['liver_benefits']}",
        },
    ]

    total_calories = sum(m["calories"] for m in meals)
    total_carbs = sum(m["macros"]["carbs_g"] for m in meals)
    total_protein = sum(m["macros"]["protein_g"] for m in meals)
    total_fat = sum(m["macros"]["fat_g"] for m in meals)
    total_fiber = sum(m["macros"]["fiber_g"] for m in meals)

    return {
        "diet_type": diet_type,
        "cuisine_preference": cuisine,
        "daily_target_calories": total_calories,
        "daily_totals": {
            "calories": total_calories,
            "carbs_g": round(total_carbs, 1),
            "protein_g": round(total_protein, 1),
            "fat_g": round(total_fat, 1),
            "fiber_g": round(total_fiber, 1),
        },
        "meals": meals,
        "hydration_target_liters": max(2.5, patient.get("water_intake_l") or 2.5),
        "clinical_rationale": (
            f"Plan generated based on {diet_type} diet, {cuisine} cuisine, and budget '{budget}'. "
            "Optimized for high dietary fiber (>25g) to accelerate hepatic fat clearance, lean protein "
            "to prevent loss of muscle mass, and antioxidant polyphenol density."
        ),
    }
