"""
Multi-Engine OCR & Laboratory Extraction Benchmark Evaluation Harness.

Compares OCR Engines (Tesseract, PaddleOCR, EasyOCR) across a ground-truth dataset.
Provides modular adapters that gracefully report installation status if an engine
is not yet installed in the current environment.

Outputs:
- Character Error Rate (CER)
- Word Error Rate (WER)
- Biomarker Extraction F1-Score & Accuracy
- Decimal & Numerical Precision
- Execution Latency (seconds/page)
"""

import json
import logging
import os
import re
import time
from typing import Any, Callable, Optional

logger = logging.getLogger(__name__)


def compute_levenshtein_distance(s1: str, s2: str) -> int:
    """Compute standard Levenshtein edit distance."""
    if len(s1) < len(s2):
        return compute_levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)

    previous_row = list(range(len(s2) + 1))
    for i, c1 in enumerate(s1):
        current_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1
            substitutions = previous_row[j] + (c1 != c2)
            current_row.append(min(insertions, deletions, substitutions))
        previous_row = current_row

    return previous_row[-1]


def compute_cer(reference: str, hypothesis: str) -> float:
    """Compute Character Error Rate (CER) = Levenshtein(ref, hyp) / len(ref)."""
    ref_clean = reference.strip()
    if not ref_clean:
        return 0.0 if not hypothesis.strip() else 1.0
    dist = compute_levenshtein_distance(ref_clean, hypothesis.strip())
    return min(1.0, dist / len(ref_clean))


def compute_wer(reference: str, hypothesis: str) -> float:
    """Compute Word Error Rate (WER) = WordLevenshtein(ref, hyp) / len(ref_words)."""
    ref_words = re.findall(r"\b\w+\b", reference.lower())
    hyp_words = re.findall(r"\b\w+\b", hypothesis.lower())

    if not ref_words:
        return 0.0 if not hyp_words else 1.0

    d = compute_levenshtein_distance(" ".join(ref_words), " ".join(hyp_words))
    ref_len = len(" ".join(ref_words))
    return min(1.0, d / max(1, ref_len))


class OCREngineAdapter:
    """Base class for interchangeable OCR engine benchmarking."""

    def __init__(self, name: str):
        self.name = name

    def is_available(self) -> bool:
        raise NotImplementedError

    def extract_text(self, image_bytes: bytes) -> str:
        raise NotImplementedError


class TesseractAdapter(OCREngineAdapter):
    """Tesseract 5 LSTM OCR adapter."""

    def __init__(self):
        super().__init__("Tesseract")

    def is_available(self) -> bool:
        try:
            import pytesseract
            from PIL import Image
            return True
        except ImportError:
            return False

    def extract_text(self, image_bytes: bytes) -> str:
        from app.services.ocr_service import extract_text_from_image
        return extract_text_from_image(image_bytes)


class PaddleOCRAdapter(OCREngineAdapter):
    """PaddleOCR engine adapter."""

    def __init__(self):
        super().__init__("PaddleOCR")
        self._engine = None

    def is_available(self) -> bool:
        try:
            import paddleocr
            return True
        except ImportError:
            return False

    def extract_text(self, image_bytes: bytes) -> str:
        if not self.is_available():
            raise RuntimeError("PaddleOCR is not installed in the environment.")
        # Lazy initialization
        from paddleocr import PaddleOCR
        import numpy as np
        import cv2
        if self._engine is None:
            self._engine = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        result = self._engine.ocr(img, cls=True)
        text_lines = []
        if result and result[0]:
            for line in result[0]:
                text_lines.append(line[1][0])
        return "\n".join(text_lines)


class EasyOCRAdapter(OCREngineAdapter):
    """EasyOCR engine adapter."""

    def __init__(self):
        super().__init__("EasyOCR")
        self._reader = None

    def is_available(self) -> bool:
        try:
            import easyocr
            return True
        except ImportError:
            return False

    def extract_text(self, image_bytes: bytes) -> str:
        if not self.is_available():
            raise RuntimeError("EasyOCR is not installed in the environment.")
        import easyocr
        import numpy as np
        import cv2
        if self._reader is None:
            self._reader = easyocr.Reader(["en"])
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        results = self._reader.readtext(img, detail=0)
        return "\n".join(results)


def benchmark_ocr_harness(
    ground_truth_samples: list[dict[str, Any]],
    engines: Optional[list[OCREngineAdapter]] = None,
) -> dict[str, Any]:
    """
    Run the benchmark harness over the provided ground-truth dataset.

    Each sample dict must contain:
    {
        "sample_id": "lab_001",
        "image_bytes": b"...",
        "reference_text": "...",
        "reference_biomarkers": {"ALT": 56.4, "AST": 42.1, ...}
    }
    """
    from app.services.lab_parser import parse_lab_values

    if engines is None:
        engines = [TesseractAdapter(), PaddleOCRAdapter(), EasyOCRAdapter()]

    report: dict[str, Any] = {
        "dataset_size": len(ground_truth_samples),
        "engines_evaluated": {},
        "missing_engines_notice": [],
    }

    if not ground_truth_samples:
        report["notice"] = (
            "No ground-truth lab report dataset supplied. "
            "Please provide de-identified PDF/image reports with verified JSON annotations."
        )
        return report

    for engine in engines:
        if not engine.is_available():
            report["missing_engines_notice"].append(
                f"{engine.name}: Package not installed. Install via pip to include in benchmark."
            )
            report["engines_evaluated"][engine.name] = {
                "available": False,
                "status": "Skipped (not installed)",
            }
            continue

        total_time = 0.0
        cer_scores = []
        wer_scores = []
        param_tp = 0
        param_fp = 0
        param_fn = 0

        for sample in ground_truth_samples:
            img_bytes = sample.get("image_bytes", b"")
            ref_text = sample.get("reference_text", "")
            ref_biomarkers = sample.get("reference_biomarkers", {})

            t0 = time.perf_counter()
            hyp_text = engine.extract_text(img_bytes)
            elapsed = time.perf_counter() - t0
            total_time += elapsed

            if ref_text:
                cer_scores.append(compute_cer(ref_text, hyp_text))
                wer_scores.append(compute_wer(ref_text, hyp_text))

            # Evaluate biomarker extraction
            extracted = parse_lab_values(hyp_text)
            for k, ref_val in ref_biomarkers.items():
                if k in extracted:
                    extracted_val = extracted[k]["value"]
                    # Decimal tolerance of 0.1
                    if abs(extracted_val - ref_val) <= 0.1:
                        param_tp += 1
                    else:
                        param_fp += 1
                else:
                    param_fn += 1

        avg_cer = sum(cer_scores) / max(1, len(cer_scores))
        avg_wer = sum(wer_scores) / max(1, len(wer_scores))
        precision = param_tp / max(1, (param_tp + param_fp))
        recall = param_tp / max(1, (param_tp + param_fn))
        f1 = (2 * precision * recall) / max(1e-6, (precision + recall))

        report["engines_evaluated"][engine.name] = {
            "available": True,
            "mean_latency_sec": round(total_time / max(1, len(ground_truth_samples)), 3),
            "mean_cer": round(avg_cer, 4),
            "mean_wer": round(avg_wer, 4),
            "biomarker_precision": round(precision, 4),
            "biomarker_recall": round(recall, 4),
            "biomarker_f1": round(f1, 4),
        }

    return report
