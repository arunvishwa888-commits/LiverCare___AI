"""
Voice AI Service supporting English, Tamil, and Hindi.

Provides:
1. Natural language understanding for liver health questions, voice meal logging, and daily routine queries.
2. Multi-lingual response generation with educational liver health knowledge.
3. Voice-to-Action parsing (e.g., extracting food items from spoken meals).
"""

import json
import logging
import os
import re
import urllib.error
import urllib.request
from typing import Any

from app.services.rag_service import (
    generate_rag_response,
    retrieve_relevant_guidelines,
)

from app.core.voice_config import VOICE_PROFILES

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = [
    {
        "code": "en",
        "locale": "en-US",
        "name": "English",
        "native_name": "English",
        "icon": "🇬🇧",
        "tts_voice": VOICE_PROFILES["en"]["default_voice"],
        "available_voices": VOICE_PROFILES["en"]["available_voices"],
        "sample_prompts": [
            "What does ALT mean?",
            "Show my previous lab report",
            "Give me today's home workout",
            "Can I eat this food?",
        ],
    },
    {
        "code": "ta",
        "locale": "ta-IN",
        "name": "Tamil",
        "native_name": "தமிழ்",
        "icon": "🇮🇳",
        "tts_voice": VOICE_PROFILES["ta"]["default_voice"],
        "available_voices": VOICE_PROFILES["ta"]["available_voices"],
        "sample_prompts": [
            "கல்லீரல் ஆரோக்கியத்திற்கு என்ன உணவுகள் நல்லது?",
            "காலை உணவு பதிவு செய்: 2 இட்லி, சாம்பார் மற்றும் கிரீன் டீ",
            "கொழுப்பு கல்லீரல் குணமாக என்ன செய்ய வேண்டும்?",
            "என் இன்றைய உடற்பயிற்சி திட்டம் என்ன?",
        ],
    },
    {
        "code": "hi",
        "locale": "hi-IN",
        "name": "Hindi",
        "native_name": "हिंदी",
        "icon": "🇮🇳",
        "tts_voice": VOICE_PROFILES["hi"]["default_voice"],
        "available_voices": VOICE_PROFILES["hi"]["available_voices"],
        "sample_prompts": [
            "फैटी लिवर के लिए क्या खाना चाहिए?",
            "नाश्ता लॉग करें: दलिया, बादाम और ग्रीन टी",
            "लिवर एंजाइम्स कम करने के घरेलू उपाय क्या हैं?",
            "मेरा आज का रूटीन क्या है?",
        ],
    },
]

