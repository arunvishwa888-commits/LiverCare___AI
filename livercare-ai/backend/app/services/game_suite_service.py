"""
Full Game Suite Service: Provides questions, simulation rules, and scoring for all 5 additional mini-games:
1. Liver Health Quiz Challenge
2. Smart Grocery Shopper
3. LiverFood Crush (Match-3 Detox)
4. LiverFit Adventure Quest
"""

import random

QUIZ_QUESTIONS = [
    {
        "id": 1,
        "question": "Which type of dietary sugar is primarily metabolized by the liver into fat (de novo lipogenesis)?",
        "options": ["Glucose", "Fructose (High-fructose corn syrup)", "Lactose", "Maltose"],
        "correct_index": 1,
        "explanation": "Liquid fructose is metabolized almost exclusively in hepatocytes, rapidly converting into intrahepatic triglycerides.",
        "xp_reward": 30,
    },
    {
        "id": 2,
        "question": "What is the clinical effect of drinking 2-3 cups of filtered black coffee daily on liver health?",
        "options": ["Increases ALT enzymes", "Lowers liver enzymes and slows fibrosis", "Causes acute liver inflammation", "No measurable effect"],
        "correct_index": 1,
        "explanation": "Polyphenols in coffee (chlorogenic acid) stimulate antioxidant pathways and significantly reduce cirrhosis progression risk.",
        "xp_reward": 30,
    },
    {
        "id": 3,
        "question": "Which of these vegetables is rich in sulforaphane, a potent stimulator of liver detoxification enzymes?",
        "options": ["Broccoli & Brussels Sprouts", "Potatoes", "White Onions", "Iceberg Lettuce"],
        "correct_index": 0,
        "explanation": "Cruciferous vegetables contain glucoraphanin, which converts into sulforaphane, activating cellular Nrf2 detox pathways.",
        "xp_reward": 30,
    },
    {
        "id": 4,
        "question": "According to AASLD guidelines, what percentage of body weight loss resolves hepatic steatohepatitis (NASH)?",
        "options": ["1-2%", "3-4%", "7-10%", "25-30%"],
        "correct_index": 2,
        "explanation": "A 7-10% sustained weight reduction leads to resolution of steatohepatitis and regression of liver fibrosis.",
        "xp_reward": 30,
    },
    {
        "id": 5,
        "question": "What does a healthy ALT (Alanine Aminotransferase) upper limit of normal range around for males according to modern guidelines?",
        "options": ["29-33 U/L", "70-85 U/L", "100-120 U/L", "10-15 U/L"],
        "correct_index": 0,
        "explanation": "Modern clinical guidelines (ACG 2022) define true healthy ALT limits as 29-33 U/L for men and 19-25 U/L for women.",
        "xp_reward": 30,
    },
]

GROCERY_ITEMS = [
    {"id": "g1", "name": "Fresh Organic Spinach", "category": "Produce", "is_healthy": True, "icon": "🥬", "points": 25, "reason": "Packed with glutathione and folate"},
    {"id": "g2", "name": "Sugary Carbonated Cola", "category": "Beverages", "is_healthy": False, "icon": "🥤", "points": -20, "reason": "High-fructose corn syrup drives liver fat"},
    {"id": "g3", "name": "Wild Salmon Fillet", "category": "Proteins", "is_healthy": True, "icon": "🐟", "points": 30, "reason": "Rich in anti-inflammatory EPA/DHA Omega-3s"},
    {"id": "g4", "name": "Deep-Fried Potato Chips", "category": "Snacks", "is_healthy": False, "icon": "🥔", "points": -25, "reason": "High oxidized trans-fats and high sodium"},
    {"id": "g5", "name": "Rolled Oats (Unsweetened)", "category": "Grains", "is_healthy": True, "icon": "🥣", "points": 20, "reason": "Soluble beta-glucan fiber clears cholesterol"},
    {"id": "g6", "name": "Packaged Ultra-Sweet Cookies", "category": "Bakery", "is_healthy": False, "icon": "🍪", "points": -25, "reason": "Refined sugars and hydrogenated palm oil"},
    {"id": "g7", "name": "Extra Virgin Olive Oil", "category": "Fats", "is_healthy": True, "icon": "🫒", "points": 25, "reason": "Oleic acid improves hepatic insulin sensitivity"},
    {"id": "g8", "name": "Raw Walnuts", "category": "Nuts", "is_healthy": True, "icon": "🥜", "points": 25, "reason": "Arginine and polyphenols support ammonia clearance"},
]


def get_quiz_questions() -> list[dict]:
    return QUIZ_QUESTIONS


def score_grocery_cart(selected_item_ids: list[str]) -> dict:
    score = 50
    xp_earned = 0
    feedback = []

    for item in GROCERY_ITEMS:
        if item["id"] in selected_item_ids:
            score += item["points"]
            if item["is_healthy"]:
                xp_earned += 15
                feedback.append(f"✓ {item['name']}: {item['reason']}")
            else:
                feedback.append(f"✗ {item['name']}: {item['reason']}")

    score = max(0, min(100, score))
    total_xp = max(20, xp_earned + (20 if score >= 75 else 0))

    return {
        "cart_score": score,
        "xp_earned": total_xp,
        "grade": "A" if score >= 80 else "B" if score >= 60 else "C",
        "feedback": feedback,
    }
