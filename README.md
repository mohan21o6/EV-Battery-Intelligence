# EV Battery Intelligence — Charge & Range Analytics Platform

An end-to-end electric vehicle (EV) battery health, degradation, driving range, and charging behavior analytics platform built with **Python, Pandas, NumPy, Flask, SQLite, React, Vite, Tailwind CSS, Recharts, and Tableau**.

> **Published Tableau Public Story:** [EV Battery Charge and Range Analysis — Interactive Story](https://public.tableau.com/app/profile/mohan.sai.nagidi/viz/EVBatteryChargeandRangeAnalysis/Story1?publish=yes)

---

## 1. Project Overview & Objectives

Electric vehicle adoption depends on battery longevity, predictable real-world driving range, and reliable charging station operations. **EV Battery Intelligence** extends an academic Tableau analytics project into a full-stack web application backed by a read-only SQLite data warehouse (`32,735` verified records across `5` datasets).

### Core Objectives
- **Battery Fleet Health:** Measure State of Health (`SoH_Percent`) across vehicle models, battery chemistries (`LFP` vs `NMC`), driving styles, and operational status (`Healthy` vs `Replace Required`).
- **Degradation Analysis:** Quantify linear (Pearson $r$, OLS regression) and monotonic rank (Spearman $\rho$) relationships between SoH and vehicle age, temperature, charging cycles, internal resistance, fast-charging ratio, and discharge rate.
- **Range Benchmarking:** Compare ARAI certified range against simulated real-world driving range across `18` makes, `45` models, `61` variants, and `12` Indian cities/road types.
- **Charging Behaviour Analysis:** Analyze ACN-Data charging sessions (`7,591` sessions across `55` stations), plug-in duration vs active charging duration, missing-timestamp effects, and deduplicated driver charging requests.
- **Interactive Data Exploration:** Provide safe, parameterized table browsing, schema/NULL inspection, search, sorting, pagination, and formula-sanitized CSV exports.

---

## 2. Key Features

- **7 Interactive Analytical Views:** Overview Dashboard, Battery Health Analysis, Degradation Analysis, EV Range Analysis, Charging Analysis, Data Explorer, and About Project.
- **Porcelain Signal Corporate Design System:** Clean `#F4F5F3` canvas, `#FFFFFF` cards and sidebar, `#E4572E` primary accents, `#1F2A37` secondary structure, accessible `#111827` / `#5B6470` typography, and a 6-color data visualization palette.
- **Zero-Misrepresentation Charts:** Zero-baseline bar scales (`0–100%`), color-paired dual Y-axes for mixed-unit series (`%` vs `kWh`, `kWh` vs `sessions`), vehicle-level scatter tooltips, and correlation-vs-causation / confounding disclosures.
- **Read-Only Security:** SQLite opened strictly in `mode=ro` URI mode, allowlisted table and column identifiers, parameterized SQL queries, and CSV formula-injection neutralization (`sanitize_csv_cell`).

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 7, JavaScript (ES Modules), Tailwind CSS 3, React Router 6, Recharts 2, Lucide React, Axios |
| **Backend** | Python 3.12.10, Flask 3.1.0, Flask-CORS 5.0.0, Pandas 3.1.2, NumPy 2.5.5 |
| **Database** | SQLite 3 (`database/ev_analysis.db` — read-only API access) |
| **BI & Storytelling** | Tableau Public (`tableau_data/EV_BATTERY_Final_Story123.twb` — 12 worksheets, 3 dashboards, 1 Story) |

---

## 4. Application Screenshots

### Overview Dashboard
![Overview Dashboard](docs/screenshots/overview-dashboard.png)

### Battery Degradation Analysis (Pearson r, Spearman ρ & OLS Trendlines)
![Battery Degradation Analysis](docs/screenshots/degradation-analysis.png)

### Charging Analysis (Dual-Axis Monthly Activity & Duration Breakdown)
![Charging Analysis](docs/screenshots/charging-analysis.png)

---

## 5. System Architecture & Data Flow

```text
Raw Datasets (CSV / JSON)
   │
   ▼  preprocessing/clean_*.py (deduplication, type coercion, timestamp parsing)
Cleaned CSVs (datasets/cleaned_*.csv)
   │
   ├──▶ preprocessing/export_tableau_data.py ──▶ tableau_data/*.csv ──▶ Tableau Public Story
   │
   └──▶ preprocessing/load_database.py ──▶ database/ev_analysis.db (32,735 rows)
                                                 │
                                                 ▼  SQLite URI ?mode=ro
                                          backend/app.py (Flask REST API, 21 endpoints)
                                                 │
                                                 ▼  Vite /api proxy + Axios JSON/CSV
                                          frontend/src/ (React + Recharts UI)
```

---

## 6. Folder Structure

```text
EV_BATTERY-2/
├── backend/
│   ├── app.py                   # Flask app factory, CORS, /api/health
│   ├── config.py                # Path resolution & strict table allowlist
│   ├── database.py              # Read-only SQLite helpers & schema inspection
│   ├── requirements.txt         # Python dependencies
│   ├── routes/
│   │   ├── overview.py          # /api/overview/*
│   │   ├── battery.py           # /api/battery/*
│   │   ├── range.py             # /api/range/*
│   │   ├── charging.py          # /api/charging/*
│   │   └── explorer.py          # /api/explorer/*
│   └── utils/
│       └── analytics.py         # OLS trendlines, Pearson r, Spearman rho, CSV sanitization
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js           # /api -> http://127.0.0.1:5000 proxy & chunking
│   ├── public/favicon.svg
│   └── src/
│       ├── components/          # Sidebar, Navbar, KPICard, ChartCard, FilterPanel, DataTable, etc.
│       ├── hooks/useApi.js
│       ├── layouts/DashboardLayout.jsx
│       ├── pages/               # Overview, BatteryHealth, Degradation, RangeAnalysis, ChargingAnalysis, DataExplorer, About
│       └── services/api.js
├── database/
│   └── ev_analysis.db           # SQLite warehouse (ignored in git; regenerated via preprocessing/)
├── datasets/                    # 4 original CSV/JSON sources (cleaned_*.csv ignored in git)
├── preprocessing/               # Data inspection, cleaning, SQLite loader, and Tableau export scripts
├── tableau_data/                # EV_BATTERY_Final_Story123.twb & battery_data.csv (other CSVs/drafts ignored)
├── docs/screenshots/            # Application screenshots
├── .gitignore
└── README.md
```

---

## 7. Datasets & SQLite Database Schema (`32,735` Total Records)

| Table | Rows | Columns | Nulls | Description |
|---|---:|---:|---:|---|
| `battery_data` | **10,000** | 13 | 0 | Synthetic/fleet EV battery telemetry: `Vehicle_ID`, `Car_Model` (5 models), `Battery_Type` (`LFP`/`NMC`), `Battery_Capacity_kWh`, `Vehicle_Age_Months`, `Total_Charging_Cycles`, `Avg_Temperature_C`, `Fast_Charge_Ratio`, `Avg_Discharge_Rate_C`, `Driving_Style`, `Internal_Resistance_Ohm`, `SoH_Percent`, `Battery_Status`. |
| `range_data` | **7,291** | 25 | 0 | Indian EV driving-range scenarios across 18 makes, 45 models, 61 variants, `ARAI_certified_range_km`, `real_world_range_km`, `energy_consumption_kWh_per_km`, `city_road_type` (12 types), and integer-encoded condition fields (`ac_usage`, `terrain_type`, `traffic_condition`, `driving_style`). |
| `ev_specs` | **154** | 60 | Sparse optional fields | US EV catalog (`make`, `model`, `trim`, `modelYear` 2024–2027, `battery.usableKwh`, `range.epaMiles`, `charging.maxDcKw`, `msrp`). Kept strictly separate from Indian `range_data`. |
| `charging_sessions` | **7,591** | 14 | `doneChargingTime`: 1,584; `userID`/`userInputs`: 1,064 | Caltech ACN-Data charging sessions (`siteID=2`, `clusterID=39`, 55 `stationID`s, `America/Los_Angeles`, `2019-10-10` to `2021-09-14` UTC) with `kWhDelivered` and `connection_duration_min`. |
| `charging_user_inputs` | **7,699** | 9 | 0 | Extracted driver charging requests (`sessionID`, `WhPerMile`, `kWhRequested`, `milesRequested`, `minutesAvailable`, `paymentRequired`, `userID`) covering `6,527` distinct `sessionID`s (`0` orphan IDs). |

---

## 8. Data Cleaning & Preprocessing Methodology

1. **`preprocessing/clean_battery.py`:** Deduplicates rows, enforces numeric types on 8 quantitative columns, validates required fields, and writes `cleaned_battery_data.csv`.
2. **`preprocessing/clean_range.py`:** Deduplicates rows, coerces 17 numeric columns, and audits encoded categorical distributions (`ac_usage`, `terrain_type`, `traffic_condition`, `driving_style`) without guessing undocumented code labels.
3. **`preprocessing/clean_ev_specs.py`:** Flattens nested `ev_specifications.json`, deduplicates by `id`, coerces 11 numeric spec fields, and logs optional field NULL counts.
4. **`preprocessing/clean_charging.py`:** Parses `acndata_sessions.json`, deduplicates sessions by `sessionID`, parses UTC timestamps, computes `connection_duration_min = (disconnectTime - connectionTime) / 60`, and extracts nested `userInputs` into `cleaned_charging_user_inputs.csv`.
5. **`preprocessing/load_database.py` & `verify_database.py`:** Loads all 5 cleaned CSVs into `database/ev_analysis.db` and verifies exact row counts.

---

## 9. KPI Definitions & Data Analyst Handling

### Battery Health & Status (`battery_data`)
- **Average State of Health:** $\text{AVG}(\text{SoH\_Percent}) = \mathbf{95.81\%}$
- **Average Charging Cycles:** $\text{AVG}(\text{Total\_Charging\_Cycles}) = \mathbf{457.02}$
- **Healthy vs Replace Required:** `9,996` (`99.96%`, $\text{SoH} \ge 80\%$) vs `4` (`0.04%`, $\text{SoH} < 80\%$).

### EV Range (`range_data` — 2-decimal precision parity across Overview & Range Analysis)
- **Average ARAI Certified Range:** $\mathbf{482.53\text{ km}}$
- **Average Real-World Range:** $\mathbf{236.43\text{ km}}$
- **Average Certified − Real Gap:** $\mathbf{246.11\text{ km}}$
- **Average Range Retention:** $\text{AVG}\!\left(\frac{\text{real\_world\_range\_km}}{\text{ARAI\_certified\_range\_km}} \times 100\right) = \mathbf{49.05\%}$ (median `46.44%`).

### Charging Behaviour (`charging_sessions` & `charging_user_inputs`)
- **Total Delivered Energy:** $\sum \text{kWhDelivered} = \mathbf{76,152.27\text{ kWh}}$ (mean `10.03 kWh/session`).
- **Plug-In Duration (`connection_duration_min`):** Mean $\mathbf{268.4\text{ min}}$, Median $\mathbf{198.4\text{ min}}$ (`7,591` sessions).
- **Active Charging Duration (`doneChargingTime - connectionTime`):** Calculated only on valid non-null sessions where `doneChargingTime >= connectionTime` (`6,005` valid sessions; excludes `1,584` missing `doneChargingTime` rows and `2` negative timestamp inversions of `-0.98` and `-0.15` min). Mean $\mathbf{141.9\text{ min}}$, Median $\mathbf{101.3\text{ min}}$.
- **Deduplicated Session-Level User Inputs:** Removes `7` exact duplicate input rows (`7,699` → `7,692`) and aggregates per `sessionID` (`6,527` sessions) before averaging (`25.44 kWh` requested, `75.5 mi` requested, `356.2 Wh/mi`, `335.8 min` available).

---

## 10. Statistical Analysis & Key Findings

| Metric vs `SoH_Percent` (`n = 10,000`) | Pearson $r$ | Spearman $\rho$ | $R^2$ | Direction & Strength |
|---|---:|---:|---:|---|
| `Internal_Resistance_Ohm` | `-0.9720` | `-0.9662` | `0.9448` | Strong Negative |
| `Total_Charging_Cycles` | `-0.8732` | `-0.9149` | `0.7625` | Strong Negative (non-linear rank curve) |
| `Vehicle_Age_Months` | `-0.7262` | `-0.7931` | `0.5274` | Strong Negative |
| `Battery_Capacity_kWh` | `-0.2383` | `-0.2362` | `0.0568` | Weak Negative *(confounded)* |
| `Fast_Charge_Ratio` | `-0.1500` | `-0.1315` | `0.0225` | Weak Negative |
| `Avg_Temperature_C` | `-0.1122` | `-0.0817` | `0.0126` | Weak Negative |
| `Avg_Discharge_Rate_C` | `-0.0147` | `-0.0117` | `0.0002` | Very Weak |

### Important Analytical Findings & Dataset Limitations
1. **Correlation ≠ Causation:** Linear (Pearson $r$) and rank (Spearman $\rho$) metrics quantify association only and do not establish causal mechanisms.
2. **`Car_Model × Battery_Type` Collinearity (Confounding):** `BYD Atto 3` (`60 kWh`, `96.92%` SoH) and `Wuling Air EV` (`26 kWh`, `96.99%` SoH) are 100% `LFP`, whereas `Ford Mustang Mach-E` (`88 kWh`, `95.07%`), `Hyundai Ioniq 5` (`72.6 kWh`, `95.04%`), and `Tesla Model 3` (`75 kWh`, `95.03%`) are 100% `NMC`. The apparent negative correlation between pack capacity and SoH ($r = -0.2383$) reflects chemistry/model grouping rather than larger packs degrading faster.
3. **Extreme Status Class Imbalance:** `Replace Required` (`SoH < 80%`) comprises only **`n = 4`** vehicles out of `10,000` (`0.04%`).
4. **Simulated Range Retention Bounds:** `range_data` retention spans a hard **`10.0%` floor to `95.0%` ceiling** (`25th percentile = 24.43%`, `median = 46.44%`), reflecting stress-scenario simulations rather than typical real-world fleet averages.
5. **Separated Regional Datasets:** Indian `range_data` (`ARAI`, `km`, `₹ Lakh`) and US `ev_specs` (`EPA`, `miles`, `USD`) are never joined on guessed model strings.
6. **Encoded Range Categories & ACN Telemetry Skew:** Integer-coded fields (`ac_usage`, `terrain_type`, `traffic_condition`, `driving_style` in `range_data`) have no label dictionary in source files and are rendered as raw codes (`Code 0`, `Code 1`, `Code 2`). Charging durations are strongly right-skewed (`max` plug-in `4,988.3 min`), requiring medians alongside means.

---

## 11. Installation & Local Execution

### Prerequisites
- Python `3.12+`
- Node.js `20+` and `npm`

### 1. Create Python Virtual Environment & Install Backend Dependencies
```powershell
cd C:\Users\nagid\OneDrive\Desktop\EV_BATTERY-2
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

### 2. Regenerate Cleaned Datasets, SQLite Database & Tableau CSV Exports
Run the preprocessing pipeline in order using the virtual environment Python (which includes `pandas` and `numpy`):

```powershell
# Optional raw dataset audit
backend\.venv\Scripts\python.exe preprocessing\inspect_datasets.py

# Clean raw CSV/JSON sources into datasets/cleaned_*.csv
backend\.venv\Scripts\python.exe preprocessing\clean_battery.py
backend\.venv\Scripts\python.exe preprocessing\clean_range.py
backend\.venv\Scripts\python.exe preprocessing\clean_ev_specs.py
backend\.venv\Scripts\python.exe preprocessing\clean_charging.py

# Build database/ev_analysis.db and verify 32,735 rows across 5 tables
backend\.venv\Scripts\python.exe preprocessing\load_database.py
backend\.venv\Scripts\python.exe preprocessing\verify_database.py

# Export all 5 SQLite tables to tableau_data/*.csv for Tableau workbooks
backend\.venv\Scripts\python.exe preprocessing\export_tableau_data.py
```

### 3. Start the Flask Backend (`http://127.0.0.1:5000`)
```powershell
cd C:\Users\nagid\OneDrive\Desktop\EV_BATTERY-2
backend\.venv\Scripts\python.exe backend\app.py
```

### 4. Install & Start the React + Vite Frontend (`http://localhost:5173`)
```powershell
cd C:\Users\nagid\OneDrive\Desktop\EV_BATTERY-2\frontend
npm install
npm run dev
```

---

## 12. REST API Overview (21 Read-Only Endpoints)

| Group | Endpoints |
|---|---|
| **Health** | `GET /api/health` |
| **Overview** | `GET /api/overview/kpis`, `/api/overview/battery-status`, `/api/overview/health-distribution`, `/api/overview/model-comparison` |
| **Battery** | `GET /api/battery/filters`, `/api/battery/health-by-model`, `/api/battery/health-by-type`, `/api/battery/health-by-driving-style`, `/api/battery/degradation`, `/api/battery/correlation` |
| **Range** | `GET /api/range/summary`, `/api/range/model-comparison`, `/api/range/distribution` |
| **Charging** | `GET /api/charging/summary`, `/api/charging/station-analysis`, `/api/charging/patterns` |
| **Explorer** | `GET /api/explorer/tables`, `/api/explorer/schema`, `/api/explorer/data`, `/api/explorer/export` |

---

## 13. Testing Methodology

- **Backend & Statistical Ground-Truth Verification:** Verified all 21 Flask endpoints against independent SQLite/Pandas queries, deduplication of 7 exact duplicate user-input rows, exclusion of 2 negative active-duration anomalies, CSV formula-injection sanitization (while preserving legitimate negative numeric values like `-12.9` and `-8`), and exact Pearson $r$ + Spearman $\rho$ parity.
- **Frontend Production Build:** `npm run build` inside `frontend/` compiled cleanly (`0` errors, `0` warnings).
- **Automated Headless Chrome CDP QA:** Verified all 7 routes at `http://localhost:5173`, Porcelain Signal `#F4F5F3` canvas rendering, Recharts SVG rendering, interactive filters, Data Explorer pagination & export URLs, Desktop (`1280×800`), Tablet (`768×1024`), and Mobile (`375×812` + drawer toggle) with `0` console errors and `0` failed HTTP requests.

---

## 14. Future Improvements

1. **Dedicated US `ev_specs` Summary View:** Add a separate benchmark page/tab for the `154` US EV catalog models (`EPA` range, DC fast-charge `kW`, `MSRP`) without mixing with Indian `range_data`.
2. **Stratified Chemistry Degradation View:** Compare `SoH vs Cycles` and `SoH vs Internal Resistance` within `LFP` and `NMC` separately to remove model/chemistry confounding visually.
3. **Idle Plug-In Time Analysis:** Analyze `disconnectTime - doneChargingTime` on the `5,838` valid sessions where `connectionTime <= doneChargingTime <= disconnectTime` to evaluate charger-idle turnover.
4. **Production WSGI Deployment:** Serve Flask behind `gunicorn`/`waitress` and deploy the built Vite static bundle behind Nginx or a PaaS reverse proxy.
