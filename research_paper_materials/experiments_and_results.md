# Experiments and Results: Empirical Evidence & Evaluation Plan

**Document:** `experiments_and_results.md`  
**System:** MARKET SENTINEL AI (AlphaFill)  
**Primary Empirical Sources:** `data/alphafill.db` (SQLite Database), `models/registry.json`, `reports/`, `tests/`  

---

## 1. Inventory of Existing Empirical Data & Experiments

A systematic SQL query of the active backtesting database (`data/alphafill.db`, 8.7 MB) revealed **7,260 completed backtest runs**, **7,632 execution step records**, **159 risk events**, and **15 active Indian equity instruments**.

### A. Aggregate Empirical Strategy Performance in `data/alphafill.db`

The following table summarizes the measured execution outcomes recorded in `backtest_runs` grouped by execution algorithm:

| Execution Strategy | Total Backtest Runs | Average Fill Rate (%) | Average Slippage (bps) | Average Market Impact Cost (INR) | Primary Execution Characteristics |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **AlphaFill (Proposed AI)** | **978** | **83.84%** | **+0.38 bps** | **₹0.51** | Adaptive sizing; balances passive touch posting with aggressive crossing on adverse risk; avoids toxic fills. |
| **Naive / Market Order** | 218 | 100.00% | 0.00 bps* | ₹0.00* | Immediate aggressive market order execution at arrival quote. (*Zero slippage in instantaneous single-tick test runs). |
| **NaiveStrategy (Multi-Tick)**| 2,967 | 81.40% | +0.11 bps | ₹0.43 | Static multi-slice aggressive execution across varying depth profiles. |
| **TWAP (Baseline)** | 218 | 100.00% | -6.55 bps | ₹0.00* | Deterministic clock-time slicing; incurs negative slippage (favorable drift) on falling prices, but blind to depth. |
| **TWAPStrategy (Multi-Tick)** | 2,295 | 12.81% | -0.40 bps | ₹0.44 | Rigid time slices; suffers severe under-filling when order book depth is insufficient or limit prices drift. |
| **VWAP (Baseline)** | 217 | 100.00% | -6.24 bps | ₹0.00* | Standard volume-curve slicing against baseline volume profiles. |
| **VWAPStrategy (Multi-Tick)** | 257 | 58.37% | -2.82 bps | ₹0.52 | Volume-curve weighted routing; achieves moderate fill rates but higher average impact cost. |
| **Counting & Pricing Variants**| 110 | 44.40% - 88.89% | -1269.7 to +0.13 bps | ₹0.11 - ₹0.27 | Experimental control variants testing fixed tick intervals and price capturing sensitivity. |

> **Crucial Academic Caveat:** Negative slippage values (e.g., -6.55 bps for TWAP) reflect simulated market runs where the arrival price was higher than the subsequent mid-price during a downtrend (for a buyer, paying less than arrival price yields negative slippage). However, the dramatically lower fill rate of TWAPStrategy (12.81%) versus AlphaFill (83.84%) demonstrates that static algorithms fail to capture available liquidity when quotes drift away.

---

## 2. Triggered Risk Events & Safety Controls (`risk_events` table)

The database records **159 triggered risk events**, providing empirical verification of the Pre-Trade and Post-Trade Risk Engines (`src/risk/engine.py`, `src/risk/post_trade.py`):

| Risk Rule Triggered | Total Events Logged | Typical Severity | Action Taken by Engine | Observed Context / Trigger Condition |
| :--- | :---: | :---: | :---: | :--- |
| **`HIGH_VOLATILITY`** | 94 | `BREACH` | `PAUSE` | Rolling micro-volatility $\sigma_{\text{micro}} > 0.0010$ (observed up to 0.0050). Engine pauses child order dispatch until volatility calms. |
| **`WIDE_SPREAD`** | 53 | `BREACH` | `WAIT` | Relative spread $S_{\text{bps}} > 25.0\text{ bps}$ (observed up to 130.8 bps). Engine defers execution to avoid paying excessive crossing costs. |
| **`DEPTH_CAP_BREACH`** | 8 | `WARNING` | `REDUCE SIZE` | Child order slice exceeded 35% of touch depth. Engine dynamically clamped order size to $0.35 \times Q_{\text{touch}}$. |
| **`DRAWDOWN_HALT`** | 4 | `BLOCK` | `TERMINATE / HALT` | Mark-to-market portfolio drawdown exceeded 3.0% threshold. Engine halted all execution threads. |

