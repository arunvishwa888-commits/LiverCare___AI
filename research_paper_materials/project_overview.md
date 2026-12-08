# Project Overview: MARKET SENTINEL AI

**Platform Codename:** AlphaFill / Market Sentinel AI  
**Repository Path:** `/Users/arunvishwa/RIT 3`  
**Target Paper Domain:** IEEE Computer Society / Computational Finance / Artificial Intelligence in Financial Markets  
**Date of Evidence Audit:** October 25, 2026  

---

## 1. Executive Summary

**MARKET SENTINEL AI** is an institutional-grade, AI-driven algorithmic order execution optimization, microstructure surveillance, and backtesting platform. Designed specifically to bridge the gap between academic limit order book (LOB) theory and practical institutional equity execution, the system targets Level 2 (L2) 10-level market-depth data from Indian equity exchanges (National Stock Exchange of India - NSE / Bombay Stock Exchange - BSE) alongside standard institutional benchmark data (NASDAQ LOBSTER Level 2).

Traditional institutional order execution relies predominantly on static scheduling heuristics such as:
1. **TWAP (Time-Weighted Average Price):** Slices child orders evenly across clock time intervals.
2. **VWAP (Volume-Weighted Average Price):** Slices child orders based on historical intraday volume curves.
3. **Naive Execution:** Immediately sends market orders or static resting limits without regard to instantaneous liquidity.

These legacy approaches suffer from severe drawbacks: they ignore point-in-time order book queue depletion, are blind to immediate adverse selection risk (e.g., executing aggressively right before an adverse price move or resting passively when an informed trader is sweeping the book), and lack real-time adaptive risk controls.

MARKET SENTINEL AI resolves these limitations through an integrated **16-Stage Execution Pipeline** organized into 5 executive layers:
- **Observe Layer (Stages 1–4):** Ingests historical and streaming tick/quote data, reconstructs 10-level limit order books, and computes 22 causal microstructure features without lookahead bias.
- **Predict Layer (Stage 5):** Employs machine learning models (Random Forest, XGBoost, and Long Short-Term Memory networks) to infer point-in-time fill probability, adverse selection risk, short-term alpha urgency, and joint liquidity-volatility regimes.
- **Decide Layer (Stages 6–7):** An adaptive policy optimizer dynamically computes child order sizing, limit prices, order types (`PASSIVE_LIMIT`, `ADAPTIVE_LIMIT`, `MARKET`), and dispatch timing while strictly enforcing parent order side immutability.
- **Execute Layer (Stages 8–11):** Implements a two-tier risk gatekeeper (pre-trade limits, depth caps, volatility circuit breakers) and a micro-simulation matching engine that models FIFO queue priority, multi-level book walks, directional slippage, and non-linear power-law market impact.
- **Measure Layer (Stages 12–16):** Evaluates mark-to-market positions, post-trade drawdown controls, Perold (1988) Implementation Shortfall deconstruction, multi-strategy benchmarking, and immutable decision audit logging.

---

## 2. Standing Compliance & Operational Rules (AGENTS.md)

The system architecture and research methodology are strictly governed by 7 core architectural compliance rules codified in `AGENTS.md` and verified in unit tests (`tests/test_compliance.py`):

| Rule # | Principle | Description & Technical Enforcement | Source Evidence |
| :--- | :--- | :--- | :--- |
| **Rule #1** | **Zero Data Fabrication** | The system strictly forbids inventing synthetic market ticks, falsifying prices, or manufacturing backtest results. Data loaders and validators halt execution immediately upon encountering missing, corrupted, or non-causal data. | `src/data/validator.py`, `tests/test_compliance.py:33` |
| **Rule #2** | **Paper-Trading Boundary** | Pure institutional research and simulation prototype. No real-money brokerage routing exists; order routing is simulated against reconstructed order books. | `README.md:42`, `backend/app/main.py:27` |
| **Rule #3** | **Strict Chronological Splitting** | Forward-in-time train/val/test splits ($T_{\text{train}} \to T_{\text{val}} \to T_{\text{test}}$). Random shuffling of time-series order book data is strictly prohibited to prevent data leakage. | `tests/test_compliance.py:61`, `models/predictor.py` |
| **Rule #4** | **Mandatory Simulation Labeling** | Every estimated or simulated metric (fill rate, slippage, market impact, queue position) is explicitly tagged with `label: "estimated/simulated"` and `is_simulated: True` across code, database schemas, APIs, and exported reports. | `config.yaml:19`, `tests/test_compliance.py:81` |
| **Rule #5** | **Zero Lookahead Bias** | Feature vectors computed at timestamp $t$ strictly utilize contemporaneous and historical observations from $s \le t$. Future windows $(t, t+H]$ are reserved exclusively for supervised ground-truth label generation. | `src/features/microstructure.py`, `tests/test_compliance.py:95` |
| **Rule #6** | **Immutable Decision Audit Logging** | Every algorithmic child order decision records the selected action, routing price, slice quantity, net optimization score breakdown, and the exact point-in-time feature snapshot into SQLite/PostgreSQL. | `src/db/session.py`, `tests/test_compliance.py:119` |
| **Rule #7** | **Modular Exchange Architecture** | Supports multiple Indian equity tickers (NSE/BSE) and international equities without core logic modification. | `src/market/instruments.py`, `tests/test_indian_market.py:42` |

