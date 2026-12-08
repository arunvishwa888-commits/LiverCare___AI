# System Architecture: MARKET SENTINEL AI

**Document:** `system_architecture.md`  
**System:** MARKET SENTINEL AI (AlphaFill)  
**Primary Source Documents:** `docs/PIPELINE.md`, `core/pipeline.py`, `backend/app/main.py`, `config.yaml`  

---

## 1. Architectural Philosophy and Design Principles

MARKET SENTINEL AI is architected as an event-driven, decoupled, multi-tier quantitative trading and research system. It separates data observation, machine learning inference, algorithmic strategy formulation, execution simulation, and post-trade analytics into strict, modular layers.

The architecture enforces five non-negotiable operational tenets:
1. **Pipeline Immutability:** Execution strategies (AlphaFill, Naive, TWAP, VWAP) must flow through the exact same 16 stages in the exact same sequence (`docs/PIPELINE.md`).
2. **Strict Chronological Causality:** Time advances monotonically ($t \to t+1$); state transformations and feature extractions at timestamp $t$ have zero access to timestamps $s > t$.
3. **Decoupled Simulation Boundaries:** The execution matching engine operates independently of the decision logic, ensuring that strategies cannot "cheat" or manipulate matching outcomes.
4. **Comprehensive Real-Time Telemetry:** Every execution event and risk evaluation is broadcast over WebSockets and persisted to a durable relational database.
5. **Auditable Decision Trails:** Every child order routing decision includes the complete feature snapshot, predicted probabilities, optimization scores, and human-readable rationale.

---

## 2. 5-Layer Executive Hierarchy & 16-Stage Pipeline

The platform is structured into five sequential executive layers comprising the official 16-stage pipeline:

```mermaid
flowchart TD
    subgraph OBSERVE["1. OBSERVE LAYER"]
        S1["Stage 1: Historical L2 Market Data Ingestion<br/>(src/data/loader.py)"] --> S2["Stage 2: Live WebSocket & Tick Streaming<br/>(src/data/websocket_ingest.py)"]
        S2 --> S3["Stage 3: 10-Level Limit Order Book Reconstruction<br/>(src/orderbook/engine.py)"]
        S3 --> S4["Stage 4: Causal Microstructure Feature Extraction<br/>(src/features/microstructure.py)"]
    end

    subgraph PREDICT["2. PREDICT LAYER"]
        S4 --> S5["Stage 5: Unified AI Prediction Layer<br/>• Fill Probability %<br/>• Adverse Selection Risk %<br/>• Short-Term Alpha Signal<br/>• Joint Regime (Liq/Vol)<br/>(models/predictor.py)"]
    end

    subgraph DECIDE["3. DECIDE LAYER (Strategy Specific)"]
        S5 --> S6["Stage 6: Execution Optimizer<br/>(Parent Side Enforced: BUY/WAIT or SELL/WAIT)<br/>(src/execution/optimizer.py)"]
        S6 --> S7["Stage 7: Dynamic Child Order Sizing & Routing<br/>• Size, Limit Price, Timing, Type<br/>(execution/adaptive_engine.py)"]
    end

    subgraph EXECUTE["4. EXECUTE LAYER (Shared Mechanics)"]
        S7 --> S8{"Stage 8: Pre-Trade Risk Gatekeeper<br/>• Participation Cap (15%)<br/>• Depth Cap (35%)<br/>• Volatility Circuit Breaker<br/>(src/risk/engine.py)"}
        S8 -- "BREACH / REJECT" --> S8_REJ["Stage 8B: Block Child Order<br/>Log Risk Event to DB<br/>(data/alphafill.db)"]
        S8 -- "PASS / APPROVED" --> S9["Stage 9: Execution Matching Simulator<br/>• FIFO Queue Tracking<br/>• Multi-Level Book Walk<br/>(simulation/fill_simulator.py)"]
        S9 --> S10["Stage 10: Realistic Slippage Computation<br/>(simulation/slippage.py)"]
        S10 --> S11["Stage 11: Non-Linear Market Impact & Depth Decay<br/>(simulation/market_impact.py)"]
    end

    subgraph MEASURE["5. MEASURE LAYER"]
        S11 --> S12["Stage 12: Position & Mark-to-Market P&L Tracker<br/>(src/db/session.py)"]
        S12 --> S13{"Stage 13: Post-Trade Risk Engine<br/>• Peak-to-Trough Drawdown<br/>• Inventory Exposure Limits<br/>• Slippage Drift Circuit Breaker<br/>(src/risk/post_trade.py)"}
        S13 --> S14["Stage 14: Perold (1988) Implementation Shortfall TCA<br/>(simulation/shortfall.py)"]
        S14 --> S15["Stage 15: Multi-Strategy Benchmarking<br/>(AlphaFill vs. Naive, TWAP, VWAP)<br/>(evaluation/comparison.py)"]
        S15 --> S16["Stage 16: Immutable Audit Trail & PDF/HTML Reports<br/>(reports/generator.py)"]
    end
```