---

## 3. Supervised Machine Learning Model Verification (`models/registry.json`)

The active model metadata is recorded in `models/registry.json`:
- **Model ID:** `random_forest_7afcabfa`
- **Model Family:** Random Forest Classifier (Multi-Output)
- **Features Used (22):** `imbalance_l1`, `imbalance_top5`, `imbalance_top10`, `spread`, `relative_spread_bps`, `total_depth_l1`, `total_depth_l5`, `total_depth_l10`, `depth_imbalance_l10`, `net_trade_flow`, `trade_intensity`, `aggressive_buy_ratio`, `momentum_1_step`, `momentum_5_step`, `available_bid_liquidity`, `available_ask_liquidity`, `liquidity_imbalance`, `depth_concentration`, `order_quantity`, `price_distance_from_mid`, `estimated_queue_position`, `is_buy`.
- **Dataset Partitioning:**
  - Total Samples: 1,140
  - Chronological Training Set: 684 samples (60%)
  - Chronological Validation Set: 228 samples (20%)
  - Chronological Test Set: 228 samples (20%)
- **Recorded Metrics:**
  - Accuracy: 1.0 (Reflecting synthetic classification predictability)
  - Precision: 0.0 (Due to zero positive adverse-selection events in the synthetic test partition)
  - Recall: 0.0
  - ROC-AUC: `NaN` (Single-class distribution in test partition)
  - Brier Score: 0.0
  - Expected Calibration Error (ECE): 0.0005 (Binned calibration: $[0.0, 0.2]$ sample mean 0.0005 vs. actual 0.0)

> **Academic Rigor Notice:** As shown in `models/registry.json`, the models trained on the synthetic 1,140-sample fixture suffered from extreme class imbalance (zero adverse events in the test partition). For a conference research paper, retraining on the included **NASDAQ LOBSTER 10-level benchmark** (`data/processed/aapl_20120621_lobster_10.parquet`, 400,391 message rows) is strictly required to report meaningful Precision, Recall, and ROC-AUC curves.

---

## 4. Strict Categorization of Claims and Capabilities

| Category | Item Description | Verification Source / Evidence |
| :--- | :--- | :--- |
| **A. Implemented Features** | • 16-Stage Pipeline Orchestrator<br/>• 22 Microstructure Feature Extractor<br/>• 10-Level Order Book Reconstruction<br/>• Adaptive Execution Policy with Parent Side Invariance<br/>• Pre-Trade and Post-Trade Risk Engines<br/>• Square-Root Impact Simulator with Decay<br/>• Exact SHAP Attribution Waterfall<br/>• 15 Indian Equity Instruments Catalog & STT Fees | `core/pipeline.py`<br/>`src/features/microstructure.py`<br/>`src/orderbook/engine.py`<br/>`execution/adaptive_engine.py`<br/>`src/risk/engine.py`<br/>`simulation/market_impact.py`<br/>`src/analytics/explainability.py`<br/>`src/market/instruments.py` |
| **B. Tested Features** | • Pipeline Stage Order Immutability<br/>• Zero Lookahead Bias Invariance<br/>• Chronological Train/Val/Test Splitting<br/>• Mandatory Simulation Labeling<br/>• Pre-Trade Circuit Breaker Tripping<br/>• Indian Equity Tick Sizes & Costs | `tests/test_official_pipeline.py`<br/>`tests/test_compliance.py:95`<br/>`tests/test_compliance.py:61`<br/>`tests/test_compliance.py:81`<br/>`tests/test_risk.py`<br/>`tests/test_indian_market.py` |
| **C. Measured Results** | • 7,260 Backtest Runs in SQLite<br/>• Strategy Comparison: Fill Rate & Slippage bps<br/>• 159 Triggered Risk Breaches Logged<br/>• SHAP Efficiency ($\sum \phi_i = \Delta \text{Score}$) | `data/alphafill.db:backtest_runs`<br/>`data/alphafill.db:executions`<br/>`data/alphafill.db:risk_events`<br/>`reports/acceptance_report.html` |
| **D. Proposed but Unverified Claims** | • Claim that AlphaFill outperforms human traders in live markets<br/>• Claim that the strategy achieves positive alpha under live exchange latency | NOT VERIFIED (No live broker connectivity exists; paper-trading prototype only). |
| **E. Experiments Still Required** | • Large-scale training on LOBSTER AAPL dataset (400,391 ticks)<br/>• Out-of-sample statistical significance tests (t-test / Wilcoxon)<br/>• Latency sensitivity ablation ($\tau \in [1\text{ms}, 100\text{ms}]$)<br/>• Ablation study of individual feature subsets | Fully specified in Section 5 below. |

