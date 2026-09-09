"""
Explainable risk indicator service using scikit-learn.

Trains a RandomForestClassifier on synthetic data to predict liver risk category
(Low / Moderate / Elevated). Provides feature importances as explanations.

The model is wrapped behind a clean interface so it can be swapped for a
better model later without changing the API contract.
"""

import logging
import os
from typing import Optional

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "risk_model.joblib")

# Feature names used by the model (order matters)
FEATURE_NAMES = [
    "age",
    "bmi",
    "diabetes_flag",          # 0 or 1
    "cholesterol_flag",       # 0 or 1
    "alcohol_flag",           # 0 = none, 1 = occasional, 2 = frequent
    "smoking_flag",           # 0 = non, 1 = former, 2 = current
    "exercise_flag",          # 0 = none, 1 = light, 2 = moderate, 3 = frequent
    "alt",                    # U/L
    "ast",                    # U/L
    "ggt",                    # U/L
    "total_bilirubin",        # mg/dL
    "albumin",                # g/dL
    "platelet_count",         # x10^3/µL
    "fasting_glucose",        # mg/dL
    "triglycerides",          # mg/dL
    "sleep_hours",
    "water_intake_l",
]

RISK_LABELS = ["Low", "Moderate", "Elevated"]

DISCLAIMER = (
    "LiverCare AI provides educational information, lifestyle support, "
    "monitoring, and AI-assisted decision support. It does not replace "
    "a qualified healthcare professional. This risk indicator is not a "
    "clinical diagnosis."
)


def _generate_synthetic_data(n_samples: int = 2000) -> tuple[np.ndarray, np.ndarray]:
    """Generate synthetic training data for the risk model."""
    rng = np.random.RandomState(42)

    X = np.zeros((n_samples, len(FEATURE_NAMES)))

    # Generate realistic feature distributions
    X[:, 0] = rng.randint(18, 80, n_samples)           # age
    X[:, 1] = rng.normal(26, 5, n_samples).clip(15, 50) # bmi
    X[:, 2] = rng.choice([0, 1], n_samples, p=[0.7, 0.3])  # diabetes
    X[:, 3] = rng.choice([0, 1], n_samples, p=[0.6, 0.4])  # cholesterol
    X[:, 4] = rng.choice([0, 1, 2], n_samples, p=[0.5, 0.3, 0.2])  # alcohol
    X[:, 5] = rng.choice([0, 1, 2], n_samples, p=[0.6, 0.2, 0.2])  # smoking
    X[:, 6] = rng.choice([0, 1, 2, 3], n_samples, p=[0.2, 0.3, 0.3, 0.2])  # exercise
    X[:, 7] = rng.normal(35, 20, n_samples).clip(5, 200)    # ALT
    X[:, 8] = rng.normal(30, 15, n_samples).clip(5, 150)    # AST
    X[:, 9] = rng.normal(35, 20, n_samples).clip(5, 200)    # GGT
    X[:, 10] = rng.normal(0.8, 0.4, n_samples).clip(0.1, 5) # total bilirubin
    X[:, 11] = rng.normal(4.0, 0.6, n_samples).clip(2, 6)   # albumin
    X[:, 12] = rng.normal(250, 80, n_samples).clip(50, 600)  # platelets
    X[:, 13] = rng.normal(95, 20, n_samples).clip(60, 300)   # fasting glucose
    X[:, 14] = rng.normal(140, 50, n_samples).clip(40, 500)  # triglycerides
    X[:, 15] = rng.normal(7, 1.5, n_samples).clip(3, 12)     # sleep hours
    X[:, 16] = rng.normal(2.0, 0.8, n_samples).clip(0.3, 5)  # water intake

    # Generate labels based on rules (simulating medical logic)
    y = np.zeros(n_samples, dtype=int)
    for i in range(n_samples):
        risk_score = 0
        if X[i, 0] > 50: risk_score += 1        # age > 50
        if X[i, 1] > 30: risk_score += 1        # obese BMI
        if X[i, 2] == 1: risk_score += 1        # diabetes
        if X[i, 3] == 1: risk_score += 1        # high cholesterol
        if X[i, 4] == 2: risk_score += 2        # frequent alcohol
        if X[i, 5] == 2: risk_score += 1        # current smoker
        if X[i, 6] == 0: risk_score += 1        # no exercise
        if X[i, 7] > 56: risk_score += 2        # elevated ALT
        if X[i, 8] > 40: risk_score += 1        # elevated AST
        if X[i, 9] > 48: risk_score += 1        # elevated GGT
        if X[i, 10] > 1.2: risk_score += 1      # elevated bilirubin
        if X[i, 11] < 3.5: risk_score += 2      # low albumin
        if X[i, 12] < 150: risk_score += 1      # low platelets
        if X[i, 13] > 126: risk_score += 1      # diabetic glucose
        if X[i, 14] > 200: risk_score += 1      # high triglycerides

        # Add noise
        risk_score += rng.randint(-1, 2)

        if risk_score <= 2:
            y[i] = 0  # Low
        elif risk_score <= 5:
            y[i] = 1  # Moderate
        else:
            y[i] = 2  # Elevated

    return X, y