# Curated Liver Health Knowledge Base in 3 Languages (Grounded Fallback)
KNOWLEDGE_BASE = {
    "en": {
        "alt_explanation": (
            "ALT (Alanine Aminotransferase) is a key enzyme primarily located inside liver cells. "
            "Healthy upper limits of normal are 29-33 U/L for men and 19-25 U/L for women. "
            "Elevated ALT indicates hepatocellular stress, hepatic inflammation, or fat accumulation."
        ),
        "lab_report": (
            "Your previous laboratory profile tracks ALT, AST, Alkaline Phosphatase, Total Bilirubin, and Platelets. "
            "Maintaining an AST/ALT ratio below 1.0 and normal platelet counts indicates favorable liver cell preservation."
        ),
        "fatty_liver_foods": (
            "For fatty liver support, focus on cruciferous vegetables like broccoli and spinach, "
            "omega-3 rich foods like walnuts and salmon, whole grains like oats and quinoa, and 2-3 cups of black coffee "
            "or green tea without added sugar. Avoid high-fructose corn syrup, deep-fried snacks, and alcohol."
        ),
        "coffee_benefit": (
            "Yes! Moderate black coffee consumption (2-3 cups daily without sugar) has strong clinical evidence "
            "for lowering ALT and AST liver enzymes and slowing hepatic fibrosis progression."
        ),
        "exercise_liver": (
            "Aim for 150 to 200 minutes per week of moderate aerobic exercise (brisk walking, cycling) combined with gentle "
            "resistance training. Regular physical activity reduces liver fat even without major weight loss."
        ),
        "general_advice": (
            "Maintaining optimal hydration (2.5L water/day), a Mediterranean-style high-fiber diet, and 7-8 hours of "
            "restorative sleep provides the best foundation for liver cell regeneration."
        ),
    },
    "ta": {
        "alt_explanation": (
            "ALT (அலனைன் அமினோட்ரான்ஸ்ஃபெரேஸ்) என்பது கல்லீரல் செல்களில் உள்ள முதன்மை என்சைம். "
            "ஆண்களுக்கு 29-33 U/L மற்றும் பெண்களுக்கு 19-25 U/L வரை ஆரோக்கியமான அளவு. ALT அதிகரித்தால் கல்லீரல் வீக்கம் அல்லது கொழுப்பைக் குறிக்கிறது."
        ),
        "lab_report": (
            "உங்கள் முந்தைய ரத்த பரிசோதனையில் ALT, AST, பிலிரூபின் மற்றும் பிளேட்லெட் அளவுகள் கல்லீரல் செயல்பாட்டைக் காட்டுகின்றன. "
            "ஆரோக்கியமான உணவு மற்றும் நடைபயிற்சி மூலம் இவற்றை சீராக்கலாம்."
        ),
        "fatty_liver_foods": (
            "கொழுப்பு கல்லீரலுக்கு ப்ரோக்கோலி, கீரை வகைகள், வால்நட்ஸ், ஓட்ஸ், சிறுதானியங்கள் (கேழ்வரகு, தினை) மற்றும் "
            "சர்க்கரை இல்லாத கிரீன் டீ அல்லது பிளாக் காபி மிகவும் நல்லது. வறுத்த உணவுகள், இனிப்பு பானங்கள் மற்றும் மதுபானங்களைத் தவிர்க்கவும்."
        ),
        "coffee_benefit": (
            "ஆம்! சர்க்கரை சேர்க்காத பிளாக் காபி கல்லீரல் என்சைம்களை (ALT/AST) குறைக்க உதவுகிறது மற்றும் கல்லீரல் வீக்கத்தைத் தடுக்கிறது."
        ),
        "exercise_liver": (
            "வாரத்திற்கு 150 நிமிடங்கள் விறுவிறுப்பான நடைபயிற்சி அல்லது யோகா செய்வது கல்லீரலில் உள்ள கொழுப்பை வேகமாக குறைக்க உதவும்."
        ),
        "general_advice": (
            "தினமும் 2.5 லிட்டர் தண்ணீர் குடிப்பது, நார்ச்சத்து மிகுந்த உணவுகளை உண்பது மற்றும் 7-8 மணிநேர ஆழ்ந்த தூக்கம் கல்லீரல் செல்கள் புதுப்பிக்க உதவும்."
        ),
    },
    "hi": {
        "alt_explanation": (
            "ALT (एलानिन एमिनोट्रांसफेरेज) लिवर कोशिकाओं में पाया जाने वाला प्रमुख एंजाइम है। "
            "स्वस्थ सीमा पुरुषों के लिए 29-33 U/L और महिलाओं के लिए 19-25 U/L है। इसका बढ़ना लिवर में सूजन या फैट का संकेत देता है।"
        ),
        "lab_report": (
            "आपकी पिछली लैब रिपोर्ट में ALT, AST, बिलीरुबिन और प्लेटलेट्स शामिल हैं। "
            "संतुलित आहार और नियमित व्यायाम से लिवर एंजाइम्स को नियंत्रित रखा जा सकता है।"
        ),
        "fatty_liver_foods": (
            "फैटी लिवर में हरी पत्तेदार सब्जियां, पालक, ब्रोकली, अखरोट, दलिया, बाजरा और बिना चीनी की ग्रीन टी या ब्लैक कॉफी बहुत फायदेमंद हैं। "
            "तले-भुने खाद्य पदार्थ, मीठे पेय और शराब से पूरी तरह परहेज करें।"
        ),
        "coffee_benefit": (
            "जी हां! बिना चीनी की ब्लैक कॉफी लिवर एंजाइम्स (ALT/AST) को कम करने और लिवर की सूजन घटाने में चिकित्सकीय रूप से मददगार साबित हुई है।"
        ),
        "exercise_liver": (
            "सप्ताह में कम से कम 150 मिनट तेज चलना या हल्का व्यायाम लिवर की चर्बी को 20 से 30 प्रतिशत तक कम कर सकता है।"
        ),
        "general_advice": (
            "रोजाना 2.5 से 3 लीटर पानी पिएं, फाइबर युक्त आहार लें और 7-8 घंटे की अच्छी नींद लें ताकि लिवर सेल्स का पुनर्जनन हो सके।"
        ),
    },
}

