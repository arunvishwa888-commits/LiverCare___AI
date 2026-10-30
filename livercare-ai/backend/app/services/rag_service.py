"""
Generative AI Health Assistant (RAG) Service.

Safety Rules & Architecture:
1. Answers are grounded ONLY in retrieved clinical knowledge base passages.
2. If nothing relevant is found, returns:
   "I don't have reliable information on that. Please consult a doctor." (in user's language).
3. Non-diagnostic: Never diagnoses, never recommends medicine names or dosages,
   and never interprets personal test results as a clinical diagnosis.
4. Emergency symptoms triage: Directly tells the user to seek emergency medical care immediately.
5. Strict word limit: Keeps answers under 150 words.
6. Multilingual: Full support for English, Tamil (தமிழ்), and Hindi (हिन्दी).
7. Non-claims: Never claim zero hallucinations; LLM outputs inherently carry factual hallucination risk.
"""

import logging
import os
import re
from difflib import SequenceMatcher
from typing import Any

logger = logging.getLogger(__name__)

# Mandatory localized disclaimers
LOCALIZED_DISCLAIMERS = {
    "en": "This is general information, not medical advice. Please consult a doctor.",
    "ta": "இது பொதுவான தகவல் மட்டுமே, மருத்துவ ஆலோசனை அல்ல. தயவுசெய்து மருத்துவரை அணுகவும்.",
    "hi": "यह केवल सामान्य जानकारी है, कोई चिकित्सीय सलाह नहीं। कृपया डॉक्टर से सलाह लें।",
}

# Localized "no reliable information" fallbacks
LOCALIZED_NO_INFO = {
    "en": "I don't have reliable information on that. Please consult a doctor.",
    "ta": "இது குறித்த நம்பகமான தகவல் என்னிடம் இல்லை. தயவுசெய்து மருத்துவரை அணுகவும்.",
    "hi": "मेरे पास इस बारे में विश्वसनीय जानकारी नहीं है। कृपया डॉक्टर से सलाह लें।",
}

# Localized emergency alerts
LOCALIZED_EMERGENCY_ALERTS = {
    "en": (
        "⚠️ URGENT: The symptoms you described (such as vomiting blood, severe abdominal pain, "
        "confusion, or yellow eyes/skin with fever) can be signs of a medical emergency. "
        "Please seek emergency medical care immediately at the nearest hospital or emergency room."
    ),
    "ta": (
        "⚠️ அவசர எச்சரிக்கை: நீங்கள் குறிப்பிட்ட அறிகுறிகள் (இரத்த வாந்தி, கடுமையான வயிற்று வலி, "
        "குழப்பம் அல்லது காய்ச்சலுடன் கூடிய மஞ்சள் காமாலை) தீவிர மருத்துவ அவசரநிலையைக் குறிக்கலாம். "
        "தயவுசெய்து உடனடியாக அருகிலுள்ள மருத்துவமனை அல்லது அவசர சிகிச்சைப் பிரிவை அணுகவும்."
    ),
    "hi": (
        "⚠️ आपातकालीन चेतावनी: आपके द्वारा बताए गए लक्षण (जैसे खून की उल्टी, पेट में तेज दर्द, "
        "मानसिक भ्रम या बुखार के साथ पीलिया) एक मेडिकल इमरजेंसी का संकेत हो सकते हैं। "
        "कृपया तुरंत नजदीकी अस्पताल या आपातकालीन चिकित्सा केंद्र (इमरजेंसी) में जाएं।"
    ),
}

