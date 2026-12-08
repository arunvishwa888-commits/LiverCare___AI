# Technical Methodology and Algorithms: MARKET SENTINEL AI

**Document:** `methodology_and_algorithms.md`  
**System:** MARKET SENTINEL AI (AlphaFill)  
**Primary Source Modules:** `src/features/microstructure.py`, `models/predictor.py`, `execution/adaptive_engine.py`, `src/simulation/fill_simulator.py`, `simulation/shortfall.py`, `src/analytics/explainability.py`  

---

## 1. Causal Microstructure Feature Engineering ($s \le t$)

MARKET SENTINEL AI extracts a comprehensive 22-dimensional feature vector at each order book snapshot timestamp $t$, strictly utilizing past and contemporaneous information to guarantee zero lookahead bias (`Rule #5`).

### Feature Definitions & Mathematical Formulations

Let $P_i^b(t)$ and $Q_i^b(t)$ denote the bid price and bid quantity at level $i \in \{1, \dots, 10\}$.  
Let $P_i^a(t)$ and $Q_i^a(t)$ denote the ask price and ask quantity at level $i \in \{1, \dots, 10\}$.

```
                       ASK LADDER (Liquidity Available to Buys)
Level 3: Ask Price P3a = ₹3850.15 | Ask Quantity Q3a = 2,500
Level 2: Ask Price P2a = ₹3850.10 | Ask Quantity Q2a = 1,200
Level 1: Best Ask  P1a = ₹3850.05 | Best Ask Qty  Q1a =   800  <--- Touch (Touch Depth Cap = 35%)
--------------------------------------------------------------- Spread S = ₹0.10 (0.26 bps)
Level 1: Best Bid  P1b = ₹3849.95 | Best Bid Qty  Q1b = 1,500  <--- Touch (Mid-Price M = ₹3850.00)
Level 2: Bid Price P2b = ₹3849.90 | Bid Quantity Q2b = 3,000
Level 3: Bid Price P3b = ₹3849.85 | Bid Quantity Q3b = 1,800
                       BID LADDER (Liquidity Available to Sells)
```

#### 1. Price & Spread Metrics
- **Mid-Price:**
  $$M(t) = \frac{P_1^a(t) + P_1^b(t)}{2}$$
- **Micro-Price (Volume-Weighted Mid-Price):**
  $$P_{\text{micro}}(t) = \frac{Q_1^b(t) P_1^a(t) + Q_1^a(t) P_1^b(t)}{Q_1^b(t) + Q_1^a(t)}$$
- **Absolute Spread:**
  $$S(t) = P_1^a(t) - P_1^b(t)$$
- **Relative Spread (Basis Points):**
  $$S_{\text{bps}}(t) = \frac{S(t)}{M(t)} \times 10{,}000$$

#### 2. Order Book Imbalance Metrics
Order book imbalance measures buying vs. selling pressure across depth tiers:
- **Level 1 Imbalance:**
  $$\text{Imbalance}_{L1}(t) = \frac{Q_1^b(t) - Q_1^a(t)}{Q_1^b(t) + Q_1^a(t)} \in [-1, 1]$$
- **Top-5 Level Cumulative Imbalance:**
  $$\text{Imbalance}_{\text{Top5}}(t) = \frac{\sum_{i=1}^5 Q_i^b(t) - \sum_{i=1}^5 Q_i^a(t)}{\sum_{i=1}^5 Q_i^b(t) + \sum_{i=1}^5 Q_i^a(t)}$$
- **Top-10 Level Cumulative Imbalance:**
  $$\text{Imbalance}_{\text{Top10}}(t) = \frac{\sum_{i=1}^{10} Q_i^b(t) - \sum_{i=1}^{10} Q_i^a(t)}{\sum_{i=1}^{10} Q_i^b(t) + \sum_{i=1}^{10} Q_i^a(t)}$$

#### 3. Depth & Liquidity Metrics
- **Total Depth at Level $k$ ($k \in \{1, 5, 10\}$):**
  $$D_k(t) = \sum_{i=1}^k \left( Q_i^b(t) + Q_i^a(t) \right)$$
- **Depth Concentration:**
  $$\text{Concentration}(t) = \frac{Q_1^b(t) + Q_1^a(t)}{D_{10}(t)}$$
- **Available Liquidity:**
  $$\text{Liq}_{\text{avail}}(t) = \begin{cases} \sum_{i=1}^5 Q_i^a(t) & \text{if side} = \text{BUY} \\ \sum_{i=1}^5 Q_i^b(t) & \text{if side} = \text{SELL} \end{cases}$$