DISCLAIMER_BY_LANG = {
    "en": "LiverCare Voice AI provides lifestyle and educational support. It does not replace a doctor's advice.",
    "ta": "LiverCare Voice AI வாழ்க்கை முறை வழிகாட்டுதலை மட்டுமே வழங்குகிறது. இது மருத்துவ ஆலோசனையை மாற்றாது.",
    "hi": "LiverCare Voice AI केवल शैक्षिक और जीवनशैली मार्गदर्शन प्रदान करता है। यह डॉक्टरी सलाह का विकल्प नहीं है।",
}


def parse_voice_meal_intent(transcript: str, lang: str = "en") -> dict | None:
    """
    Check if the user is explicitly asking to log a meal via voice.
    Differentiates between food questions ("Can I eat this food?") and logging commands ("Log breakfast: oatmeal").
    """
    text_lower = transcript.lower().strip()

    # Guard 1: Direct questions or informational inquiries are NOT meal logging commands
    question_starters = (
        "can i", "can we", "should i", "is it", "is ", "what can", "what should",
        "what to", "how to", "why", "do you", "tell me", "explain", "help",
        "என்ன", "சாப்பிடலாமா", "நல்லதா", "क्या", "खा सकते हैं", "खाना चाहिए"
    )
    if any(text_lower.startswith(q) for q in question_starters) or "?" in transcript:
        return None

    # Guard 2: Explicit logging command triggers
    explicit_log_triggers = {
        "en": ["log", "record", "track", "i ate", "i had", "had for breakfast", "had for lunch", "had for dinner", "ate for"],
        "ta": ["பதிவு செய்", "நான் சாப்பிட்டது", "காலை உணவாக", "மதிய உணவாக", "இரவு உணவாக"],
        "hi": ["लॉग करें", "दर्ज करें", "मैंने खाया", "नाश्ते में लिया", "दोपहर के खाने में खाया"],
    }

    triggers = explicit_log_triggers.get(lang, explicit_log_triggers["en"])
    if not any(t in text_lower for t in triggers):
        return None

    # Detect meal slot
    meal_type = "breakfast"
    if any(w in text_lower for w in ["breakfast", "காலை", "नाश्ता"]):
        meal_type = "breakfast"
    elif any(w in text_lower for w in ["lunch", "மதிய", "दोपहर"]):
        meal_type = "lunch"
    elif any(w in text_lower for w in ["dinner", "இரவு", "रात"]):
        meal_type = "dinner"
    elif any(w in text_lower for w in ["snack", "tea", "டீ", "चाय"]):
        meal_type = "snack"

    # Identify recognized items
    dishes = []
    if any(w in text_lower for w in ["oat", "oatmeal", "दलिया", "ஓட்ஸ்"]):
        dishes.append({"name": "Oatmeal with Walnuts", "calories": 280, "carbs": 42, "protein": 9, "fat": 8, "fiber": 6})
    if any(w in text_lower for w in ["idli", "இட்லி", "इडली"]):
        dishes.append({"name": "Idli with Sambar", "calories": 240, "carbs": 44, "protein": 8, "fat": 3, "fiber": 5})
    if any(w in text_lower for w in ["rice", "dal", "சாதம்", "சாம்பார்", "दाल", "चावल"]):
        dishes.append({"name": "Brown Rice & Dal Tadka", "calories": 380, "carbs": 64, "protein": 14, "fat": 6, "fiber": 9})
    if any(w in text_lower for w in ["tea", "green tea", "கிரீன் டீ", "ग्रीन टी", "चाय"]):
        dishes.append({"name": "Antioxidant Green Tea", "calories": 5, "carbs": 1, "protein": 0, "fat": 0, "fiber": 0})
    if any(w in text_lower for w in ["salad", "சாலட்", "सलाद"]):
        dishes.append({"name": "Mediterranean Salad", "calories": 180, "carbs": 14, "protein": 5, "fat": 8, "fiber": 6})

    # Clean description for custom food
    clean_dish_name = re.sub(
        r"^(log|record|track|i ate|i had|காலை உணவு பதிவு செய்|लॉग करें|दर्ज करें)\s*:?\s*",
        "",
        text_lower,
        flags=re.IGNORECASE,
    ).strip()

    if not dishes:
        dishes.append({
            "name": clean_dish_name.capitalize() or "Logged Meal",
            "calories": 300,
            "carbs": 40,
            "protein": 10,
            "fat": 8,
            "fiber": 4,
        })

    total_cal = sum(d["calories"] for d in dishes)
    total_carbs = sum(d["carbs"] for d in dishes)
    total_protein = sum(d["protein"] for d in dishes)
    total_fat = sum(d["fat"] for d in dishes)
    total_fiber = sum(d["fiber"] for d in dishes)

    return {
        "meal_type": meal_type,
        "input_method": "voice",
        "food_items": [
            {
                "name": d["name"],
                "portion": "1 serving",
                "calories": d["calories"],
                "macros": {
                    "carbs": d["carbs"],
                    "protein": d["protein"],
                    "fat": d["fat"],
                    "fiber": d["fiber"],
                },
            }
            for d in dishes
        ],
        "estimated_calories": total_cal,
        "estimated_macros": {
            "carbs_g": total_carbs,
            "protein_g": total_protein,
            "fat_g": total_fat,
            "fiber_g": total_fiber,
        },
        "confidence": 0.95,
        "notes": f"Logged via Voice AI ({lang.upper()})",
    }