---

## 3. Detailed Stage-to-Component Mapping

The following table provides the exact technical implementation mapping across files, primary classes, database entities, and test suites:

| Stage # | Stage Name | Implementation File | Primary Class / Function | Database / Storage Target | Test Suite |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | Historical L2 Ingestion | `src/data/loader.py`, `src/data/generator.py` | `MarketDepthLoader`, `SyntheticL2Generator` | `data/raw/`, `data/sample/` | `tests/test_data_loader.py` |
| **2** | Streaming Ingestion | `src/data/websocket_ingest.py`, `backend/app/main.py` | `LiveWebSocketFeedHandler.ingest_tick()` | In-memory buffer / Redis | `tests/test_ingestion.py` |
| **3** | Order Book Engine | `src/orderbook/book.py`, `src/orderbook/engine.py` | `OrderBookSnapshot`, `OrderBookEngine` | In-memory 10-level ladder | `tests/test_orderbook.py` |
| **4** | Feature Engineering | `src/features/microstructure.py`, `features/` | `MicrostructureFeatureExtractor` | `features` table | `tests/test_features.py` |
| **5** | AI Prediction Layer | `models/predictor.py` | `ModelPredictor`, `UnifiedPredictionResult` | `models/registry.json` | `tests/test_ml_models.py` |
| **6** | Execution Optimizer | `src/execution/optimizer.py`, `core/pipeline.py` | `AlphaFillExecutionOptimizer` | In-memory decision score | `tests/test_official_pipeline.py` |
| **7** | Dynamic Order Decision | `execution/adaptive_engine.py` | `AdaptiveExecutionEngine.evaluate()` | `executions` (in-flight) | `tests/test_adaptive_engine.py` |
| **8** | Pre-Trade Risk Check | `src/risk/engine.py`, `src/risk/limits.py` | `RiskEngine.evaluate()` | `risk_events` table | `tests/test_risk.py` |
| **9** | Execution Simulator | `simulation/fill_simulator.py` | `FillSimulator.execute_slice()` | `fills`, `orders` tables | `tests/test_fill_simulator.py` |
| **10** | Slippage Simulation | `simulation/slippage.py` | `SlippageSimulator.calculate_slippage()` | `executions` table | `tests/test_slippage.py` |
| **11** | Market Impact Model | `simulation/market_impact.py` | `MarketImpactModel.simulate_impact()` | Modified `OrderBookSnapshot` | `tests/test_slippage_impact_shortfall.py` |
| **12** | Position & P&L | `src/db/session.py`, `core/pipeline.py` | `record_position()`, `PositionTracker` | `positions` table | `tests/test_infrastructure_and_db.py` |
| **13** | Post-Trade Risk | `src/risk/post_trade.py` | `PostTradeRiskEngine.evaluate()` | `risk_events` table | `tests/test_risk_backtest.py` |
| **14** | Performance Analyzer | `simulation/shortfall.py` | `ImplementationShortfallCalculator` | `performance_metrics` | `tests/test_metrics_comparison.py` |
| **15** | Strategy Comparison | `evaluation/comparison.py`, `strategies/` | `StrategyComparator`, `TWAP`, `VWAP` | `backtest_runs` table | `tests/test_strategies.py` |
| **16** | Final Results & Audit | `reports/generator.py`, `src/analytics/reports.py` | `ReportGenerator.generate_pdf_report()` | `reports/`, PDF/HTML/CSV | `tests/test_report_generator.py` |

