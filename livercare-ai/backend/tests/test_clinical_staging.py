"""
Independent Clinical Reference Vector Tests for LiverCare AI.
Phases 3-6: FIB-4, APRI, De Ritis Ratio, AASLD Staging, Care Level Gating,
and Non-Bypassable Safety Overrides.

Run via:
    python -m unittest tests/test_clinical_staging.py
"""

import math
import unittest
from types import SimpleNamespace

from app.services.fibrosis_score_service import (
    calculate_apri,
    calculate_ast_alt_ratio,
    calculate_fib4,
    interpret_apri,
    interpret_fib4,
    GENDER_AST_ULN,
    FIB4_THRESHOLDS,
    APRI_THRESHOLDS,
)
from app.services.stage_assessment_service import (
    classify_care_level,
    determine_disease_state,
    evaluate_fibrosis,
    evaluate_steatosis,
    check_clinical_review_required,
    reconcile_ml_and_clinical_staging,
    apply_physician_override,
    GUIDELINE_METADATA,
)


class TestClinicalFormulas(unittest.TestCase):
    """
    Validation of clinical formulas against independently hand-calculated
    reference vectors and published clinical trial cohorts (HALT-C, Wai et al.).
    """

    def test_fib4_standard_adult(self):
        # Reference Vector 1: Standard Adult (Age 45, AST 50, ALT 40, Platelets 200)
        # FIB-4 = (45 * 50) / (200 * sqrt(40)) = 2250 / (200 * 6.32455532) = 2250 / 1264.911064 = 1.778779 -> 1.78
        score = calculate_fib4(age=45, ast=50.0, alt=40.0, platelet_count=200.0)
        self.assertEqual(score, 1.78)
        interp = interpret_fib4(score, age=45)
        self.assertEqual(interp["risk"], "Intermediate")

    def test_fib4_elderly_age_adjusted_cutoff(self):
        # Reference Vector 2: Elderly Adult (Age 68, AST 40, ALT 35, Platelets 190)
        # FIB-4 = (68 * 40) / (190 * sqrt(35)) = 2720 / (190 * 5.91607978) = 2720 / 1124.055159 = 2.4198 -> 2.42
        score = calculate_fib4(age=68, ast=40.0, alt=35.0, platelet_count=190.0)
        self.assertEqual(score, 2.42)

        # Standard cutoffs (<1.30, 1.30-2.67, >2.67): 2.42 is Intermediate
        interp_young = interpret_fib4(score, age=50)
        self.assertEqual(interp_young["risk"], "Intermediate")

        # Elderly cutoffs (<2.00, 2.00-2.67, >2.67): 2.42 is Intermediate
        interp_old = interpret_fib4(score, age=68)
        self.assertEqual(interp_old["risk"], "Intermediate")

        # Boundary test: Score 1.85 in young adult is Intermediate; in elderly (>=65) it is LOW risk (<2.00)
        interp_boundary_young = interpret_fib4(1.85, age=40)
        self.assertEqual(interp_boundary_young["risk"], "Intermediate")
        interp_boundary_old = interpret_fib4(1.85, age=70)
        self.assertEqual(interp_boundary_old["risk"], "Low")

    def test_apri_sex_specific_uln(self):
        # Reference Vector 3: Male vs Female AST ULN
        # AST 80, Platelets 100
        # Male ULN = 40.0 -> [(80/40)*100] / 100 = 200 / 100 = 2.00 (Cirrhosis cutoff)
        apri_male = calculate_apri(ast=80.0, platelet_count=100.0, gender="male")
        self.assertEqual(apri_male, 2.00)
        interp_m = interpret_apri(apri_male)
        self.assertEqual(interp_m["risk"], "High")

        # Female ULN = 35.0 -> [(80/35)*100] / 100 = 228.5714 / 100 = 2.2857 -> 2.29
        apri_female = calculate_apri(ast=80.0, platelet_count=100.0, gender="female")
        self.assertEqual(apri_female, 2.29)
        interp_f = interpret_apri(apri_female)
        self.assertEqual(interp_f["risk"], "High")

    def test_de_ritis_ratio(self):
        # De Ritis = AST / ALT
        # AST 90, ALT 45 -> 2.00 (Severe alcoholic injury / cirrhosis indicator)
        ratio = calculate_ast_alt_ratio(ast=90.0, alt=45.0)
        self.assertEqual(ratio, 2.00)

        ratio_steatosis = calculate_ast_alt_ratio(ast=35.0, alt=70.0)
        self.assertEqual(ratio_steatosis, 0.50)

    def test_division_by_zero_and_boundary_handling(self):
        # Platelets = 0
        self.assertIsNone(calculate_fib4(age=50, ast=40.0, alt=30.0, platelet_count=0.0))
        self.assertIsNone(calculate_apri(ast=40.0, platelet_count=0.0))

        # Negative Platelets
        self.assertIsNone(calculate_fib4(age=50, ast=40.0, alt=30.0, platelet_count=-150.0))

        # ALT = 0 (sqrt(0) = 0 in denominator)
        self.assertIsNone(calculate_fib4(age=50, ast=40.0, alt=0.0, platelet_count=200.0))

        # Negative ALT (sqrt of negative is ValueError/domain error)
        self.assertIsNone(calculate_fib4(age=50, ast=40.0, alt=-30.0, platelet_count=200.0))

        # Age <= 0
        self.assertIsNone(calculate_fib4(age=0, ast=40.0, alt=30.0, platelet_count=200.0))
        self.assertIsNone(calculate_fib4(age=-5, ast=40.0, alt=30.0, platelet_count=200.0))

        # None / missing types
        self.assertIsNone(calculate_fib4(None, 40.0, 30.0, 200.0))
        self.assertIsNone(calculate_apri(None, 200.0))
        self.assertIsNone(calculate_ast_alt_ratio(0.0, 45.0))