def call_gemini_voice_assistant(
    transcript: str,
    lang: str,
    patient: dict,
    latest_labs: dict,
    guidelines: list[dict],
    clinical_context: dict | None = None,
) -> str | None:
    """
    Call Gemini Generative AI grounded in clinical hepatology guidelines and patient telemetry.
    Returns natural language text formatted for text-to-speech audio playback.
    """
    api_key = os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        return None

    lang_map = {
        "en": "English",
        "ta": "Tamil (தமிழ் script)",
        "hi": "Hindi (हिंदी Devanagari script)",
    }
    target_lang = lang_map.get(lang, "English")

    name = patient.get("name", "Patient")
    age = patient.get("age", "N/A")
    gender = patient.get("gender", "N/A")
    condition = patient.get("disease_type") or ("Liver Condition" if patient.get("existing_liver_disease") else "General Liver Health")
    bmi = patient.get("bmi", "N/A")
    diet = patient.get("diet_type", "balanced Mediterranean")

    lab_markers = []
    for k, v in latest_labs.items():
        if isinstance(v, dict) and "value" in v:
            lab_markers.append(f"{k}: {v['value']} {v.get('unit', '')}")
        elif isinstance(v, (int, float, str)):
            lab_markers.append(f"{k}: {v}")
    lab_str = ", ".join(lab_markers) if lab_markers else "No recent blood test recorded"

    # Enriched context extracts
    scores = (clinical_context or {}).get("scores") or {}
    overall_score = scores.get("overall_liver_health_score", 78)
    risk = (clinical_context or {}).get("risk") or {}
    risk_cat = risk.get("risk_category", "Moderate Risk")
    top_factors = [f.get("feature", "") for f in risk.get("top_contributing_factors", []) if isinstance(f, dict)]
    top_factors_str = ", ".join(top_factors[:3]) if top_factors else "Biomarker enzyme elevation"

    today_w = (clinical_context or {}).get("today_workout") or {}
    w_focus = today_w.get("focus", "Aerobic Fat Clearance & Mobility")
    w_duration = today_w.get("duration_mins", 30)
    w_exercises = [ex.get("name", "") for ex in today_w.get("exercises", []) if isinstance(ex, dict)]
    w_ex_str = ", ".join(w_exercises) if w_exercises else "Gentle Walking, Box Breathing"

    meal_plan = (clinical_context or {}).get("meal_plan") or {}
    daily_meals = meal_plan.get("daily_meals", {}) if isinstance(meal_plan, dict) else {}
    breakfast = daily_meals.get("breakfast", {}).get("dish", "Oatmeal with berries and walnuts")
    lunch = daily_meals.get("lunch", {}).get("dish", "Moong dal chilla with salad")
    dinner = daily_meals.get("dinner", {}).get("dish", "Steamed vegetables with brown rice")

    guideline_snippets = "\n".join([f"- {g.get('title')}: {g.get('content')}" for g in guidelines]) or "AASLD/EASL Hepatology Management"

    system_prompt = (
        f"You are the LiverCare AI Voice Companion, a warm, compassionate, and clinically grounded personal liver health coach.\n\n"
        f"PATIENT CONTEXT:\n"
        f"- Patient: {name}, Age: {age}, Gender: {gender}, Condition: {condition}, BMI: {bmi}, Diet: {diet}\n"
        f"- Latest Blood Biomarkers: {lab_str}\n"
        f"- Liver Health Score: {overall_score} out of 100 ({risk_cat}). Key drivers: {top_factors_str}.\n"
        f"- Today's Scheduled Workout: {w_focus} ({w_duration} minutes). Key exercises: {w_ex_str}.\n"
        f"- Today's Recommended Meals: Breakfast: {breakfast}; Lunch: {lunch}; Dinner: {dinner}.\n\n"
        f"CLINICAL GUIDELINES:\n{guideline_snippets}\n\n"
        f"VOICE ASSISTANT RULES:\n"
        f"1. Directly answer the user's question: \"{transcript}\".\n"
        f"2. Language: Respond in {target_lang}. If Tamil or Hindi, write completely and naturally in native script ({target_lang}).\n"
        f"3. Style: Plain everyday spoken language. Short, conversational sentences. No unexplained medical jargon. Friendly and reassuring.\n"
        f"4. Length: Exactly 2 to 3 complete, finished sentences. Never stop mid-thought.\n"
        f"5. Health Score questions: State their actual score ({overall_score}/100) and explain why in encouraging everyday terms.\n"
        f"6. Food questions: If asked what to eat today, recommend their assigned meals ({breakfast}, {lunch}, {dinner}). If asked about fried food or junk food, explain why deep-frying and trans fats strain liver cells and suggest healthy baked or air-fried options.\n"
        f"7. Workout questions: Tell them their exact scheduled workout ({w_focus}, {w_duration} mins, {w_ex_str}).\n"
        f"8. Lab questions: Explain their specific values ({lab_str}) simply against normal baselines.\n"
        f"9. Audio format: NEVER use markdown headers, asterisks (*), bullet characters, or literature citation brackets ([1], [2]). Format naturally for smooth audio reading."
    )

    models_to_try = ["gemini-1.5-flash", "gemini-2.0-flash"]
    for model in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": system_prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 300,
            },
        }
        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                candidates = data.get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    text = "".join(p.get("text", "") for p in parts if "text" in p).strip()
                    if text:
                        # Strip any markdown or citation brackets for clean speech
                        clean_text = re.sub(r"[*#_`\[\]]", "", text)
                        clean_text = re.sub(r"\[\d+\]", "", clean_text)
                        clean_text = re.sub(r"\s+", " ", clean_text).strip()
                        return clean_text
        except urllib.error.HTTPError as e:
            logger.warning(f"Voice LLM model {model} HTTP error {e.code}: {e}")
            if e.code in [400, 401, 403, 404]:
                # Non-retriable auth or model error: break quickly to let fast local clinical engine answer
                break
        except Exception as e:
            logger.warning(f"Voice LLM model {model} attempt failed: {e}")
            break

    return None


