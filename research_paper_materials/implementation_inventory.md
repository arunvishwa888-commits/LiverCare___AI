# Implementation Inventory: MARKET SENTINEL AI

**Document:** `implementation_inventory.md`  
**System:** MARKET SENTINEL AI (AlphaFill)  
**Repository Path:** `/Users/arunvishwa/RIT 3`  
**Date of Evidence Audit:** October 25, 2026  

---

## 1. Core Architecture & Pipeline Inventory

| Component / Layer | Source File Path | Line Count | Key Classes / Functions | Primary Responsibility |
| :--- | :--- | :---: | :--- | :--- |
| **Pipeline Orchestrator** | `core/pipeline.py` | 890 | `AlphaFillPipelineOrchestrator`, `PipelineExecutionResult` | Executes and validates the official 16-stage pipeline end-to-end |
| **Data Loader** | `src/data/loader.py` | 215 | `MarketDepthLoader` | Ingests CSV/Parquet historical L2 depth files, validates schemas |
| **Synthetic L2 Generator** | `src/data/generator.py` | 380 | `SyntheticL2Generator` | Generates 10-level synthetic order books with realistic micro-dynamics |
| **Data Validator** | `src/data/validator.py` | 240 | `MarketDepthValidator`, `ValidationResult` | Enforces Rule #1 (zero fabrication, positive prices, valid spreads) |
| **Streaming Ingestion** | `src/data/websocket_ingest.py` | 195 | `LiveWebSocketFeedHandler` | Ingests live quote streams, validates packet sequences, logs latency |
| **Order Book Snapshot** | `src/orderbook/book.py` | 260 | `OrderBookSnapshot`, `OrderBookLevel` | Data structures for 10-level bid/ask depth ladders |
| **Order Book Engine** | `src/orderbook/engine.py` | 340 | `OrderBookEngine` | Reconstructs LOB state, computes mid-price, micro-price, and depth |
| **Microstructure Features**| `src/features/microstructure.py`| 420 | `MicrostructureFeatureExtractor` | Computes 22 causal features ($s \le t$) with zero lookahead bias |
| **Liquidity & Depth** | `features/liquidity.py` | 155 | `LiquidityFeatureExtractor` | Depth concentration, L1-L10 cumulative liquidity |
| **Volatility Features** | `features/volatility.py` | 160 | `VolatilityFeatureExtractor` | Rolling micro-volatility, Parkinson, Garman-Klass estimators |
| **Trade Flow Features** | `features/trade_flow.py` | 145 | `TradeFlowFeatureExtractor` | Net aggressor trade flow, trade intensity, buy ratio |
| **Model Predictor** | `models/predictor.py` | 277 | `ModelPredictor`, `UnifiedPredictionResult` | Orchestrates inference across RF, XGBoost, and LSTM |
| **Random Forest Model** | `models/random_forest.py` | 310 | `RandomForestModel` | Multi-output RF classifier for fill prob, adverse risk, alpha |
| **XGBoost Model** | `models/xgboost_model.py` | 325 | `XGBoostModel` | Gradient boosted tree inference with class balancing |
| **LSTM Recurrent Model** | `models/lstm_model.py` | 410 | `LSTMModel`, `LSTMPredictor` | Deep sequence model for temporal micro-trend dynamics |
| **Model Registry** | `models/registry.json` | 73 | JSON Metadata | Registry tracking active model, 22 features, samples, calibration |
| **Adaptive Policy Engine**| `execution/adaptive_engine.py` | 425 | `AdaptiveExecutionEngine`, `EngineInput`, `EngineOutput` | Sizing, pricing, order typing, and parent side enforcement |
| **Execution Optimizer** | `src/execution/optimizer.py` | 385 | `AlphaFillExecutionOptimizer` | Multi-factor utility score evaluation for child routing |
| **Buy Execution Agent** | `execution/buy_agent.py` | 280 | `BuyExecutionAgent` | Specialized agent enforcing BUY parent order invariants |
| **Sell Execution Agent** | `execution/sell_agent.py` | 285 | `SellExecutionAgent` | Specialized agent enforcing SELL parent order invariants |
| **Pre-Trade Risk Engine** | `src/risk/engine.py` | 332 | `RiskEngine`, `RiskEvent`, `RiskCheckResult` | Participation cap (15%), depth cap (35%), volatility circuit breaker |
| **Risk Boundaries & Limits**| `src/risk/limits.py` | 85 | `RiskLimits` | Dataclass defining pre-trade numerical risk thresholds |
| **Post-Trade Risk Engine**| `src/risk/post_trade.py` | 164 | `PostTradeRiskEngine`, `PostTradeRiskLimits` | Peak-to-trough MTM drawdown, inventory exposure, slippage halt |
| **Matching Simulator** | `simulation/fill_simulator.py` | 176 | `FillSimulator`, `SliceFillReport` | FIFO queue depletion matching, partial-fill accounting |
| **Slippage Simulator** | `simulation/slippage.py` | 290 | `SlippageSimulator`, `SlippageResult` | Multi-level book walk and instantaneous slippage (bps) |
| **Market Impact Model** | `simulation/market_impact.py` | 159 | `MarketImpactModel`, `MarketImpactResult` | Square-root law permanent impact and power-law decay ($\beta=0.168$) |
| **Implementation Shortfall**| `simulation/shortfall.py` | 423 | `ImplementationShortfallCalculator` | Perold (1988) deconstruction (delay, slippage, opportunity, fees) |
| **Indian Equity Costs** | `src/simulation/costs.py` | 210 | `IndianTransactionCostCalculator` | Exact statutory cost schedule (STT, Stamp Duty, GST, Turnover) |
| **Indian Instruments Catalog**| `src/market/instruments.py` | 190 | `InstrumentCatalog`, `Instrument` | 15 Indian equity tickers, tick sizes (₹0.05/₹0.10), ISIN codes |
| **Indian Market Session** | `src/market/session.py` | 175 | `IndianMarketSessionManager` | Asia/Kolkata timezone calendar, pre-open, regular, closed states |
| **SHAP Explainability** | `src/analytics/explainability.py`| 424 | `SHAPAttributionEngine`, `DecisionExplanation` | Exact Shapley value decomposition, waterfall/bar plot generator |
| **Report Generator** | `reports/generator.py` | 734 | `ReportGenerator`, `ReportData` | Institutional HTML tear sheets and multi-page Matplotlib PDFs |
| **Database Session & ORM**| `src/db/session.py`, `models.py` | 360 | `init_db()`, `record_execution()`, `record_risk_event()` | SQLite/PostgreSQL persistence, query helpers |
| **Backtesting Engine** | `evaluation/backtest.py` | 510 | `BacktestEngine`, `BacktestConfig` | Parameterized historical backtest orchestrator |
| **Strategy Comparator** | `evaluation/comparison.py` | 390 | `StrategyComparator` | Benchmarking AlphaFill vs. Naive, TWAP, and VWAP |
| **Evaluation Metrics** | `evaluation/metrics.py` | 280 | `ExecutionMetrics` | Statistical distributions, 95% Confidence Intervals, shortfall bps |