#### 4. Volatility Estimators
- **Rolling Micro-Volatility:** Standard deviation of log mid-price returns over lookback $W=30$ ticks:
  $$\sigma_{\text{micro}}(t) = \sqrt{\frac{1}{W-1} \sum_{k=0}^{W-1} \left( r_{t-k} - \bar{r} \right)^2}, \quad r_t = \ln \left( \frac{M(t)}{M(t-1)} \right)$$
- **Parkinson & Garman-Klass Volatility:** Rolling intraday range-based estimators calibrated in `features/volatility.py`.

#### 5. Trade Flow & Momentum Metrics
- **Net Trade Flow:** Signed volume of aggressor trades over lookback $K=20$:
  $$\text{Flow}_{\text{net}}(t) = \sum_{j \in \text{Trades}(t-K, t)} \text{Sign}(j) \cdot Q_j, \quad \text{Sign}(j) \in \{+1 (\text{Buyer Aggressor}), -1 (\text{Seller Aggressor})\}$$
- **Trade Intensity:** Count of trades executed per second.
- **Aggressive Buy Ratio:** Proportion of executed volume triggered by buyer-initiated market orders.
- **Microstructure Price Momentum ($k \in \{1, 5\}$ ticks):**
  $$\text{Mom}_k(t) = M(t) - M(t-k)$$

#### 6. Execution Queue Metrics
- **Estimated FIFO Queue Position:** Cumulative volume ahead of resting child order at the touch.
- **Price Distance from Mid:** Absolute offset of limit order price from current $M(t)$ in ticks.

---

## 2. Machine Learning Predictive Modeling (Predict Layer)

The platform implements three supervised learning targets using ensemble decision trees and recurrent neural networks (`models/predictor.py`):

```
                   ┌────────────────────────────────────────────────────────┐
                   │        22 Causal Microstructure Features (s <= t)      │
                   └───────────────────────────┬────────────────────────────┘
                                               │
                    ┌──────────────────────────┼───────────────────────────┐
                    ▼                          ▼                           ▼
        ┌───────────────────────┐  ┌───────────────────────┐   ┌───────────────────────┐
        │ Target 1: Fill Prob   │  │ Target 2: Adverse Risk│   │ Target 3: Alpha Signal│
        │ P(Fill in H ticks)    │  │ P(Delta M_post >= theta)  │ UP / DOWN / NEUTRAL   │
        └───────────┬───────────┘  └───────────┬───────────┘   └───────────┬───────────┘
                    │                          │                           │
                    └──────────────────────────┼───────────────────────────┘
                                               │
                                               ▼
                              ┌──────────────────────────────────┐
                              │     Joint Regime Classifier      │
                              │ (HIGH/LOW LIQ x HIGH/LOW VOL)    │
                              └────────────────┬─────────────────┘
                                               │
                                               ▼
                              ┌──────────────────────────────────┐
                              │    Adaptive Execution Engine     │
                              │ (Dynamic Sizing, Pricing, Timing)│
                              └──────────────────────────────────┘
```

### A. Target 1: Fill Probability Model ($P_{\text{fill}}$)
- **Objective:** Predict the probability that a passive resting limit order placed at the touch (Level 1) will be filled within a fixed forward horizon of $H=5$ ticks.
- **Mathematical Target:**
  $$Y_{\text{fill}}(t) = \mathbb{I} \left( \sum_{k=1}^H V_{\text{exec}}(t+k) \ge Q_{\text{queue\_ahead}} \right) \in \{0, 1\}$$
- **Loss Function:** Binary Cross-Entropy with probability calibration via isotonic regression.

### B. Target 2: Adverse Selection Risk Model ($P_{\text{adverse}}$)
- **Objective:** Quantify the probability that the mid-price will move adversely against the execution immediately following order fill.
- **Mathematical Target:**
  $$\text{For BUY parent:} \quad Y_{\text{adverse}}(t) = \mathbb{I} \left( M(t+H) - M(t) < -\theta \right)$$
  $$\text{For SELL parent:} \quad Y_{\text{adverse}}(t) = \mathbb{I} \left( M(t+H) - M(t) > +\theta \right)$$
  where $\theta = 0.5 \times \text{Tick Size}$.
- **Implication:** High adverse selection indicates an incoming market sweep; resting passively will result in being "picked off".