def process_voice_query(
    transcript: str,
    lang: str = "en",
    patient: dict | None = None,
    latest_labs: dict | None = None,
    clinical_context: dict | None = None,
) -> dict:
    """
    Process spoken voice query in English, Tamil, or Hindi.
    Returns structured answer, intent, audio-friendly text, and optional action.
    """
    patient_data = patient or {}
    labs_data = latest_labs or {}
    text_clean = transcript.strip().lower()
    kb = KNOWLEDGE_BASE.get(lang, KNOWLEDGE_BASE["en"])
    disclaimer = DISCLAIMER_BY_LANG.get(lang, DISCLAIMER_BY_LANG["en"])

    # 1. Check for Voice Meal Log Intent
    meal_log_data = parse_voice_meal_intent(transcript, lang)
    if meal_log_data:
        meal_type_raw = meal_log_data.get("meal_type", "meal")
        if lang == "ta":
            ta_names = {"breakfast": "காலை உணவு", "lunch": "மதிய உணவு", "dinner": "இரவு உணவு", "snack": "சிற்றுண்டி"}
            ta_meal_label = ta_names.get(meal_type_raw, "உணவு")
            answer = (
                f"உங்கள் {ta_meal_label} வெற்றிகரமாக பதிவு செய்யப்பட்டது! "
                f"({meal_log_data['estimated_calories']} கலோரிகள், {meal_log_data['estimated_macros']['fiber_g']}g நார்ச்சத்து)."
            )
        elif lang == "hi":
            hi_names = {"breakfast": "नाश्ता", "lunch": "दोपहर का भोजन", "dinner": "रात का भोजन", "snack": "स्नैक"}
            hi_meal_label = hi_names.get(meal_type_raw, "भोजन")
            answer = (
                f"आपका {hi_meal_label} सफलतापूर्वक दर्ज कर लिया गया है! "
                f"({meal_log_data['estimated_calories']} कैलोरी, {meal_log_data['estimated_macros']['fiber_g']}g फाइबर)।"
            )
        else:
            answer = (
                f"Successfully logged your {meal_type_raw} "
                f"({meal_log_data['estimated_calories']} kcal, {meal_log_data['estimated_macros']['fiber_g']}g fiber) to your daily diary."
            )

        return {
            "intent": "log_meal",
            "transcribed_text": transcript,
            "answer_text": answer,
            "language": lang,
            "action_type": "meal_logged",
            "action_data": meal_log_data,
            "disclaimer": disclaimer,
        }

    # 2. Retrieve Grounded Clinical Guidelines for the question
    retrieved_docs = retrieve_relevant_guidelines(transcript, top_k=2)

    # 3. Call Generative AI LLM (Gemini) with enriched context
    llm_answer = call_gemini_voice_assistant(
        transcript=transcript,
        lang=lang,
        patient=patient_data,
        latest_labs=labs_data,
        guidelines=retrieved_docs,
        clinical_context=clinical_context,
    )

    if llm_answer:
        # Determine intent category based on question semantics
        intent = "query_clinical_guidance"
        if any(w in text_clean for w in ["alt", "ast", "lab", "enzyme", "report", "blood", "பரிசோதனை", "என்சைம்", "जांच"]):
            intent = "query_labs"
        elif any(w in text_clean for w in ["workout", "exercise", "walk", "activity", "உடற்பயிற்சி", "व्यायाम"]):
            intent = "query_exercise"
        elif any(w in text_clean for w in ["food", "diet", "eat", "coffee", "tea", "உணவு", "खाना"]):
            intent = "query_nutrition"
        elif any(w in text_clean for w in ["score", "மதிப்பெண்", "स्कोर"]):
            intent = "query_health_score"

        return {
            "intent": intent,
            "transcribed_text": transcript,
            "answer_text": llm_answer,
            "language": lang,
            "action_type": "informative_response",
            "action_data": None,
            "disclaimer": disclaimer,
        }

    # 4. Resilient Clinical Grounded Fallback (if LLM is unreachable)
    logger.info("Falling back to intelligent local clinical knowledge engine for voice query")
    alt_val = labs_data.get("ALT", {}).get("value") if isinstance(labs_data.get("ALT"), dict) else (labs_data.get("ALT") or 85)
    ast_val = labs_data.get("AST", {}).get("value") if isinstance(labs_data.get("AST"), dict) else (labs_data.get("AST") or 42)
    scores = (clinical_context or {}).get("scores") or {}
    overall_score = scores.get("overall_liver_health_score", 78)
    risk = (clinical_context or {}).get("risk") or {}
    risk_cat = risk.get("risk_category", "Moderate Risk")

    today_w = (clinical_context or {}).get("today_workout") or {}
    w_focus = today_w.get("focus", "Gentle Walking and Mobility")
    w_duration = today_w.get("duration_mins", 30)

    # A. Fried food / oily food
    if any(w in text_clean for w in ["fried", "oily", "junk", "deep fry", "பஜ்ஜி", "வறுத்த", "तला", "समोसा", "पकौड़े"]):
        if lang == "ta":
            answer = "வறுத்த மற்றும் அதிக எண்ணெய் உள்ள உணவுகளை தவிர்ப்பது நல்லது. வறுத்த உணவுகளில் உள்ள கெட்ட கொழுப்பு கல்லீரலில் வீக்கத்தை அதிகரிக்கும். வேகவைத்த உணவுகள் மற்றும் காய்கறிகளை உணவில் சேர்த்துக் கொள்வது கல்லீரலுக்கு நல்லது."
        elif lang == "hi":
            answer = "तले-भुने और अधिक तेल वाले भोजन से पूरी तरह परहेज करें। यह लिवर में सूजन और चर्बी को बढ़ाता है। इसके बजाय उबला हुआ, भुना हुआ या कम तेल में पका हुआ पौष्टिक आहार लें।"
        else:
            answer = "It is best to strictly avoid deep-fried foods. Frying creates trans fats and oxidized lipids that increase liver inflammation and fat accumulation. Choosing baked, steamed, or lightly grilled alternatives will protect your liver cells."
        intent = "query_nutrition"

    # B. Health score & why
    elif any(w in text_clean for w in ["score", "health score", "why", "மதிப்பெண்", "மதிப்பீடு", "स्कोर", "अंक"]):
        if lang == "ta":
            answer = f"உங்கள் கல்லீரல் ஆரோக்கிய மதிப்பெண் 100க்கு {overall_score} ஆகும் ({risk_cat}). உங்கள் சமீபத்திய ALT அளவு {alt_val} U/L ஆக இருப்பதால், சத்தான உணவு மற்றும் தொடர்ச்சியான உடற்பயிற்சி மூலம் இதை மேலும் உயர்த்தலாம்."
        elif lang == "hi":
            answer = f"आपका लिवर स्वास्थ्य स्कोर 100 में से {overall_score} है ({risk_cat})। आपका हालिया ALT स्तर {alt_val} U/L है, लेकिन संतुलित आहार और नियमित व्यायाम से इसे और बेहतर बनाया जा सकता है।"
        else:
            answer = f"Your current liver health score is {overall_score} out of 100, placed in the {risk_cat} category. This score accounts for your latest ALT of {alt_val} U/L alongside your positive lifestyle habits. Maintaining clean nutrition and daily walking will help improve it."
        intent = "query_health_score"

    # C. Today's workout / exercise
    elif any(w in text_clean for w in ["workout", "exercise", "walk", "activity", "உடற்பயிற்சி", "நடைபயிற்சி", "व्यायाम", "कसरत"]):
        if lang == "ta":
            answer = f"இன்றைய உடற்பயிற்சி திட்டம்: {w_duration} நிமிட மிதமான நடைபயிற்சி மற்றும் மூச்சுப் பயிற்சி. இது கல்லீரலில் உள்ள கொழுப்பைக் கரைக்க உதவும்."
        elif lang == "hi":
            answer = f"आज का आपका वर्कआउट: {w_duration} मिनट का हल्का व्यायाम और वॉक। यह बिना किसी तनाव के लिवर से चर्बी घटाने में मदद करता है।"
        else:
            answer = f"For today, your schedule includes a {w_duration}-minute session focused on {w_focus}. Steady walking combined with gentle mobility helps stimulate hepatic fat clearance safely."
        intent = "query_exercise"

    # D. What to eat today / meals
    elif any(w in text_clean for w in ["what should i eat", "eat today", "what to eat", "food today", "என்ன சாப்பிட", "क्या खाएं"]):
        diet = patient_data.get("diet_type", "Mediterranean")
        if lang == "ta":
            answer = "இன்று உங்கள் உணவில் நார்ச்சத்து நிறைந்த ஓட்ஸ், கீரை வகைகள், பயறு வகைகள் மற்றும் கிரீன் டீ ஆகியவற்றை சேர்த்துக் கொள்ளுங்கள். இனிப்புகள் மற்றும் அதிக எண்ணெயைத் தவிர்ப்பது நல்லது."
        elif lang == "hi":
            answer = "आज अपने भोजन में हरी पत्तेदार सब्जियां, ओट्स, दाल और अखरोट शामिल करें। पर्याप्त पानी पिएं और मीठे व भारी तले भोजन से दूर रहें।"
        else:
            answer = f"For your {diet} plan today, focus on fiber-rich oats with walnuts for breakfast, lentil soup with green vegetables for lunch, and steamed greens with brown rice for dinner, along with plenty of water."
        intent = "query_nutrition"

    # E. ALT / enzyme explanation
    elif any(w in text_clean for w in ["alt", "sgpt", "enzyme", "என்சைம்", "एंजाइम"]):
        if lang == "ta":
            answer = f"ALT என்பது கல்லீரல் செல்களில் இருக்கும் ஒரு முக்கிய என்சைம். கல்லீரல் செல்கள் அழுத்தத்தில் இருக்கும்போது இது இரத்தத்தில் கசிகிறது. உங்கள் தற்போதைய அளவு {alt_val} U/L ஆகும்; ஆரோக்கியமான அளவு 33 U/Lக்கு குறைவாக இருக்க வேண்டும்."
        elif lang == "hi":
            answer = f"ALT लिवर कोशिकाओं में पाया जाने वाला एक महत्वपूर्ण एंजाइम है। जब लिवर पर दबाव या सूजन होती है, तो यह रक्त में बढ़ जाता है। आपका हालिया स्तर {alt_val} U/L है, जबकि सामान्य स्तर 33 U/L से नीचे होना चाहिए।"
        else:
            answer = f"ALT stands for alanine aminotransferase, an enzyme mainly found inside liver cells. When liver cells experience inflammation or stress, ALT leaks into the blood. Healthy baselines are under 33 U/L for men and under 25 U/L for women, so your reading of {alt_val} U/L indicates mild liver stress."
        intent = "query_alt_marker"

    # F. Lab report explanation
    elif any(w in text_clean for w in ["report", "previous lab", "test", "lab", "அறிக்கை", "பரிசோதனை", "रिपोर्ट", "जांच"]):
        if lang == "ta":
            answer = f"உங்கள் சமீபத்திய பரிசோதனையில் ALT {alt_val} U/L மற்றும் AST {ast_val} U/L ஆக உள்ளது. ஆரோக்கியமான உணவு மற்றும் அன்றாட நடைபயிற்சி மூலம் இவற்றை விரைவாக சீராக்க முடியும்."
        elif lang == "hi":
            answer = f"आपकी ताजा रिपोर्ट में ALT {alt_val} U/L और AST {ast_val} U/L दर्ज है। संतुलित आहार और रोज 30 मिनट की वॉक से इन एंजाइम्स को आसानी से सामान्य किया जा सकता है।"
        else:
            answer = f"Your latest lab panel shows ALT at {alt_val} U/L and AST at {ast_val} U/L. An AST to ALT ratio under 1.0 is typical in metabolic liver stress, and these numbers respond well to consistent dietary fiber and daily walking."
        intent = "query_lab_report"

    # G. Coffee benefit
    elif any(w in text_clean for w in ["coffee", "காபி", "कॉफी"]):
        answer = kb["coffee_benefit"]
        intent = "query_coffee"

    # H. General food / diet query
    elif any(w in text_clean for w in ["food", "diet", "eat", "fatty liver", "உணவு", "खाना", "आहार"]):
        answer = kb["fatty_liver_foods"]
        intent = "query_nutrition"

    else:
        # Grounded RAG fallback
        rag_res = generate_rag_response(transcript, patient_data, labs_data, target_lang=lang)
        answer = rag_res.get("content", kb["general_advice"])
        answer = re.sub(r"[*#_`\[\]]", "", answer)
        answer = re.sub(r"\[\d+\]", "", answer)
        answer = re.sub(r"\s+", " ", answer).strip()
        intent = "query_general"

    return {
        "intent": intent,
        "transcribed_text": transcript,
        "answer_text": answer,
        "language": lang,
        "action_type": "informative_response",
        "action_data": None,
        "disclaimer": disclaimer,
    }