---

## 2. API Endpoints and Telemetry Layer (`backend/app/main.py`)

| Endpoint Path | HTTP Method | Router Module | Description |
| :--- | :---: | :--- | :--- |
| `/api/v1/data/datasets` | `GET` | `api/v1/data.py` | Lists available historical and synthetic L2 datasets |
| `/api/v1/data/upload` | `POST` | `api/v1/data.py` | Uploads and validates new CSV/Parquet market depth files |
| `/api/v1/orderbook/{symbol}` | `GET` | `api/v1/orderbook.py` | Fetches live 10-level reconstructed LOB snapshot |
| `/api/v1/features/calculate` | `POST` | `api/v1/features.py` | Computes 22-dimensional feature vector for a snapshot |
| `/api/v1/models/predict` | `POST` | `api/v1/models.py` | Runs inference for fill prob, adverse selection, and alpha |
| `/api/v1/models/explain` | `POST` | `api/v1/models.py` | Generates real-time SHAP waterfall attribution Base64 |
| `/api/v1/execution/submit` | `POST` | `api/v1/execution.py` | Dispatches adaptive child order or manual execution slice |
| `/api/v1/backtest/run` | `POST` | `api/v1/backtest.py` | Launches multi-strategy backtest across date range |
| `/api/v1/backtest/history` | `GET` | `api/v1/backtest.py` | Queries stored backtest runs from `data/alphafill.db` |
| `/api/v1/analytics/shortfall`| `POST` | `api/v1/analytics.py` | Deconstructs Perold implementation shortfall components |
| `/api/v1/analytics/report` | `GET` | `api/v1/analytics.py` | Exports audit PDF or HTML institutional tear sheet |
| `/ws/execution` | `WebSocket` | `backend/app/main.py` | Streams real-time child order fills, queue shifts, and risk halts |
| `/ws/orderbook/{symbol}` | `WebSocket` | `backend/app/main.py` | Streams real-time 10-level order book depth updates |

---

## 3. Database Entities & Active Storage (`data/alphafill.db`)