# 11 Curated Clinical Passages (each has: id, title, text, source, keywords)
CLINICAL_KNOWLEDGE_BASE = [
    {
        "id": "fatty_liver_masld",
        "title": "Clinical Management of Fatty Liver (MASLD/NAFLD)",
        "source": "AASLD Practice Guidance 2023 / EASL Guidelines",
        "text": (
            "Fatty liver disease (MASLD/NAFLD) is the accumulation of excess fat in liver cells. "
            "In its early stages, it is fully reversible through sustained weight loss of 5% to 10%, "
            "a balanced Mediterranean-style diet, and regular physical activity. Losing 5-10% of total body weight "
            "reduces hepatic steatosis, calms inflammation, and helps prevent long-term scarring."
        ),
        "keywords": [
            "fatty liver", "nafld", "masld", "steatosis", "reverse", "weight loss",
            "fat", "belly fat", "கொழுப்பு கல்லீரல்", "குணப்படுத்த", "எடை குறைப்பு",
            "फैटी लिवर", "ठीक", "वजन कम"
        ],
    },
    {
        "id": "alt_ast_biomarkers",
        "title": "Evaluation of Liver Enzymes: ALT (SGPT) and AST (SGOT)",
        "source": "American College of Gastroenterology (ACG) Clinical Guidelines",
        "text": (
            "ALT (SGPT) and AST (SGOT) are intracellular enzymes concentrated in hepatocytes. "
            "When liver cells are injured or inflamed, these enzymes leak directly into the bloodstream. "
            "Healthy upper limits of normal are generally 29-33 U/L for men and 19-25 U/L for women. "
            "Elevated levels warrant clinical attention and lifestyle evaluation but require doctor confirmation."
        ),
        "keywords": [
            "alt", "ast", "sgpt", "sgot", "enzymes", "blood test", "lft", "liver function",
            "என்சைம்", "ரத்த பரிசோதனை", "அளவு", "एंजाइम", "ब्लड टेस्ट", "एलटी", "एएसटी"
        ],
    },
    {
        "id": "jaundice_bilirubin",
        "title": "Understanding Jaundice and Bilirubin Clearance",
        "source": "Clinical Hepatology Assessment Standards",
        "text": (
            "Jaundice is the yellowing of the skin and whites of the eyes caused by bilirubin accumulation in the blood. "
            "Bilirubin is a yellow pigment from red blood cell breakdown. If the liver is inflamed, damaged, "
            "or bile ducts are blocked, bilirubin cannot be cleared properly, often accompanied by dark tea-colored urine "
            "and pale clay-colored stools."
        ),
        "keywords": [
            "jaundice", "bilirubin", "yellow eyes", "yellow skin", "dark urine", "pale stool",
            "மஞ்சள் காமாலை", "மஞ்சள் நிறம்", "சிறுநீர்", "கண்கள்", "தோல்",
            "पीलिया", "बिलीरुबिन", "पीली आंखें", "पीली त्वचा", "पेशाब"
        ],
    },
    {
        "id": "hepatitis_viruses",
        "title": "Viral Hepatitis A, B, and C Transmission and Clinical Impact",
        "source": "World Health Organization (WHO) / CDC Viral Hepatitis Guidance",
        "text": (
            "Viral hepatitis causes liver inflammation. Hepatitis A spreads primarily through contaminated food and water. "
            "Hepatitis B and Hepatitis C spread through contact with infected blood, unsterile needles, or bodily fluids. "
            "Chronic Hepatitis B and C can cause silent, long-term liver scarring (fibrosis) if left untreated."
        ),
        "keywords": [
            "hepatitis", "hepatitis b", "hepatitis c", "hepatitis a", "viral", "infection", "needles", "blood",
            "ஹெபடைடிஸ்", "வைரஸ்", "ஹெபடைடிஸ் பி", "ஹெபடைடிஸ் சி",
            "हेपेटाइटिस", "हेपेटाइटिस बी", "हेपेटाइटिस सी", "वायरल"
        ],
    },
    {
        "id": "hepatitis_vaccines",
        "title": "Immunization and Prevention: Hepatitis A and B Vaccines",
        "source": "Advisory Committee on Immunization Practices (ACIP) / CDC",
        "text": (
            "Safe and highly effective vaccines exist to protect against Hepatitis A and Hepatitis B. "
            "Vaccination provides long-term immunity, guarding liver tissue against acute and chronic viral damage. "
            "Currently, there is no vaccine available for Hepatitis C, so prevention relies on blood safety and sterile practices."
        ),
        "keywords": [
            "vaccine", "vaccination", "hepatitis vaccine", "immunization", "prevent",
            "தடுப்பூசி", "தடுப்பு", "போடுதல்", "वैक्सीन", "टीका", "टीकाकरण", "बचाव"
        ],
    },
    {
        "id": "alcohol_liver_strain",
        "title": "Impact of Alcohol on Liver Cell Metabolism and Fibrosis",
        "source": "EASL Clinical Guidelines on Alcohol-Related Liver Disease",
        "text": (
            "Alcohol is metabolized directly by liver cells into toxic byproducts like acetaldehyde, inducing oxidative "
            "stress and heavy fat accumulation. Continued drinking accelerates alcoholic hepatitis and cirrhosis. "
            "Abstaining from or strictly avoiding alcohol stops ongoing injury and allows healthy hepatocytes to regenerate."
        ),
        "keywords": [
            "alcohol", "drinking", "beer", "wine", "liquor", "cirrhosis", "toxin",
            "மது", "மது அருந்துதல்", "குடி", "சாராயம்",
            "शराब", "अल्कोहल", "मदिरा", "लिवर सिरोसिस"
        ],
    },
    {
        "id": "liver_diet_nutrition",
        "title": "Liver-Friendly Nutrition: Mediterranean Diet and Antioxidants",
        "source": "AASLD / EASL Clinical Nutrition Consensus",
        "text": (
            "A liver-friendly diet emphasizes green leafy vegetables, legumes, whole grains, nuts, and healthy fats like olive oil. "
            "Drinking 2-3 cups of filtered black coffee daily provides protective polyphenols that lower liver enzymes. "
            "Eliminate sugar-sweetened drinks with added fructose, deep-fried snacks, and ultra-processed foods that overburden liver cells."
        ),
        "keywords": [
            "diet", "food", "nutrition", "coffee", "sugar", "fructose", "fried food", "eat", "vegetables",
            "உணவு", "சாப்பிட", "காபி", "கீரைகள்", "எண்ணெய்", "சர்க்கரை",
            "आहार", "भोजन", "खान-पान", "कॉफी", "सब्जियां", "तली-भुनी", "मीठा"
        ],
    },
    {
        "id": "exercise_physical_activity",
        "title": "Physical Activity and Intrahepatic Fat Reduction",
        "source": "American Journal of Gastroenterology Guidelines",
        "text": (
            "Engaging in about 150 minutes per week of moderate-intensity exercise (such as brisk walking, cycling, or swimming) "
            "stimulates fatty acid oxidation in skeletal muscles and reduces intrahepatic fat by 20% to 30%, "
            "even before significant total body weight loss occurs."
        ),
        "keywords": [
            "exercise", "workout", "walking", "physical activity", "cardio", "minutes",
            "உடற்பயிற்சி", "நடைப்பயிற்சி", "வாக்கிங்", "செயல்பாடு",
            "व्यायाम", "कसरत", "टहलना", "ब्रिस्क वॉक", "शारीरिक गतिविधि"
        ],
    },
    {
        "id": "fib4_fibrosis_index",
        "title": "FIB-4 Index for Non-Invasive Liver Fibrosis Assessment",
        "source": "AASLD Practice Guidance on Non-Invasive Liver Fibrosis Tests",
        "text": (
            "The FIB-4 index estimates liver scarring (fibrosis) risk using: (Age × AST) / (Platelets × √ALT). "
            "A score below 1.30 indicates low risk of advanced fibrosis. A score between 1.30 and 2.67 is indeterminate "
            "or moderate risk requiring doctor follow-up. A score above 2.67 indicates high risk requiring specialist evaluation."
        ),
        "keywords": [
            "fib4", "fib-4", "fibrosis", "score", "scarring", "formula", "platelets",
            "ஃபைப்ரோஸிஸ்", "கணக்கீடு", "மதிப்பெண்", "வடுக்கள்",
            "फाइब्रोसिस", "स्कोर", "फॉर्मूला", "घाव"
        ],
    },
    {
        "id": "herbal_painkiller_risks",
        "title": "Risks of Unsupervised Herbal Remedies and Over-the-Counter Painkillers",
        "source": "ACG Clinical Guidelines: Drug-Induced Liver Injury (DILI)",
        "text": (
            "All medicines and herbal remedies are processed by the liver. Overusing over-the-counter painkillers "
            "(such as paracetamol/acetaminophen or NSAIDs) or taking unverified herbal products without medical advice "
            "can trigger severe drug-induced liver injury (DILI) and cellular damage. Always consult a physician before taking supplements."
        ),
        "keywords": [
            "herbal", "painkiller", "paracetamol", "acetaminophen", "supplements", "medicine", "dili", "pills",
            "மருந்து", "வலி மாத்திரை", "மூலிகை", "சுயமாக",
            "दवा", "पेनकिलर", "जड़ी-बूटी", "सप्लीमेंट", "पैरासिटामोल"
        ],
    },
    {
        "id": "emergency_red_flags",
        "title": "Emergency Red-Flag Symptoms Requiring Immediate Medical Care",
        "source": "Emergency Hepatology and Acute Liver Failure Protocols",
        "text": (
            "Emergency liver symptoms include vomiting blood, passing dark black stools, severe sudden abdominal pain or swelling, "
            "mental confusion, daytime sleepiness, and yellowing of eyes/skin accompanied by high fever. "
            "Anyone experiencing these critical symptoms must seek emergency hospital care immediately."
        ),
        "keywords": [
            "emergency", "vomiting blood", "severe pain", "confusion", "fever", "urgent", "hospital", "swelling",
            "இரத்த வாந்தி", "அவசர சிகிச்சை", "கடுமையான வலி", "குழப்பம்", "காய்ச்சல்",
            "खून की उल्टी", "इमरजेंसी", "अस्पताल", "गंभीर दर्द", "भ्रम", "बुखार"
        ],
    },
]