---

## 3. High-Level Technology Stack

The platform is engineered as a production-grade, distributed, full-stack quantitative research suite:

- **Core Analytics & ML:** Python 3.11+, NumPy, Pandas, Scikit-learn, XGBoost, PyTorch (configured for Apple Silicon MPS / CPU), SHAP (Shapley Additive Explanations).
- **Backend Architecture:** FastAPI async web service (`backend/app/main.py`), Pydantic v2 schemas (`backend/app/schemas/`), Uvicorn ASGI server.
- **Real-Time Telemetry & Streaming:** WebSockets (`/ws/execution`, `/ws/orderbook/{symbol}`), Redis 7 (pub/sub market data cache and tick streaming).
- **Persistence & Auditing:** SQLite (`data/alphafill.db`, 8.7 MB active backtest database) / PostgreSQL (production SQL database with Alembic migration versioning).
- **User Interface & Visualizations:** Streamlit 10-page institutional dark-terminal dashboard (`streamlit_app/app.py`), Plotly interactive depth ladders and microstructure charts, Matplotlib report figure generator.
- **Reporting & Compliance:** Automated institutional PDF tear sheet generation via Matplotlib `PdfPages` and self-contained audit HTML reports (`reports/generator.py`).
- **Testing & Verification:** Pytest suite containing 45 test files covering end-to-end pipeline execution, compliance validation, and Indian market mechanics.

---

## 4. Key Repository Structure

```
/Users/arunvishwa/RIT 3/
├── app.py                      # Top-level Streamlit entrypoint
├── config.yaml                 # Central system configuration (fees, risk limits, models)
├── docker-compose.yml          # Container configuration (FastAPI, Redis, PostgreSQL, Streamlit)
├── README.md                   # Comprehensive project documentation
├── AGENTS.md                   # Standing compliance rules (Rules #1 - #7)
│
├── core/                       # 16-Stage Pipeline Orchestrator
│   └── pipeline.py             # AlphaFillPipelineOrchestrator implementation
│
├── backend/                    # FastAPI Microservices
│   ├── Dockerfile
│   └── app/
│       ├── main.py             # API entrypoint, WebSockets, and CORS setup
│       ├── api/v1/             # REST Routers (data, orderbook, models, execution, etc.)
│       └── schemas/            # Pydantic request/response validation models
│
├── src/                        # Core Domain Library
│   ├── data/                   # L2 data loader, validator, synthetic L2 generator
│   ├── orderbook/              # 10-level LOB snapshot, engine, micro-price reconstruction
│   ├── features/               # Causal microstructure feature extractors (s <= t)
│   ├── models/                 # Model wrappers (Fill, Adverse Selection, Alpha, Predictor)
│   ├── execution/              # Adaptive optimizer, buy/sell agents, policy engine
│   ├── simulation/             # Matching engine, slippage, power-law impact, costs
│   ├── risk/                   # Pre-trade risk engine, post-trade limits, circuit breakers
│   ├── market/                 # Indian instruments catalog, trading session calendar
│   ├── analytics/              # SHAP explainability engine, audit report generator
│   └── db/                     # SQLAlchemy models, SQLite/PostgreSQL session manager
│
├── models/                     # Trained Model Artifacts & Registry
│   ├── registry.json           # Model metadata, features used, and calibration records
│   ├── rf_fill/                # Trained Random Forest fill probability model
│   ├── rf_adverse/             # Trained Random Forest adverse selection model
│   ├── rf_alpha/               # Trained Random Forest alpha urgency model
│   ├── xgb_fill/               # Trained XGBoost fill probability model
│   ├── xgb_adverse/            # Trained XGBoost adverse selection model
│   └── xgb_alpha/              # Trained XGBoost alpha urgency model
│
├── data/                       # Experimental Datasets & Database
│   ├── alphafill.db            # Active SQLite database (7,260 backtests, 7,632 executions)
│   ├── raw/                    # Raw LOBSTER Level 2 benchmarks & CSV uploads
│   ├── processed/              # Parquet files (e.g., aapl_20120621_lobster_10.parquet)
│   └── sample/                 # 10-level synthetic order books & event streams (NSE symbols)
│
├── dashboard/ & streamlit_app/ # Multi-Page Institutional Dark Terminal
│   └── pages/                  # 10 specialized interactive terminal views
│
├── reports/                    # Generated audit tear sheets (PDF, HTML, CSV, SHAP plots)
└── tests/                      # 45 Pytest verification suites (unit, regression, compliance)
```

---

## 5. Summary of System Assets & Artifacts

- **Active Database Records:** 7,260 completed backtest runs, 7,632 child order execution logs, 159 triggered pre-trade and post-trade risk events, and 15 configured Indian equity instruments.
- **Trained Model Registry:** Serialized models across Random Forest and XGBoost with exact 22-feature signatures and probability calibration records.
- **Comprehensive Test Suite:** 45 automated test modules validating order reconstruction, zero lookahead bias, Perold implementation shortfall math, and Indian statutory fee computations.
