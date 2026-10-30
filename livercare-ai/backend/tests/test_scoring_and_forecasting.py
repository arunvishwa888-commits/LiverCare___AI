"""
Automated Unit Tests for Health Scoring, Monotonicity, Missing Data,
and Longitudinal Trajectory Forecasting Boundaries.

Run via:
    python -m unittest tests/test_scoring_and_forecasting.py
"""

import unittest
from app.services.scoring_service import (
    compute_liver_health_score,
    compute_lifestyle_score,
    compute_nutrition_score,
    compute_exercise_score,
    compute_hydration_score,
    compute_sleep_score,
    compute_all_scores,
)
from app.services.predictive_service import generate_predictive_trajectories


class TestScoringEngine(unittest.TestCase):
    """Validation of health scoring monotonicity, boundary clamps [0, 100], and missing-data behavior."""

    def test_missing_data_behavior(self):
        # When no lab data is provided, score must drop to baseline uncertainty (50.0), NOT claim 100
        score_res = compute_liver_health_score(patient={}, latest_labs={})
        self.assertEqual(score_res["score"], 50.0)
        self.assertTrue(any("No lab data available" in f for f in score_res["factors"]))

    def test_score_boundaries_clamp(self):
        # Extreme toxic transaminases (ALT 500, AST 400, Bilirubin 15.0, Albumin 1.5)
        worst_labs = {
            "ALT": {"value": 500.0},
            "AST": {"value": 400.0},
            "GGT": {"value": 300.0},
            "Total Bilirubin": {"value": 15.0},
            "Albumin": {"value": 1.5},
        }
        res_worst = compute_liver_health_score(patient={}, latest_labs=worst_labs)
        self.assertGreaterEqual(res_worst["score"], 0.0)
        self.assertLessEqual(res_worst["score"], 100.0)

        # Perfect labs
        best_labs = {
            "ALT": {"value": 20.0},
            "AST": {"value": 18.0},
            "GGT": {"value": 22.0},
            "Total Bilirubin": {"value": 0.6},
            "Albumin": {"value": 4.5},
        }
        res_best = compute_liver_health_score(patient={}, latest_labs=best_labs)
        self.assertGreater(res_best["score"], res_worst["score"])
        self.assertLessEqual(res_best["score"], 100.0)

    def test_transaminase_monotonicity(self):
        # Higher ALT must monotonically decrease or hold liver health score
        alt_values = [25.0, 45.0, 65.0, 95.0, 150.0, 250.0]
        scores = []
        for alt in alt_values:
            labs = {"ALT": {"value": alt}}
            s = compute_liver_health_score(patient={}, latest_labs=labs)["score"]
            scores.append(s)

        for i in range(len(scores) - 1):
            self.assertGreaterEqual(scores[i], scores[i + 1])

    def test_reproducibility(self):
        patient = {"alcohol_consumption": "None", "smoking_status": "Non-Smoker", "bmi": 24.2}
        labs = {"ALT": {"value": 30.0}, "AST": {"value": 25.0}}
        s1 = compute_all_scores(patient, labs, [])
        s2 = compute_all_scores(patient, labs, [])
        self.assertEqual(s1["overall_progress"]["score"], s2["overall_progress"]["score"])
        self.assertEqual(s1["liver_health"]["score"], s2["liver_health"]["score"])


class TestPredictiveForecasting(unittest.TestCase):
    """Validation of longitudinal trajectory forecasting boundaries and disclaimers."""

    def test_forecast_output_structure(self):
        patient = {"weight_kg": 76.0}
        labs = {"ALT": {"value": 55.0}, "AST": {"value": 42.0}}
        fc = generate_predictive_trajectories(patient, labs)

        self.assertEqual(fc["forecast_horizon_days"], 90)
        self.assertIn("alt_trajectory", fc["metrics"])
        self.assertIn("weight_trajectory", fc["metrics"])
        self.assertIn("score_trajectory", fc["metrics"])

        # Check trajectory series length (Day 0, 30, 60, 90)
        self.assertEqual(len(fc["metrics"]["alt_trajectory"]), 4)

        # Invariant: Disclaimers present and educational estimate explicitly stated
        self.assertIn("educational estimates", fc["disclaimer"].lower())


if __name__ == "__main__":
    unittest.main()