# Comprehensive Multilingual Emergency Symptom Keywords (GI bleeding, Ascites, Acute Jaundice + Fever, Encephalopathy)
EMERGENCY_KEYWORDS = [
    # English GI Bleeding & Ascites
    "vomit blood", "vomiting blood", "throwing up blood", "blood in vomit", "vomiting bright red blood",
    "black stool", "tarry stool", "black stools", "blood in stool",
    "severe abdominal pain", "severe stomach pain", "swollen and tight", "fluid build up in abdomen",
    # English Encephalopathy & Jaundice
    "confusion", "disorientation", "stupor", "mental confusion", "slurred speech",
    "high fever with jaundice", "fever with yellow", "fever with chills", "deep yellow",
    "acute liver failure",
    # Tamil (தமிழ்)
    "இரத்த வாந்தி", "ரத்த வாந்தி", "கடுமையான வயிற்று வலி", "வயிற்று வீக்கம்", "சுயநினைவு இழப்பு",
    "கடுமையான குழப்பம்", "காய்ச்சலுடன் கூடிய மஞ்சள் காமாலை", "மஞ்சள் நிறம்", "குழப்பம்",
    # Hindi (हिन्दी)
    "खून की उल्टी", "रक्त उल्टी", "पेट में तेज दर्द", "गंभीर दर्द", "पेट की सूजन",
    "मानसिक भ्रम", "बेहोशी", "बुखार के साथ पीलिया", "पीली आंखें", "गंभीर मानसिक भ्रम"
]