---

## 4. Subsystem Architectures

### A. FastAPI Backend Infrastructure (`backend/app/main.py`)
The backend provides REST APIs and bi-directional WebSocket endpoints for headless execution and dashboard telemetry:
- **`app.py` / `main.py`:** Initializes the FastAPI application, configures CORS (`allow_origins=["*"]`), and mounts REST routers:
  - `/api/v1/data`: Dataset management, validation, and upload pipeline.
  - `/api/v1/orderbook`: Real-time order book snapshots and depth ladders.
  - `/api/v1/features`: Microstructure feature calculations.
  - `/api/v1/models`: Model registry querying, inference, and SHAP attribution.
  - `/api/v1/execution`: Child order submission, manual overrides, and strategy runs.
  - `/api/v1/backtest`: Multi-strategy backtesting orchestration and history retrieval.
  - `/api/v1/analytics`: Transaction cost analysis and execution tear sheet generation.
- **WebSocket Connection Managers:**
  - `/ws/execution`: Streams real-time child order lifecycle events (`SUBMITTED`, `FILLED`, `CANCELLED`, `REJECTED`).
  - `/ws/orderbook/{symbol}`: Streams live reconstructed 10-level book quotes.

### B. Database Schema & Relational Models (`src/db/models.py`)
Persisted via SQLAlchemy ORM with SQLite (`data/alphafill.db`) and PostgreSQL compatibility:
1. **`instruments`:** Static ticker registry (symbol, exchange, currency, tick size, lot size, ISIN, baseline price, status).
2. **`backtest_runs`:** Top-level run summary (backtest ID, symbol, strategy, target quantity, horizon, fill rate, execution VWAP, total slippage bps, impact cost, metrics JSON).
3. **`executions`:** Individual child order audit records (execution ID, backtest ID, timestamp, symbol, side, action, order type, price, quantity, filled quantity, slippage bps, impact cost, decision features JSON, decision rationale, simulation label).
4. **`risk_events`:** Pre-trade and post-trade safety breach events (event ID, rule name, severity, action taken, limit value, observed value, timestamp).
5. **`orders` & `fills`:** Granular order matching records tracking price, volume, and execution timestamps.
6. **`positions`:** Mark-to-market inventory, cash balance, realized P&L, and unrealized P&L.

### C. Institutional User Interface & Dashboard (`streamlit_app/app.py`)
A comprehensive, institutional-grade dark terminal providing 10 interactive operational screens:
- **Page 1 (Dashboard):** High-level execution KPIs, active parent order monitor, and child order execution timeline.
- **Page 2 (Order Book):** Interactive 10-level visual order book ladder with live Bid/Ask volume bars.
- **Page 3 (Replay):** Historical tick-by-tick market replay with adjustable playback speed.
- **Page 4 (Execution):** Real-time parent order dispatch and live adaptive child routing.
- **Page 5 (Model Lab):** Machine learning model inspection, calibration curves, and feature importance.
- **Page 6 (Backtest):** Parameterized strategy backtesting engine across historical date ranges.
- **Page 7 (Comparison):** Side-by-side benchmarking across AlphaFill, Naive, TWAP, and VWAP.
- **Page 8 (Risk):** Pre-trade and post-trade risk limits monitor and triggered circuit breaker logs.
- **Page 9 (Analytics):** Perold implementation shortfall deconstruction and cost attribution.
- **Page 10 (Pipeline):** End-to-end 16-stage pipeline monitor tracking tick traversal through each stage.

---

## 5. Security, Privacy, and Environment Boundary Enforcement

To meet conference publication ethics and corporate governance requirements:
- **Zero Hardcoded Credentials:** All credentials, database URIs, and Redis endpoints are loaded dynamically from environment variables (`.env`) or fallback configs (`config.yaml`).
- **Sanitized Reports:** Exported PDF, HTML, and CSV tear sheets omit internal system paths, user IDs, and environment specifics.
- **Clear Research Demarcation:** All UI views, API schemas, and generated files display prominent warnings:
  ```
  [PAPER-TRADING & BACKTESTING PROTOTYPE ONLY • NOT FOR LIVE REAL-MONEY EXECUTION]
  ```
