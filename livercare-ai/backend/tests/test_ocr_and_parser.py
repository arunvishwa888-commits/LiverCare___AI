"""
Automated Test Suite for Laboratory OCR Parser, Table Detection, Decimal Precision,
Confidence Calibration, and Human Review Queues.

Run via:
    python -m unittest tests/test_ocr_and_parser.py
"""

import unittest
from app.services.lab_parser import (
    parse_lab_values,
    compute_overall_confidence,
    get_flagged_parameters,
    AUTO_ACCEPT_THRESHOLD,
    HUMAN_REVIEW_THRESHOLD,
    REJECT_THRESHOLD,
)
from app.services.ocr_evaluation_harness import (
    compute_cer,
    compute_wer,
    TesseractAdapter,
    PaddleOCRAdapter,
    EasyOCRAdapter,
    benchmark_ocr_harness,
)


class TestLabParserAndOCR(unittest.TestCase):
    """Validation of laboratory text parsing, table detection, decimal preservation, and human review."""

    def test_decimal_precision_and_table_column_extraction(self):
        # Multi-column table layout with decimals
        raw_report = """
        -------------------------------------------------------------
        TEST DESCRIPTION            OBSERVED VALUE   REFERENCE RANGE
        -------------------------------------------------------------
        Serum ALT / SGPT            56.40 U/L        7.00 - 56.00
        Serum AST / SGOT            42.15 U/L        10.00 - 40.00
        Total Bilirubin             1.25 mg/dL       0.10 - 1.20
        Direct Bilirubin            0.35 mg/dL       0.00 - 0.30
        Serum Albumin               3.82 g/dL        3.50 - 5.50
        Total Platelet Count        185.0 x10^3/µL   150 - 400
        -------------------------------------------------------------
        """
        extracted = parse_lab_values(raw_report)

        # Decimal verification
        self.assertEqual(extracted["ALT"]["value"], 56.40)
        self.assertEqual(extracted["AST"]["value"], 42.15)
        self.assertEqual(extracted["Total Bilirubin"]["value"], 1.25)
        self.assertEqual(extracted["Direct Bilirubin"]["value"], 0.35)
        self.assertEqual(extracted["Albumin"]["value"], 3.82)
        self.assertEqual(extracted["Platelet Count"]["value"], 185.0)

        # Unit verification
        self.assertEqual(extracted["ALT"]["unit"], "U/L")
        self.assertEqual(extracted["Total Bilirubin"]["unit"], "mg/dL")

    def test_calibrated_confidence_and_zero_silent_acceptance(self):
        # High confidence sample with explicit units
        high_conf_report = "Serum ALT : 45.0 U/L"
        extracted_high = parse_lab_values(high_conf_report)
        self.assertGreaterEqual(extracted_high["ALT"]["confidence"], AUTO_ACCEPT_THRESHOLD)
        self.assertEqual(extracted_high["ALT"]["status"], "VERIFIED")
        self.assertFalse(extracted_high["ALT"]["requires_human_review"])

        # Ambiguous / Fuzzy line with typo: 'Alannine Transaminase 78' (no units)
        fuzzy_report = "Alannine Transaminase 78"
        extracted_fuzzy = parse_lab_values(fuzzy_report)
        self.assertIn("ALT", extracted_fuzzy)
        self.assertLess(extracted_fuzzy["ALT"]["confidence"], AUTO_ACCEPT_THRESHOLD)
        # MUST be routed to human review queue
        self.assertTrue(extracted_fuzzy["ALT"]["requires_human_review"])
        self.assertEqual(extracted_fuzzy["ALT"]["status"], "AWAITING_CONFIRMATION")
        self.assertTrue(len(extracted_fuzzy["ALT"]["review_reasons"]) > 0)

    def test_out_of_bounds_filtering(self):
        # A phone number or date adjacent to a biomarker name must NOT be accepted as a test value
        corrupt_report = "ALT: 9845210452 Total Bilirubin: 2026.10"
        extracted = parse_lab_values(corrupt_report)
        # Either rejected or flagged with confidence < REJECT_THRESHOLD
        if "ALT" in extracted:
            self.assertLess(extracted["ALT"]["confidence"], REJECT_THRESHOLD)
        if "Total Bilirubin" in extracted:
            self.assertLess(extracted["Total Bilirubin"]["confidence"], REJECT_THRESHOLD)

    def test_cer_and_wer_metrics(self):
        ref = "Alanine Aminotransferase 45 U/L"
        hyp_exact = "Alanine Aminotransferase 45 U/L"
        hyp_typo = "Alannine Aminotransferase 45 U/L"

        self.assertEqual(compute_cer(ref, hyp_exact), 0.0)
        self.assertEqual(compute_wer(ref, hyp_exact), 0.0)
        self.assertGreater(compute_cer(ref, hyp_typo), 0.0)

    def test_ocr_harness_engine_detection(self):
        # Test harness handles installed vs missing engines gracefully
        tess = TesseractAdapter()
        self.assertTrue(tess.is_available())

        paddle = PaddleOCRAdapter()
        # PaddleOCR is not installed in container -> reports available: False without crashing
        self.assertFalse(paddle.is_available())

        easy = EasyOCRAdapter()
        self.assertFalse(easy.is_available())

        # Run harness with empty set
        res = benchmark_ocr_harness([])
        self.assertIn("No ground-truth lab report dataset supplied", res["notice"])


if __name__ == "__main__":
    unittest.main()