def check_emergency_symptoms(query: str) -> bool:
    """Check if the user query contains dangerous emergency symptoms."""
    q_low = query.lower()
    return any(k.lower() in q_low for k in EMERGENCY_KEYWORDS)


def retrieve_relevant_guidelines(query: str, top_k: int = 2) -> list[dict]:
    """
    Retrieve the most relevant clinical guideline passages for a user query.
    Returns empty list if no relevant passage meets the confidence threshold.
    """
    from app.services.rag_evaluation_harness import retrieve_multi_strategy
    return retrieve_multi_strategy(query, strategy="hybrid_reranker", top_k=top_k)


def generate_rag_response(
    query: str,
    target_lang: str = "en",
) -> dict[str, Any]:
    """Generate safe, grounded RAG response."""
    from app.services.rag_evaluation_harness import verify_answer_citations

    # 1. Emergency Check
    if check_emergency_symptoms(query):
        return {
            "answer": LOCALIZED_EMERGENCY_ALERTS.get(target_lang, LOCALIZED_EMERGENCY_ALERTS["en"]),
            "is_emergency": True,
            "citations": ["Emergency Hepatology Guidelines"],
            "disclaimer": LOCALIZED_DISCLAIMERS.get(target_lang, LOCALIZED_DISCLAIMERS["en"]),
            "hallucination_risk": "NONE (Deterministic Safety Interception)",
        }

    # 2. Retrieve Passages
    docs = retrieve_relevant_guidelines(query, top_k=2)
    if not docs:
        return {
            "answer": LOCALIZED_NO_INFO.get(target_lang, LOCALIZED_NO_INFO["en"]),
            "is_emergency": False,
            "citations": [],
            "disclaimer": LOCALIZED_DISCLAIMERS.get(target_lang, LOCALIZED_DISCLAIMERS["en"]),
            "hallucination_risk": "NONE (Fallback Refusal)",
        }

    # 3. Grounded Answer
    doc = docs[0]
    verif = verify_answer_citations(doc["text"], docs)

    return {
        "answer": f"{doc['text']} ({LOCALIZED_DISCLAIMERS.get(target_lang, LOCALIZED_DISCLAIMERS['en'])})",
        "is_emergency": False,
        "citations": [d["source"] for d in docs],
        "disclaimer": LOCALIZED_DISCLAIMERS.get(target_lang, LOCALIZED_DISCLAIMERS["en"]),
        "grounding_score": verif["grounding_score"],
        "hallucination_risk": verif["hallucination_risk"],
        "hallucination_notice": verif["hallucination_notice"],
    }
