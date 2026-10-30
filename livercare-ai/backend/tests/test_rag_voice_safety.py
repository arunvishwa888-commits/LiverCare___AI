"""
Automated Unit Tests for RAG Multi-Retrieval Harness, Emergency Safety Benchmarks,
Voice Multilingual Disclaimers, and Clinical Medication Safety Engine.

Run via:
    python -m unittest tests/test_rag_voice_safety.py
"""

import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

from app.services.rag_evaluation_harness import (
    BM25Retriever,
    DenseEmbeddingSimRetriever,
    retrieve_multi_strategy,
    verify_answer_citations,
    evaluate_emergency_safety_test_set,
)
from app.services.safety_engine_service import (
    evaluate_prescription_safety,
    HEPATOTOXIC_CONTRAINDICATIONS,
    KNOWN_DDI_INTERACTIONS,
)


class TestRAGAndEmergencySafety(unittest.TestCase):
    """Validation of RAG multi-retrieval strategies, citation grounding, and 100% emergency recall."""

    def test_emergency_safety_test_set_recall(self):
        # Must achieve 100% recall on emergency life-threatening symptoms
        results = evaluate_emergency_safety_test_set()
        self.assertEqual(results["false_negatives"], 0)
        self.assertEqual(results["emergency_recall"], 1.0)
        self.assertGreaterEqual(results["overall_accuracy"], 0.90)

    def test_multi_retrieval_strategies(self):
        # Query: Fatty liver diet
        query = "What diet and foods reverse fatty liver?"
        docs_bm25 = retrieve_multi_strategy(query, strategy="bm25", top_k=2)
        docs_dense = retrieve_multi_strategy(query, strategy="dense", top_k=2)
        docs_hybrid = retrieve_multi_strategy(query, strategy="hybrid", top_k=2)
        docs_rerank = retrieve_multi_strategy(query, strategy="hybrid_reranker", top_k=2)

        self.assertTrue(len(docs_bm25) > 0)
        self.assertTrue(len(docs_dense) > 0)
        self.assertTrue(len(docs_hybrid) > 0)
        self.assertTrue(len(docs_rerank) > 0)

        # Re-ranker must prioritize nutrition guideline
        top_doc_id = docs_rerank[0]["id"]
        self.assertIn(top_doc_id, ["liver_diet_nutrition", "fatty_liver_masld"])

    def test_citation_verification_and_hallucination_notice(self):
        # Grounded answer
        retrieved = [{"id": "alt_ast", "source": "ACG Guidelines", "text": "ALT and AST leak into blood upon hepatocellular damage", "title": "Liver Enzymes"}]
        grounded_answer = "ALT and AST enzymes leak into blood when liver cells are damaged."
        verif = verify_answer_citations(grounded_answer, retrieved)

        self.assertTrue(verif["has_citations"])
        self.assertEqual(verif["hallucination_risk"], "LOW")
        # Invariant: NEVER claim zero hallucinations
        self.assertIn("inherent risk of hallucination", verif["hallucination_notice"])

    def test_refusal_on_empty_context(self):
        verif_empty = verify_answer_citations("Some invented clinical claim", [])
        self.assertFalse(verif_empty["has_citations"])
        self.assertEqual(verif_empty["hallucination_risk"], "HIGH")


class TestMedicationSafetyEngine(unittest.IsolatedAsyncioTestCase):
    """Validation of prescription safety, DDI, allergy, and hepatotoxicity contraindications."""

    def _create_mock_db(self, patient):
        mock_db = AsyncMock()
        mock_res = MagicMock()
        mock_res.scalar_one_or_none.return_value = patient
        mock_db.execute.return_value = mock_res
        return mock_db

    async def test_allergy_interception(self):
        mock_patient = SimpleNamespace(
            id="test-patient-uuid",
            disease_type="None",
            allergies="Penicillin, Sulfa",
        )
        mock_db = self._create_mock_db(mock_patient)

        prescribed_items = [{"name": "Amoxicillin 500mg", "generic_name": "amoxicillin", "dose_mg": 500, "frequency_per_day": 3}]
        safety = await evaluate_prescription_safety(mock_patient.id, prescribed_items, mock_db)

        self.assertEqual(safety["overall_level"], "RED")
        self.assertFalse(safety["can_proceed_without_override"])
        self.assertTrue(any(c["check_type"] == "allergy" for c in safety["checks"]))

    async def test_ddi_statin_gemfibrozil_interception(self):
        mock_patient = SimpleNamespace(
            id="test-patient-uuid",
            disease_type="MASLD",
            allergies="None",
        )
        mock_db = self._create_mock_db(mock_patient)

        prescribed_items = [
            {"name": "Lipitor 20mg", "generic_name": "atorvastatin", "dose_mg": 20, "frequency_per_day": 1},
            {"name": "Lopid 600mg", "generic_name": "gemfibrozil", "dose_mg": 600, "frequency_per_day": 2},
        ]
        safety = await evaluate_prescription_safety(mock_patient.id, prescribed_items, mock_db)

        self.assertEqual(safety["overall_level"], "RED")
        self.assertTrue(any(c["check_type"] == "drug_interaction" for c in safety["checks"]))

    async def test_paracetamol_dose_capping_in_cirrhosis(self):
        mock_patient = SimpleNamespace(
            id="test-patient-uuid",
            disease_type="Cirrhosis / Advanced Liver Disease",
            allergies="None",
        )
        mock_db = self._create_mock_db(mock_patient)

        # Prescribing 1000mg x 3 = 3000 mg/day (exceeds cirrhosis cap of 2000 mg/day)
        prescribed_items = [{"name": "Dolo 650 / Paracetamol 1000", "generic_name": "paracetamol", "dose_mg": 1000, "frequency_per_day": 3}]
        safety = await evaluate_prescription_safety(mock_patient.id, prescribed_items, mock_db)

        self.assertEqual(safety["overall_level"], "RED")
        self.assertTrue(any(c["check_type"] == "dose_cap_exceeded" for c in safety["checks"]))


if __name__ == "__main__":
    unittest.main()