### C. Target 3: Short-Term Directional Alpha Signal ($S_{\text{alpha}}$)
- **Objective:** Classify micro-trend direction into three categories: $\{-1 (\text{DOWN}), 0 (\text{NEUTRAL}), +1 (\text{UP})\}$.
- **Mandate:** Designated strictly as an execution urgency multiplier (`SPEC.md Section 12`), NOT as an unconstrained directional alpha trading signal.

### D. Joint Regime Detection
The engine evaluates joint market state combinations from marginal liquidity and volatility states:
$$\text{Regime}(t) = \text{Liquidity State}(t) \times \text{Volatility State}(t) \in \begin{cases} \text{HIGH\_LIQUIDITY\_LOW\_VOL} \\ \text{HIGH\_LIQUIDITY\_HIGH\_VOL} \\ \text{LOW\_LIQUIDITY\_LOW\_VOL} \\ \text{LOW\_LIQUIDITY\_HIGH\_VOL} \end{cases}$$

---

## 3. Adaptive Policy & Dynamic Order Routing (Decide Layer)

The adaptive execution policy (`execution/adaptive_engine.py`) maps point-in-time predictions and regime states into actionable child order instructions:

```
Algorithm 1: Adaptive Child Order Sizing & Routing
---------------------------------------------------------------------------------------------------------
Input: Parent Side S in {BUY, SELL}, Remaining Quantity Q_rem, Order Book Snapshot LOB_t,
       Features X_t, Predictions (P_fill, P_adverse, S_alpha, Regime_t), Risk Limits
Output: Child Order Action A in {SEND, WAIT, CANCEL_REPLACE}, Quantity Q_child, Limit Price P_child, 
        Order Type T_child in {PASSIVE_LIMIT, ADAPTIVE_LIMIT, MARKET}

1. Evaluate Pre-Conditions:
   If S_bps(t) > Spread_Blowout_bps (25 bps) or Vol(t) > Vol_Threshold (0.0008):
       Return (Action = WAIT, Q_child = 0, P_child = None, T_child = None, Reason = "High Vol/Spread")
   If P_adverse >= 0.70:
       Return (Action = WAIT, Q_child = 0, P_child = None, T_child = None, Reason = "Severe Adverse Risk")

2. Determine Sizing Multipliers:
   M_regime <- 1.50 if Regime == HIGH_LIQUIDITY_LOW_VOL
               0.50 if Regime == LOW_LIQUIDITY_HIGH_VOL
               1.00 otherwise
   W_urgency <- 0.70 (Low), 1.00 (Medium), 1.50 (High)

3. Compute Target Child Slice:
   Q_raw = Q_rem * Base_Slice_Pct * M_regime * W_urgency
   Q_depth_cap = 0.35 * Touch_Depth(LOB_t, S)       # Enforce 35% depth cap
   Q_part_cap  = 0.15 * Market_Volume_Window         # Enforce 15% participation cap
   Q_child = Max(1, Floor(Min(Q_raw, Q_depth_cap, Q_part_cap, Q_rem)))

4. Determine Routing Posture and Order Type:
   If P_adverse >= 0.65 or Urgency == High:
       Posture <- AGGRESSIVE
       T_child <- MARKET (Cross the spread to eliminate delay risk)
       P_child <- Best_Ask if S == BUY else Best_Bid
   Else If P_fill >= 0.55:
       Posture <- PASSIVE
       T_child <- PASSIVE_LIMIT (Post at touch to earn the spread)
       P_child <- Best_Bid if S == BUY else Best_Ask
   Else:
       Posture <- ADAPTIVE
       T_child <- ADAPTIVE_LIMIT (Post at micro-price or 1 tick inside book)
       P_child <- Align_To_Tick(P_micro(t))

5. Enforce Parent Side Invariance:
   If S == BUY: Assert P_child and Action cannot trigger short sale
   If S == SELL: Assert P_child and Action cannot trigger long purchase

6. Return (Action = SEND, Q_child, P_child, T_child, Reason)
---------------------------------------------------------------------------------------------------------
```

---

## 4. Execution Simulation & Market Impact Mechanics (Execute Layer)

The simulation engine (`simulation/`) models realistic execution friction rather than theoretical fills:

### A. FIFO Queue Priority Simulation
When a resting limit order is posted at price $P^*$:
1. The simulator calculates the queue depth ahead:
   $$Q_{\text{ahead}} = \text{Depth at } P^* \text{ at snapshot } t$$
