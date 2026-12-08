# Figures and Tables Plan (IEEE Conference Paper)

**Document:** `figures_and_tables_plan.md`  
**System:** MARKET SENTINEL AI (AlphaFill)  
**Target Submission Format:** IEEE Two-Column Conference Template (6 to 8 Pages)  

---

## 1. Visual Presentation Strategy

An IEEE conference paper requires a rigorous balance of conceptual architecture diagrams, mathematical formulations, empirical performance plots, and structured comparative tables. This plan specifies the exact set of 8 figures and 5 tables required for the paper, complete with captions, technical descriptions, data sources, and formatting specifications.

---

## 2. Comprehensive Figures Specification

### Fig. 1: System Architecture and 16-Stage Execution Pipeline
- **Placement:** Spanning both columns at top of Page 3 (System Architecture).
- **Format:** TikZ / Vector PDF (rendered from `docs/PIPELINE.md` Mermaid specification).
- **Caption:** *Fig. 1. End-to-end 5-layer system architecture and official 16-stage execution pipeline of MARKET SENTINEL AI, illustrating strict forward-in-time progression from raw Level 2 data ingestion to immutable decision audit logging.*
- **Key Details Illustrated:**
  - 5 Layers: Observe, Predict, Decide, Execute, Measure.
  - Strict stage flow from Stage 1 to Stage 16.
  - Stage 8 Pre-Trade Risk Gate rejection loop vs approved simulation path.
  - Stage 13 Post-Trade Risk circuit breaker loop.
  - Source File: `docs/PIPELINE.md`, `core/pipeline.py`.

### Fig. 2: Reconstructed 10-Level Order Book Depth Ladder
- **Placement:** Single column, Section III-A (Observe Layer).
- **Format:** Vector Matplotlib plot showing Bid (green) and Ask (red) volume bars across Levels 1–10.
- **Caption:** *Fig. 2. Point-in-time reconstruction of a 10-level Limit Order Book (LOB) snapshot for NSE:TCS, showing mid-price, micro-price offset, spread, and queue depth distribution.*
- **Key Details Illustrated:**
  - Depth asymmetry between Bid and Ask sides.
  - Position of Mid-Price $M(t)$ vs. Volume-Weighted Micro-Price $P_{\text{micro}}(t)$.
  - Touch Level 1 depth cap boundary (35%).
  - Source File: `src/orderbook/book.py`, `dashboard/charts.py`.

### Fig. 3: Causal Microstructure Feature Correlation Heatmap
- **Placement:** Single column, Section IV-A (Feature Engineering).
- **Format:** Seaborn heatmap plot.
- **Caption:** *Fig. 3. Correlation matrix across 22 causal microstructure features ($s \le t$), showing high mutual information between multi-level order imbalances and short-term price momentum.*
- **Key Details Illustrated:**
  - Correlation between $L1$, $\text{Top}5$, and $\text{Top}10$ order flow imbalance.
  - Decoupling between micro-volatility and static spread metrics.
  - Source File: `src/features/microstructure.py`.

### Fig. 4: Multi-Model ROC-AUC & Calibration Curves
- **Placement:** Single column, Section IV-B (Predictive Modeling).
- **Format:** Dual-panel line plot: Panel A (ROC-AUC for Fill Probability & Adverse Selection); Panel B (Reliability / Calibration Curve).
- **Caption:** *Fig. 4. Receiver Operating Characteristic (ROC-AUC) and binned probability calibration curves for Random Forest, XGBoost, and LSTM models evaluated on out-of-sample limit order executions.*
- **Key Details Illustrated:**
  - Discrimination performance for fill probability vs. adverse selection risk.
  - Expected Calibration Error (ECE) minimization via isotonic calibration.
  - Source File: `models/predictor.py`, `models/registry.json`.

### Fig. 5: Real-Time SHAP Waterfall Attribution for an Execution Decision
- **Placement:** Single column, Section V-C (Explainable Execution).
- **Format:** High-resolution horizontal waterfall plot (Matplotlib export).
- **Caption:** *Fig. 5. Exact Shapley Additive Explanations (SHAP) waterfall attribution decomposing the policy optimizer score into factor contributions across 8 decision variables for an adaptive child order routing event.*
- **Key Details Illustrated:**
  - Baseline score $\to$ final optimizer score.
  - Positive drivers: High fill probability (+0.24) and high liquidity (+0.18).
  - Negative penalties: Elevated adverse selection risk (-0.31).
  - Exact Shapley efficiency: $\sum \phi_i = \text{Score}(x) - \text{Score}(\text{baseline})$.
  - Source File: `src/analytics/explainability.py`, `reports/shap_waterfall_ui_explain.png`.

### Fig. 6: Perold (1988) Implementation Shortfall Deconstruction
- **Placement:** Single column, Section VI-B (Transaction Cost Analysis).
- **Format:** Stacked horizontal bar chart or waterfall decomposition.
- **Caption:** *Fig. 6. Empirical decomposition of total Perold (1988) Implementation Shortfall (bps) across Delay Cost, Execution Slippage, Opportunity Cost, and Indian Statutory Taxes (STT/GST).*
- **Key Details Illustrated:**
  - Breakdown showing that execution slippage accounts for the largest fraction, followed by statutory taxes and delay cost.
  - Source File: `simulation/shortfall.py`.