def train_risk_model() -> RandomForestClassifier:
    """Train the risk classification model on synthetic data and save it."""
    logger.info("Training risk indicator model on synthetic data...")

    X, y = _generate_synthetic_data()
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=8,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(X_train, y_train)

    accuracy = model.score(X_test, y_test)
    logger.info(f"Risk model trained — test accuracy: {accuracy:.3f}")

    joblib.dump(model, MODEL_PATH)
    logger.info(f"Model saved to {MODEL_PATH}")

    return model


def _load_or_train_model() -> RandomForestClassifier:
    """Load saved model or train a new one if not found."""
    if os.path.exists(MODEL_PATH):
        try:
            return joblib.load(MODEL_PATH)
        except Exception:
            logger.warning("Failed to load saved model, retraining...")

    return train_risk_model()


# Singleton model instance
_model: Optional[RandomForestClassifier] = None


def get_model() -> RandomForestClassifier:
    """Get the singleton model instance."""
    global _model
    if _model is None:
        _model = _load_or_train_model()
    return _model


def _extract_features(patient: dict, latest_labs: dict) -> np.ndarray:
    """Extract feature vector from patient profile and latest lab values."""
    features = np.zeros(len(FEATURE_NAMES))

    features[0] = patient.get("age", 30)
    # Compute BMI
    height = patient.get("height_cm", 170)
    weight = patient.get("weight_kg", 70)
    features[1] = weight / ((height / 100) ** 2) if height > 0 else 25

    # Diabetes flag
    diabetes = patient.get("diabetes_status", "None")
    features[2] = 1 if diabetes not in ("None", "") else 0

    # Cholesterol flag
    chol = patient.get("cholesterol_history", "Normal")
    features[3] = 1 if chol != "Normal" else 0

    # Alcohol
    alcohol = patient.get("alcohol_consumption", "None")
    if "Frequent" in alcohol:
        features[4] = 2
    elif "Moderate" in alcohol or "Occasional" in alcohol:
        features[4] = 1
    else:
        features[4] = 0

    # Smoking
    smoking = patient.get("smoking_status", "Non-Smoker")
    if "Current" in smoking:
        features[5] = 2
    elif "Former" in smoking:
        features[5] = 1
    else:
        features[5] = 0

    # Exercise
    freq = patient.get("exercise_frequency", "None")
    if "5+" in freq:
        features[6] = 3
    elif "3-4" in freq:
        features[6] = 2
    elif "1-2" in freq:
        features[6] = 1
    else:
        features[6] = 0

    # Lab values (use defaults if not available)
    features[7] = latest_labs.get("ALT", {}).get("value", 30)
    features[8] = latest_labs.get("AST", {}).get("value", 25)
    features[9] = latest_labs.get("GGT", {}).get("value", 30)
    features[10] = latest_labs.get("Total Bilirubin", {}).get("value", 0.8)
    features[11] = latest_labs.get("Albumin", {}).get("value", 4.0)
    features[12] = latest_labs.get("Platelet Count", {}).get("value", 250)
    features[13] = latest_labs.get("Fasting Glucose", {}).get("value", 90)
    features[14] = latest_labs.get("Triglycerides", {}).get("value", 130)

    features[15] = patient.get("sleep_hours", 7.0)
    features[16] = patient.get("water_intake_l", 2.0)

    return features.reshape(1, -1)


def predict_risk(patient: dict, latest_labs: dict) -> dict:
    """
    Predict liver risk category with explanations.

    Returns:
        {
            "prediction": "Low" | "Moderate" | "Elevated",
            "confidence": float (0-1),
            "top_factors": [{"feature": str, "importance": float, "value": any}, ...],
            "explanation": str,
            "disclaimer": str,
        }
    """
    model = get_model()
    X = _extract_features(patient, latest_labs)

    # Predict
    prediction_idx = model.predict(X)[0]
    probabilities = model.predict_proba(X)[0]
    prediction = RISK_LABELS[prediction_idx]
    confidence = float(probabilities[prediction_idx])

    # Feature importances
    importances = model.feature_importances_
    feature_importance_pairs = sorted(
        zip(FEATURE_NAMES, importances, X[0]),
        key=lambda x: x[1],
        reverse=True,
    )

    top_factors = [
        {
            "feature": name.replace("_", " ").title(),
            "importance": round(float(imp), 3),
            "value": round(float(val), 2),
        }
        for name, imp, val in feature_importance_pairs[:5]
    ]

    # Generate plain-language explanation
    factor_descriptions = []
    for f in top_factors[:3]:
        factor_descriptions.append(f"{f['feature']} (current: {f['value']})")

    explanation = (
        f"Your estimated liver risk category is '{prediction}' "
        f"(confidence: {confidence:.0%}). The top contributing factors are: "
        f"{', '.join(factor_descriptions)}. "
    )

    if prediction == "Elevated":
        explanation += (
            "We recommend discussing these results with your healthcare provider. "
            "This is an educational indicator, not a clinical diagnosis."
        )
    elif prediction == "Moderate":
        explanation += (
            "Consider lifestyle adjustments and regular monitoring. "
            "Share these insights with your doctor during your next visit."
        )
    else:
        explanation += (
            "Your indicators suggest a lower risk profile. "
            "Continue maintaining healthy habits and regular checkups."
        )

    return {
        "prediction": prediction,
        "confidence": round(confidence, 3),
        "probabilities": {
            label: round(float(prob), 3)
            for label, prob in zip(RISK_LABELS, probabilities)
        },
        "top_factors": top_factors,
        "explanation": explanation,
        "disclaimer": DISCLAIMER,
    }