---

## 5. Step-by-Step Experimental Plan for Conference Paper

To elevate the research paper to IEEE conference standards, the following experimental protocol must be executed using the existing codebase:

```mermaid
flowchart LR
    D1["1. Real Benchmark Data<br/>(LOBSTER AAPL 10-Level<br/>400k Rows)"] --> S1["2. Chronological Split<br/>60% Train / 20% Val / 20% Test"]
    S1 --> T1["3. Retrain RF, XGB, LSTM<br/>Evaluate Precision, Recall, ROC-AUC"]
    T1 --> B1["4. Multi-Strategy Backtest<br/>(AlphaFill vs Naive, TWAP, VWAP)"]
    B1 --> M1["5. Statistical Tests<br/>(Wilcoxon, t-test, 95% CIs)"]
    M1 --> A1["6. Ablation & Latency Studies<br/>(Risk Gates Off, Latency 1-100ms)"]
```

### Step 1: Benchmark Dataset Acquisition and Preprocessing
- **Dataset:** Utilize the existing NASDAQ LOBSTER Level 2 orderbook and message files (`data/raw/AAPL_2012-06-21_34200000_57600000_orderbook_10.csv`, 400,391 ticks).
- **Partitioning:** Strictly chronological splitting:
  - Training: First 240,234 ticks (09:30:00 – 13:10:00 EST).
  - Validation: Next 80,078 ticks (13:10:00 – 14:35:00 EST).
  - Out-of-Sample Test: Final 80,079 ticks (14:35:00 – 16:00:00 EST).
- **Leakage Prevention:** Normalization parameters (z-score $\mu, \sigma$) computed strictly on the training partition and frozen for validation and test.

### Step 2: Machine Learning Model Retraining & Evaluation
Train three model families on the 22 microstructure features to predict Fill Probability ($H=5$ ticks) and Adverse Selection ($\theta = 0.5 \times \text{Spread}$):
- **Models:**
  1. Random Forest (100 estimators, max depth 12).
  2. XGBoost (learning rate 0.05, max depth 6, `scale_pos_weight` for class imbalance).
  3. LSTM (2-layer recurrent network, hidden dimension 64, dropout 0.20).
- **Required Metrics:**
  - Classification: Precision, Recall, F1-Score, ROC-AUC, Brier Score, and Expected Calibration Error (ECE).
  - Latency: Forward inference latency per snapshot ($\mu s$).

### Step 3: Comparative Strategy Backtesting
Execute parent buy and sell orders across 100 randomly sampled time windows in the out-of-sample test set across four parent order sizes (1,000, 5,000, 10,000, and 25,000 shares):
- **Strategies Evaluated:**
  1. `Naive`: Single market order at arrival time.
  2. `TWAP`: Uniform time slicing into $N$ child orders.
  3. `VWAP`: Historical volume-weighted slicing into $N$ child orders.
  4. `AlphaFill (Proposed AI)`: Point-in-time adaptive sizing, dynamic limit/market routing, and risk gating.

### Step 4: Core Evaluation Metrics
- **Execution Shortfall (bps):** Perold implementation shortfall relative to arrival mid-price.
- **Fill Rate (%):** Executed shares divided by target shares.
- **Slippage (bps):** Volume-weighted executed price deviation from arrival price.
- **Market Impact Cost (INR / USD):** Permanent price displacement cost.
- **Execution Horizon:** Time taken to complete parent order.
- **Statistical Significance:** Paired two-tailed Student's t-test and non-parametric Wilcoxon signed-rank test comparing AlphaFill vs. VWAP shortfall ($p < 0.01$).

### Step 5: Ablation Studies
1. **Ablation of Pre-Trade Risk Gate (Stage 8):** Measure shortfall and maximum single-trade slippage with and without the 15% participation cap and 35% depth cap.
2. **Ablation of Adverse Selection Model (Stage 5):** Measure passive limit order fill toxicity when routing with Fill Probability alone versus joint Fill + Adverse Selection prediction.
3. **Execution Latency Sensitivity:** Evaluate strategy degradation across simulated wire-to-matching engine latencies: $\tau \in \{1\text{ms}, 5\text{ms}, 10\text{ms}, 25\text{ms}, 50\text{ms}, 100\text{ms}\}$.