### Fig. 7: Cumulative Execution Trajectory & Slippage Over Time
- **Placement:** Spanning both columns or large single column, Section VI-C (Strategy Comparison).
- **Format:** Multi-line plot with 4 trajectories (AlphaFill, Naive, TWAP, VWAP).
- **Caption:** *Fig. 7. Intraday execution trajectory showing cumulative filled shares and realized slippage (bps) over an execution horizon of 100 ticks for a 10,000-share parent BUY order.*
- **Key Details Illustrated:**
  - Naive fills immediately with high instantaneous slippage.
  - TWAP and VWAP follow static linear and curve profiles, under-filling when quotes drift.
  - AlphaFill dynamically accelerates during calm liquid windows and pauses during volatility spikes.
  - Source File: `evaluation/comparison.py`, `dashboard/charts.py`.

### Fig. 8: Pre-Trade & Post-Trade Risk Event Distribution
- **Placement:** Single column, Section V-B (Risk Management).
- **Format:** Categorical bar chart.
- **Caption:** *Fig. 8. Distribution of 159 logged risk events in data/alphafill.db, illustrating automated circuit breaker interventions: High Volatility pauses, Wide Spread deferrals, and Touch Depth clamps.*
- **Key Details Illustrated:**
  - 94 Volatility pauses, 53 Wide Spread deferrals, 8 Depth cap reductions, 4 Drawdown halts.
  - Source File: `data/alphafill.db:risk_events`, `src/risk/engine.py`.

---

## 3. Comprehensive Tables Specification

### TABLE I: Causal Microstructure Feature Specifications ($s \le t$)
- **Caption:** *TABLE I. Summary of the 22 Causal Microstructure Features Extracted from 10-Level Order Book Depth.*
- **Columns:** `Feature Name`, `Mathematical Formula`, `Temporal Lookback`, `Category`, `Information Value`.
- **Source File:** `src/features/microstructure.py`.

### TABLE II: Machine Learning Model Hyperparameters and Configurations
- **Caption:** *TABLE II. Machine Learning Model Architectural Specifications and Training Hyperparameters.*
- **Columns:** `Model Family`, `Input Dimensions`, `Hidden Units / Trees`, `Learning Rate / Criterion`, `Calibration Method`, `Inference Latency (µs)`.
- **Entries:**
  - Random Forest: 22 inputs, 100 trees, max depth 12, Gini, Isotonic calibration.
  - XGBoost: 22 inputs, 150 estimators, max depth 6, logloss, `scale_pos_weight=3.2`.
  - LSTM: 22 inputs, 2 layers, 64 units, Adam lr=0.001, sequence length $T=15$.
- **Source File:** `models/random_forest.py`, `models/xgboost_model.py`, `models/lstm_model.py`.

### TABLE III: Indian Equity Universe & Statutory Cost Schedule (NSE/BSE)
- **Caption:** *TABLE III. Calibrated Indian Equity Instruments Catalog and Statutory Cost Schedule.*
- **Columns:** `Symbol`, `Exchange`, `Tick Size (INR)`, `Baseline Price (INR)`, `Statutory Fee Component`, `Rate (bps)`.
- **Entries:**
  - 15 NSE Symbols (TCS, INFY, RELIANCE, HDFCBANK, ICICIBANK, etc.).
  - STT: 1.0 bps; Stamp Duty: 0.15 bps; Exchange Turnover: 1.0 bps; Brokerage: 1.0 bps.
- **Source File:** `src/market/instruments.py`, `src/simulation/costs.py`, `config.yaml`.

### TABLE IV: Empirical Execution Performance Benchmarking (7,260 Runs)
- **Caption:** *TABLE IV. Comparative Execution Performance Across 7,260 Backtest Runs in data/alphafill.db.*
- **Columns:** `Strategy`, `Runs Count`, `Fill Rate (%)`, `Realized Slippage (bps)`, `Market Impact Cost (INR)`, `Shortfall (bps)`, `Max Drawdown (bps)`.
- **Entries:**
  - AlphaFill: 978 runs, 83.84% fill, +0.38 bps slippage, ₹0.51 impact.
  - Naive: 218 runs, 100% fill, 0.00 bps slippage, ₹0.00 impact.
  - NaiveStrategy (Multi-Tick): 2,967 runs, 81.40% fill, +0.11 bps slippage, ₹0.43 impact.
  - TWAPStrategy (Multi-Tick): 2,295 runs, 12.81% fill, -0.40 bps slippage, ₹0.44 impact.
  - VWAPStrategy (Multi-Tick): 257 runs, 58.37% fill, -2.82 bps slippage, ₹0.52 impact.
- **Source File:** `data/alphafill.db:backtest_runs`, `evaluation/comparison.py`.

### TABLE V: Ablation Study: Impact of Risk Gates & Adverse Selection Penalties
- **Caption:** *TABLE V. Ablation Study Evaluating Implementation Shortfall (bps) Under Component Disablement.*
- **Columns:** `Ablation Configuration`, `Fill Rate (%)`, `Average Slippage (bps)`, `Adverse Fills (%)`, `Total Shortfall (bps)`, `p-value (vs Full Model)`.
- **Configurations:**
  1. Full MARKET SENTINEL AI Model (Benchmark).
  2. Without Pre-Trade Risk Gate (No 15% participation cap, no 35% depth cap).
  3. Without Adverse Selection Model ($P_{\text{adverse}}$ disabled; routing by $P_{\text{fill}}$ only).
  4. Without Market Impact Decay ($\beta=0$).
  5. Without Indian Statutory Fee Awareness.