2. In subsequent snapshots $t+1, t+2, \dots$, incoming aggressor volume at $P^*$ depletes $Q_{\text{ahead}}$:
   $$Q_{\text{ahead}}(t+k) = \max \left( 0, Q_{\text{ahead}}(t+k-1) - V_{\text{trade}}(t+k) \right)$$
3. The child order begins filling only after $Q_{\text{ahead}} = 0$.

### B. Multi-Level Book Walking (Instantaneous Slippage)
Aggressive market orders sweep across book levels if $Q_{\text{child}} > Q_1$:
$$\text{VWAP}_{\text{exec}} = \frac{\sum_{i=1}^m q_i P_i}{\sum_{i=1}^m q_i}, \quad \sum_{i=1}^m q_i = Q_{\text{child}}$$
$$\text{Slippage (bps)} = \frac{|\text{VWAP}_{\text{exec}} - P_{\text{arrival}}|}{P_{\text{arrival}}} \times 10{,}000$$

### C. Non-Linear Power-Law Market Impact & Decay
Instantaneous price displacement follows the empirically verified square-root law:
$$I_{\text{perm}} = Y \cdot \sigma \cdot \sqrt{\frac{Q_{\text{child}}}{V_{\text{daily}}}}$$
where $Y = 0.50$ is the impact scaling coefficient.  
Post-trade temporary impact relaxes following a power-law kernel (`simulation/market_impact.py`):
$$I(t + \Delta t) = I_{\text{perm}} \cdot (1 + \Delta t)^{-\beta}, \quad \beta = 0.168$$

---

## 5. Transaction Cost Analysis: Perold (1988) Implementation Shortfall

The platform decomposes execution performance using Perold's implementation shortfall framework (`simulation/shortfall.py`):

$$\text{Total Shortfall} = \text{Delay Cost} + \text{Execution Slippage} + \text{Opportunity Cost} + \text{Explicit Statutory Fees}$$

```
                               PEROLD (1988) SHORTFALL DECOMPOSITION
┌────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                    TOTAL IMPLEMENTATION SHORTFALL                              │
└───────────────────────────────────────────────┬────────────────────────────────────────────────┘
        ┌───────────────────────────┬───────────┴───────────┬───────────────────────────┐
        ▼                           ▼                       ▼                           ▼
┌───────────────┐           ┌───────────────┐       ┌───────────────┐           ┌───────────────┐
│  Delay Cost   │           │   Slippage    │       │  Opportunity  │           │ Explicit Fees │
│ (Arrival Drift│           │ (Book Walking │       │(Unfilled Qty  │           │ (STT, Stamp,  │
│  vs Decision) │           │ vs Arrival P) │       │ vs Terminal P)│           │  Turnover,GST)│
└───────────────┘           └───────────────┘       └───────────────┘           └───────────────┘
```

### Mathematical Component Equations
1. **Delay Cost:**
   $$\text{Delay}_{\text{BUY}} = (P_{\text{arrival}} - P_{\text{decision}}) \times Q_{\text{filled}}$$
2. **Execution Slippage:**
   $$\text{Slippage}_{\text{BUY}} = (\text{VWAP}_{\text{exec}} - P_{\text{arrival}}) \times Q_{\text{filled}}$$
3. **Opportunity Cost (for Unfilled Shares):**
   $$\text{Opp}_{\text{BUY}} = (P_{\text{terminal}} - P_{\text{arrival}}) \times (Q_{\text{target}} - Q_{\text{filled}})$$
4. **Explicit Indian Statutory Fees:**
   $$\text{Fees} = \text{STT} (0.01\%) + \text{Stamp Duty} (0.0015\%) + \text{Exchange Turnover} (0.01\%) + \text{Brokerage} (0.01\%)$$

---

## 6. Real-Time SHAP Explainability Engine

To eliminate black-box opacity in algorithmic order execution, the analytics engine (`src/analytics/explainability.py`) computes exact Shapley values on the policy optimizer utility score across 8 decision factors:
$$\sum_{i=1}^8 \phi_i = \text{Score}(x) - \text{Score}(\text{baseline})$$

Each factor's marginal contribution is evaluated across all subset permutations:
$$\phi_i = \sum_{S \subseteq F \setminus \{i\}} \frac{|S|!(|F| - |S| - 1)!}{|F|!} \left[ v(S \cup \{i\}) - v(S) \right]$$

The output is dynamically rendered into ranked horizontal contribution bars and waterfall plots, serialized to Base64 PNGs, and embedded directly into the institutional PDF audit tear sheets.
