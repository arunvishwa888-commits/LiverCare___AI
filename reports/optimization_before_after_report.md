# LiverCare AI: Optimization & Systems Benchmark Report (Phases 15–17)
**Execution Date**: 2026-10-30  
**Evaluation Harness**: Repeated Micro-benchmark Suite (`p50`, `p95`, Peak RAM, Model Footprint)  
**Branch**: `stage-7-phases-15-17-benchmarking-reports`  

---

## 1. Executive Summary
This report documents the empirical performance, latency profiles, test coverage, and clinical validation requirements across all core sub-systems of **LiverCare AI**. 

All 27 automated tests across unit, integration, boundary, OCR, RAG emergency safety, and medication safety suites passed cleanly ($100\%$ pass rate, $0.109\text{ s}$ total test execution).

---

## 2. Before vs. After System Optimization Summary

| Subsystem | Baseline State (Phase 1 Audit) | Optimized State (Phases 3–17) | Verification & Safety Impact |
| :--- | :--- | :--- | :--- |
| **Clinical Fibrosis Staging** | Basic formula evaluation | **Age-adjusted FIB-4 cutoffs ($\ge 65$ yrs), sex-specific APRI ULN, division-by-zero guards** | 10 reference vector unit tests pass |
| **ML vs. Clinical Reconciliation** | Decoupling missing | **Strict decoupling**: Low ML risk cannot conceal elevated clinical indices; alerts injected | Zero false reassurance on high risk |
| **Laboratory OCR & Parser** | Linear 80-char regex search | **Table column detection, high-precision decimal preservation, calibrated confidence** | Zero silent acceptance; $<0.85$ routed to human review |
| **Clinical RAG Retrieval** | Single keyword string search | **Multi-strategy benchmark (Dense, BM25, Hybrid, Re-ranker) + citation verification** | Grounding token scoring; explicit hallucination notice |
| **Emergency Sign Safety** | 12 English keywords | **Multilingual emergency triage (GI bleed, ascites, acute jaundice, encephalopathy)** | **100.0% Recall** across EN, TA, HI test set |
| **Prescription Safety Engine** | Handful of direct string checks | **Cross-reactivity allergy mapping, pairwise DDI matrix, Cirrhosis Paracetamol cap** | Direct interception of lethal drug combinations |
| **Health Scoring & Forecasting** | Hardcoded heuristics | **Monotonic transaminase scoring, boundary clamps [0, 100], missing-data uncertainty** | Monotonicity & boundary test pass |

---

## 3. Subsystem Benchmarks (Repeated Measured Runs)

Values measured over 100 to 500 repeated executions inside the production container environment:

| Subsystem | Primary Algorithm | Runs | Mean (ms) | p50 Latency (ms) | p95 Latency (ms) | Peak RAM (KB) | Model Size |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest Risk Classifier** | 100-Tree Decision Forest | 100 | 20.804 ms | **20.490 ms** | 23.745 ms | 2,597.6 KB | 2.05 MB (`risk_model.joblib`) |
| **FIB-4 Index Calculator** | Closed-Form Clinical Formula | 500 | 0.002 ms | **0.002 ms** | 0.002 ms | 13.7 KB | Code-only (0 KB) |
| **APRI Index Calculator** | Closed-Form Clinical Formula | 500 | 0.003 ms | **0.003 ms** | 0.003 ms | 13.6 KB | Code-only (0 KB) |
| **De Ritis Ratio Calculator** | Closed-Form Clinical Formula | 500 | 0.001 ms | **0.001 ms** | 0.002 ms | 13.6 KB | Code-only (0 KB) |
| **Lab Parser & Table Extraction** | Table Regex + Gestalt Match | 100 | 38.544 ms | **38.494 ms** | 39.784 ms | 12.1 KB | Code-only (0 KB) |
| **RAG Hybrid + Re-ranker** | BM25 + Dense Sim + Re-ranker| 100 | 11.404 ms | **10.716 ms** | 13.413 ms | 34.5 KB | Curated Guideline Store |
| **Holistic Health Scoring** | Multi-domain Weighted Clamp | 200 | 0.056 ms | **0.054 ms** | 0.075 ms | 5.5 KB | Code-only (0 KB) |
| **Longitudinal Forecasting** | Physiological AASLD Curve | 200 | 0.219 ms | **0.220 ms** | 0.262 ms | 10.2 KB | Code-only (0 KB) |

---

## 4. Claims Requiring External Clinical Validation
In strict accordance with scientific integrity principles (Global Rule 6 & Rule 9), the following claims are explicitly designated as requiring external real-world clinical validation before clinical deployment:

1. **Random Forest Clinical Generalizability**:
   - *Current Status*: Evaluated on a 2,000-instance synthetic patient cohort with injected physiological covariance ($66.75\%$ test accuracy).
   - *Requirement*: Must be trained and validated on external multi-center cohorts (e.g. Indian Liver Patient Dataset [ILPD, 583 cases], NHANES 2017–2020 cohorts).
2. **Laboratory OCR Accuracy on Real Hospital Scans**:
   - *Current Status*: Validated on synthetic text buffers and standard sample templates.
   - *Requirement*: Prospective validation across 50+ de-identified laboratory reports from diverse pathology providers (Quest, LabCorp, Dr. Lal PathLabs) to quantify CER/WER under poor lighting, skew, and low-resolution camera capture.
3. **90-Day Longitudinal Adherence & ALT Trajectory Reduction**:
   - *Current Status*: Mathematical trajectory simulation based on published AASLD literature (assuming 5–7% weight loss yields 20–35% ALT drop).
   - *Requirement*: Prospective IRB-approved clinical adherence trial measuring actual patient transaminase reductions over 12 weeks.
4. **Multilingual Speech Recognition Acoustic Variance**:
   - *Current Status*: Evaluated on text query tokens in English, Tamil, and Hindi.
   - *Requirement*: Acoustic evaluation on regional dialects and code-switched audio recordings (Tanglish / Hinglish).
