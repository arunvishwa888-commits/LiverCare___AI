"""
Voice AI Service supporting English, Tamil, and Hindi.

Provides:
1. Natural language understanding for liver health questions, voice meal logging, and daily routine queries.
2. Multi-lingual response generation with educational liver health knowledge.
3. Voice-to-Action parsing (e.g., extracting food items from spoken meals).
"""

import logging
import re
from typing import Any

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = [
    {
        "code": "en",
        "locale": "en-US",
        "name": "English",
        "native_name": "English",
        "icon": "🇬🇧",
        "tts_voice": "en-US-Standard",
        "sample_prompts": [
            "What foods are good for fatty liver?",
            "Log breakfast: 2 idlis with sambar and green tea",
            "What is my liver health score?",
            "Can I drink coffee with elevated liver enzymes?",
        ],
    },
    {
        "code": "ta",
        "locale": "ta-IN",
        "name": "Tamil",
        "native_name": "தமிழ்",
        "icon": "🇮🇳",
        "tts_voice": "ta-IN-Standard",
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
        "tts_voice": "hi-IN-Standard",
        "sample_prompts": [
            "फैटी लिवर के लिए क्या खाना चाहिए?",
            "नाश्ता लॉग करें: दलिया, बादाम और ग्रीन टी",
            "लिवर एंजाइम्स कम करने के घरेलू उपाय क्या हैं?",
            "मेरा आज का रूटीन क्या है?",
        ],
    },
]

# Curated Liver Health Knowledge Base in 3 Languages
KNOWLEDGE_BASE = {
    "en": {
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
            "Aim for 150 minutes per week of moderate aerobic exercise (brisk walking, cycling) combined with gentle "
            "resistance training. Regular physical activity reduces liver fat even without major weight loss."
        ),
        "general_advice": (
            "Maintaining optimal hydration (2.5L water/day), a Mediterranean-style high-fiber diet, and 7-8 hours of "
            "restorative sleep provides the best foundation for liver cell regeneration."
        ),
    },
    "ta": {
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
    Check if the user is asking to log a meal via voice.
    Extracts dish items, meal slot, and estimated nutrition.
    """
    text_lower = transcript.lower()

    # Keywords indicating logging
    log_keywords = {
        "en": ["log", "ate", "had", "breakfast", "lunch", "dinner", "snack", "eating", "eat"],
        "ta": ["சாப்பிட்டேன்", "பதிவு", "காலை உணவு", "மதிய உணவு", "இரவு உணவு", "உணவு"],
        "hi": ["खाया", "लॉग", "नाश्ता", "दोपहर का खाना", "रात का खाना", "भोजन", "पिया"],
    }

    keywords = log_keywords.get(lang, log_keywords["en"])
    if not any(k in text_lower for k in keywords):
        return None

    # Detect meal slot
    meal_type = "breakfast"
    if any(w in text_lower for w in ["lunch", "மதிய", "दोपहर"]):
        meal_type = "lunch"
    elif any(w in text_lower for w in ["dinner", "இரவு", "रात"]):
        meal_type = "dinner"
    elif any(w in text_lower for w in ["snack", "tea", "டீ", "चाय", "नाश्ता"]):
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

    if not dishes:
        dishes.append({"name": transcript.strip().capitalize(), "calories": 300, "carbs": 40, "protein": 10, "fat": 8, "fiber": 4})

    total_cal = sum(d["calories"] for d in dishes)
    total_carbs = sum(d["carbs"] for d in dishes)
    total_protein = sum(d["protein"] for d in dishes)
    total_fat = sum(d["fat"] for d in dishes)
    total_fiber = sum(d["fiber"] for d in dishes)

    return {
        "meal_type": meal_type,
        "input_method": "voice",
        "food_items": [{"name": d["name"], "portion": "1 serving", "calories": d["calories"], "macros": {"carbs": d["carbs"], "protein": d["protein"], "fat": d["fat"], "fiber": d["fiber"]}} for d in dishes],
        "estimated_calories": total_cal,
        "estimated_macros": {
            "carbs_g": total_carbs,
            "protein_g": total_protein,
            "fat_g": total_fat,
            "fiber_g": total_fiber,
        },
        "confidence": 0.92,
        "notes": f"Logged via Voice AI ({lang.upper()})",
    }


def process_voice_query(transcript: str, lang: str = "en", patient: dict | None = None) -> dict:
    """
    Process spoken voice query in English, Tamil, or Hindi.
    Returns structured answer, TTS text, intent, and optional action.
    """
    text_clean = transcript.strip().lower()
    kb = KNOWLEDGE_BASE.get(lang, KNOWLEDGE_BASE["en"])
    disclaimer = DISCLAIMER_BY_LANG.get(lang, DISCLAIMER_BY_LANG["en"])

    # 1. Check for Voice Meal Log Intent
    meal_log_data = parse_voice_meal_intent(transcript, lang)
    if meal_log_data:
        if lang == "ta":
            answer = f"உங்கள் {meal_log_data['meal_type']} உணவு வெற்றிகரமாக பதிவு செய்யப்பட்டது! ({meal_log_data['estimated_calories']} கலோரிகள், {meal_log_data['estimated_macros']['fiber_g']}g நார்ச்சத்து)."
        elif lang == "hi":
            answer = f"आपका {meal_log_data['meal_type']} सफलतापूर्वक दर्ज कर लिया गया है! ({meal_log_data['estimated_calories']} कैलोरी, {meal_log_data['estimated_macros']['fiber_g']}g फाइबर)।"
        else:
            answer = f"Successfully logged your {meal_log_data['meal_type']} ({meal_log_data['estimated_calories']} kcal, {meal_log_data['estimated_macros']['fiber_g']}g fiber) to your daily diary."

        return {
            "intent": "log_meal",
            "transcribed_text": transcript,
            "answer_text": answer,
            "language": lang,
            "action_type": "meal_logged",
            "action_data": meal_log_data,
            "disclaimer": disclaimer,
        }

    # 2. Check for Coffee query
    if any(w in text_clean for w in ["coffee", "காபி", "कॉफी"]):
        answer = kb["coffee_benefit"]
        intent = "query_coffee"

    # 3. Check for Fatty Liver / Diet query
    elif any(w in text_clean for w in ["food", "diet", "eat", "fatty liver", "உணவு", "கொழுப்பு கல்லீரல்", "खाना", "आहार", "फैटी लिवर"]):
        answer = kb["fatty_liver_foods"]
        intent = "query_nutrition"

    # 4. Check for Exercise / Workout query
    elif any(w in text_clean for w in ["exercise", "workout", "walk", "உடற்பயிற்சி", "நடைபயிற்சி", "व्यायाम", "कसरत"]):
        answer = kb["exercise_liver"]
        intent = "query_exercise"

    # 5. General Liver Health Advice
    else:
        answer = kb["general_advice"]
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