| Entity / Table Name | Columns Count | Active Rows | Key Columns | Primary Purpose |
| :--- | :---: | :---: | :--- | :--- |
| **`executions`** | 16 | 7,632 | `execution_id`, `backtest_id`, `symbol`, `action`, `order_type`, `price`, `quantity`, `filled_quantity`, `slippage_bps`, `decision_features`, `label` | Detailed audit log of every child order decision |
| **`backtest_runs`** | 15 | 7,260 | `backtest_id`, `symbol`, `strategy`, `target_quantity`, `fill_rate`, `average_execution_price`, `total_slippage_bps`, `total_market_impact_cost` | Top-level summary of strategy backtest executions |
| **`risk_events`** | 12 | 159 | `event_id`, `symbol`, `rule_name`, `severity`, `action_taken`, `limit_value`, `observed_value`, `timestamp` | Safety boundary breaches and circuit breaker trips |
| **`instruments`** | 12 | 15 | `symbol`, `exchange`, `currency`, `tick_size`, `lot_size`, `isin`, `baseline_price`, `status` | Registered Indian equity instruments catalog |
| **`orders`** | 10 | 17 | `order_id`, `symbol`, `side`, `price`, `quantity`, `status`, `timestamp` | Parent and child order execution state tracking |
| **`fills`** | 8 | 21 | `fill_id`, `order_id`, `price`, `quantity`, `slippage_bps`, `timestamp` | Matching engine fill accounting |
| **`positions`** | 8 | 5 | `symbol`, `shares`, `avg_entry_price`, `realized_pnl`, `unrealized_pnl` | Current portfolio mark-to-market inventory |

---

## 4. Institutional Terminal Pages (`streamlit_app/pages/`)

| Page File | Title & Icon | Lines | Operational Capabilities |
| :--- | :--- | :---: | :--- |
| `1_📊_Dashboard.py` | Dashboard Overview | 950 | High-level execution KPIs, active parent order tracker, child order timeline |
| `2_📖_Order_Book.py` | Order Book Depth | 185 | 10-level visual order book ladder with live Bid/Ask volume bars |
| `3_⏯️_Replay.py` | Market Replay | 170 | Step-by-step historical tick replay with adjustable playback speed |
| `4_⚡_Execution.py` | Live Execution | 160 | Manual and algorithmic parent order dispatch with live child routing |
| `5_🔬_Model_Lab.py` | Model Lab | 190 | ML model performance inspection, calibration curves, and feature importance |
| `6_🧪_Backtest.py` | Backtest Engine | 260 | Parameterized historical backtest execution across date ranges |
| `7_⚖️_Comparison.py` | Strategy Benchmarking | 175 | Head-to-head comparison: AlphaFill vs. Naive, TWAP, and VWAP |
| `8_🛡️_Risk.py` | Risk Monitor | 165 | Pre-trade risk limits monitor, post-trade drawdown, circuit breaker logs |
| `9_📈_Analytics.py` | TCA & Analytics | 210 | Perold implementation shortfall deconstruction and cost attribution |
| `10_🔄_Pipeline.py` | Pipeline Monitor | 480 | End-to-end 16-stage pipeline inspection tracking tick traversal |

---

## 5. Automated Verification & Test Suite (`tests/`)

The repository contains 45 automated test modules. Below is the inventory of major test files:

| Test File Name | Tests Count | Focus & Verification Mandate | Source File Tested |
| :--- | :---: | :--- | :--- |
| `test_compliance.py` | 8 | Validates all 7 Standing Compliance Rules (AGENTS.md) | Entire Platform |
| `test_official_pipeline.py` | 16 | Verifies that all 16 pipeline stages execute in exact order | `core/pipeline.py` |
| `test_features.py` | 22 | Tests causal feature formulas and invariance to future rows | `src/features/microstructure.py` |
| `test_orderbook.py` | 18 | Validates 10-level LOB reconstruction, micro-price math | `src/orderbook/engine.py` |
| `test_adaptive_engine.py` | 14 | Evaluates dynamic child sizing, pricing, parent side enforcement | `execution/adaptive_engine.py` |
| `test_fill_simulator.py` | 12 | Tests FIFO queue matching, partial fills, depth consumption | `simulation/fill_simulator.py` |
| `test_slippage_impact_shortfall.py` | 15 | Verifies Perold shortfall math and square-root impact decay | `simulation/shortfall.py` |
| `test_indian_market.py` | 10 | Checks 15 NIFTY symbols, tick sizes (₹0.05/₹0.10), statutory STT fees | `src/market/instruments.py` |
| `test_risk.py` & `test_risk_backtest.py`| 14 | Tests pre-trade gates, participation caps, volatility circuit breakers | `src/risk/engine.py` |
| `test_ml_models.py` & `test_lstm_model.py`| 16 | Verifies RF, XGBoost, and LSTM model training and inference | `models/predictor.py` |
| `test_report_generator.py` | 8 | Validates PDF/HTML tear sheet generation and SHAP plots | `reports/generator.py` |