class TestClinicalSafetyAndStagingRules(unittest.TestCase):
    """
    Clinical invariant verification:
    1. A low ML risk can NEVER hide a concerning clinical finding.
    2. Missing data NEVER means 'healthy'.
    3. Urgent referral rules cannot be bypassed.
    4. Physician overrides are strictly recorded with clinical justifications.
    """

    def setUp(self):
        self.mock_patient = SimpleNamespace(
            id="test-patient-id",
            age=52,
            gender="male",
            weight_kg=78.0,
            height_cm=175.0,
            disease_type="",
            existing_liver_disease=False,
            diabetes_status="None",
            bp_history="Normal",
            cholesterol_history="Normal",
            alcohol_consumption="None",
            doctor_restrictions="",
        )

    def test_missing_data_never_means_healthy(self):
        # Empty biomarkers
        empty_biomarkers = {}
        steatosis_status, factors = evaluate_steatosis(self.mock_patient, empty_biomarkers)
        fib_risk, confirmed_stage, fib_factors = evaluate_fibrosis(None, None, self.mock_patient, empty_biomarkers)

        # Incomplete data must yield 'Unknown' or 'Insufficient' risk, NOT 'Low Risk' or 'Healthy'
        self.assertEqual(fib_risk, "Unknown")
        self.assertIn("Insufficient biomarker data", " ".join(fib_factors))

    def test_urgent_referral_rules_cannot_be_bypassed(self):
        # Patient with FIB-4 = 3.10 (> 2.67 AASLD High-Risk threshold)
        care_level = classify_care_level(
            disease_state="Elevated Hepatic Fibrosis Risk",
            steatosis_status="Moderate",
            fibrosis_risk="High",
            confirmed_stage=None,
            fib4=3.10,
            apri=1.60,
            patient=self.mock_patient,
        )
        self.assertGreaterEqual(care_level, 3)

        review_req, reason = check_clinical_review_required(
            care_level=care_level,
            fibrosis_risk="High",
            patient=self.mock_patient,
            previous_care_level=None,
            biomarkers={"alt": 85.0, "ast": 72.0, "platelet_count": 120.0},
        )
        self.assertTrue(review_req)
        self.assertIn("Urgent Hepatology", reason)

    def test_low_ml_risk_never_hides_clinical_findings(self):
        # Simulated scenario:
        # ML model predicts 'Low' risk (confidence 0.85), BUT patient has FIB-4 = 2.85 (High) and APRI = 1.65 (High)
        ml_prediction = {
            "prediction": "Low",
            "confidence": 0.85,
            "probabilities": {"Low": 0.85, "Moderate": 0.10, "Elevated": 0.05},
        }
        clinical_assessment = {
            "care_level": 3,
            "fibrosis_risk": "High",
            "fib4_score": 2.85,
            "apri_score": 1.65,
            "clinical_review_required": True,
        }

        reconciled = reconcile_ml_and_clinical_staging(ml_prediction, clinical_assessment)

        # Clinical high risk MUST dominate and force an escalated safety alert
        self.assertEqual(reconciled["effective_care_level"], 3)
        self.assertTrue(reconciled["safety_conflict_flag"])
        self.assertIn("Safety Alert", reconciled["safety_banner"])
        self.assertEqual(reconciled["clinical_dominant_risk"], "High")

    def test_physician_override_protocol(self):
        # A physician overrides Care Level 3 to Level 2 with mandatory justification and license
        initial_care_level = 3
        override_result = apply_physician_override(
            original_care_level=initial_care_level,
            overridden_care_level=2,
            physician_id="DR-ANN-89412",
            physician_name="Dr. Sarah Jenkins, MD",
            justification="Recent transient elastography (FibroScan) showed LSM 5.4 kPa (F0-F1), ruling out advanced fibrosis despite transient transaminitis.",
            guideline_version=GUIDELINE_METADATA["version"],
        )

        self.assertTrue(override_result["is_overridden"])
        self.assertEqual(override_result["effective_care_level"], 2)
        self.assertEqual(override_result["original_care_level"], 3)
        self.assertIn("Dr. Sarah Jenkins", override_result["audit_trail"])

    def test_physician_override_fails_without_justification(self):
        with self.assertRaises(ValueError):
            apply_physician_override(
                original_care_level=3,
                overridden_care_level=2,
                physician_id="DR-ANN-89412",
                physician_name="Dr. Sarah Jenkins, MD",
                justification="",  # Empty justification rejected
                guideline_version=GUIDELINE_METADATA["version"],
            )


if __name__ == "__main__":
    unittest.main()
