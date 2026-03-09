# 🧬 DMD Clinical Intelligence Dashboard — Architecture & Build Prompt

## PROJECT OVERVIEW

Build a **clinical intelligence dashboard** for Duchenne Muscular Dystrophy (DMD) physicians. The platform connects to a **Snowflake** backend (`ENTERPRISE.DMD` schema) and provides real-time patient monitoring, lab trend visualization, motor function tracking, and alert-driven clinical decision support.

**Target Users:** Neuromuscular specialists, pediatric neurologists, cardiologists managing DMD patients.

---

## ARCHITECTURE LAYERS

```
┌─────────────────────────────────────────────────────────────────────┐
│ LAYER 1 — Presentation (Frontend)                                   │
│ React + Tailwind + Recharts/D3                                      │
│ Role-based auth (Doctor login) │ Responsive │ Dark/Light theme      │
├─────────────────────────────────────────────────────────────────────┤
│ LAYER 2 — API / Middleware                                          │
│ FastAPI (Python) or Node.js Express                                 │
│ JWT Auth │ REST endpoints │ Query builder │ Caching (Redis)         │
├─────────────────────────────────────────────────────────────────────┤
│ LAYER 3 — Data Platform                                             │
│ Snowflake — ENTERPRISE.DMD                                          │
│ 5 tables │ Views │ Materialized aggregations                        │
├─────────────────────────────────────────────────────────────────────┤
│ LAYER 4 — Security & Governance                                     │
│ SSO/RBAC │ HIPAA compliance │ Audit logging │ PHI encryption        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## DATA MODEL (Snowflake: ENTERPRISE.DMD)

```
DOCTOR_LIST (PK: id)
    ├── 1:M → PATIENT_LIST (PK: id, FK: doctor)
    │            ├── 1:M → LAB_ORDERS_LIST (PK: id, FK: patient, doctor)
    │            │            └── 1:M → LAB_RESULTS (PK: id, FK: lab_order)
    │            └── 1:M → MOTOR_FUNCTION_TESTS (PK: patient+date+attribute)
    └── 1:M → LAB_ORDERS_LIST (FK: doctor)
```

**Record Counts:** 2 doctors, 100 patients, 1,658 orders, 63,379 results, 10,395 motor records

---

## SCREEN FLOW & NAVIGATION

```
LOGIN
  └── DOCTOR HOME (Patient Overview)
        ├── [Click Patient] → PATIENT DETAIL
        │     ├── 6 Clinical Tiles (Muscle, Cardiac, Bone, Steroid, Organ Safety, General)
        │     │     └── [Click Tile] → TILE DETAIL (expanded charts + data table)
        │     │
        │     ├── LEFT MENU: Disease Progression | Therapy Response | Safety
        │     │     └── Each has TABS: Overview | Functional | Biomarkers | Organ Systems | Video Analytics | Timeline
        │     │
        │     ├── TIME FILTER BAR: 1W | 1M | 3M (default) | 6M | 1Y
        │     └── BIOMARKER SELECTOR: Doctor picks which labs to display
        │
        └── GLOBAL NAV: Dashboard | Patients | Alerts | Settings
```

---

## SCREEN 1: LOGIN

```
┌──────────────────────────────────────────┐
│            🧬 DMD Clinical Hub           │
│         ENTERPRISE Intelligence          │
│                                          │
│   ┌────────────────────────────────┐     │
│   │ Username / Email               │     │
│   └────────────────────────────────┘     │
│   ┌────────────────────────────────┐     │
│   │ Password                       │     │
│   └────────────────────────────────┘     │
│                                          │
│   [ Remember me ]   [ Forgot password ]  │
│                                          │
│         [  Sign In  ]                    │
│                                          │
│   Powered by Snowflake · HIPAA Compliant │
└──────────────────────────────────────────┘
```

**Auth:** JWT token → API validates against DOCTOR_LIST. Token includes doctor.id, name, role.

---

## SCREEN 2: DOCTOR HOME — Patient Overview

After login, doctor sees their 50 patients in a searchable/filterable grid.

```
┌─────────────────────────────────────────────────────────────────────┐
│ 🧬 DMD Clinical Hub    [Dashboard] [Patients] [Alerts] [Settings]  │
│ Dr. Sarah Chen, MD — Pediatric Neurologist          [🔔 3] [Logout]│
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  MY PATIENTS (50)       [Search: ________]  [Filter: Cohort ▾]     │
│                         [Sort: Name ▾]      [Filter: Status ▾]     │
│                                                                     │
│  ┌─── Summary Cards ───────────────────────────────────────────┐   │
│  │ 👥 50 Total │ 💉 25 Gene Therapy │ 📋 25 Non-GT │ 🚨 8 Alerts│ │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Chart   │ Name          │ Age │Cohort │NSAA│ CK     │Alerts│   │
│  │─────────│───────────────│─────│───────│────│────────│──────│   │
│  │DMD-1001 │ Parker Anderson│ 12 │  GT   │ 28 │ 2,340 ↓│      │   │
│  │DMD-1002 │ Noah Williams  │  8 │  GT   │ 32 │ 1,890 ↓│      │   │
│  │DMD-1003 │ Liam Garcia    │ 14 │Non-GT │ 10 │18,450 ↑│ 🔴   │   │
│  │DMD-1004 │ Oliver Brown   │  6 │Non-GT │ 26 │12,100 ↑│ 🟡   │   │
│  │ ...     │               │     │       │    │        │      │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  🔴 = Critical alert   🟡 = Warning   ↑ = Rising   ↓ = Improving  │
└─────────────────────────────────────────────────────────────────────┘
```

**Backend Query:**
```sql
SELECT p.*, 
       (SELECT VALUE FROM LAB_RESULTS r JOIN LAB_ORDERS_LIST o ON ... 
        WHERE OBSERVATION_DESCRIPTION='CK SerPl-cCnc' 
        ORDER BY o.TIMESTAMP DESC LIMIT 1) AS LATEST_CK,
       (SELECT VALUE FROM MOTOR_FUNCTION_TESTS 
        WHERE PATIENT=p.ID AND ATTRIBUTE='NSAA' 
        ORDER BY OBSERVATION_DATE DESC LIMIT 1) AS LATEST_NSAA
FROM PATIENT_LIST p
WHERE p.DOCTOR = :doctor_id
```

---

## SCREEN 3: PATIENT DETAIL — Main View

```
┌─────────────────────────────────────────────────────────────────────────┐
│ ← Back to Patients    DMD-1003: Liam Garcia    Age: 14 │ Non-GT       │
│ DOB: 2012-01-15 │ Steroid: Deflazacort │ Ambulatory: Transitioning     │
├────────────┬────────────────────────────────────────────────────────────┤
│            │                                                            │
│  MENU      │  TIME FILTER:  [1W] [1M] [3M•] [6M] [1Y]                 │
│            │                                                            │
│ ┌────────┐ │  ┌── 6 CLINICAL TILES ─────────────────────────────────┐  │
│ │Overview │ │  │                                                     │  │
│ │        │ │  │  🔴 MUSCLE          ❤️ CARDIAC        🦴 BONE       │  │
│ │Disease │ │  │  CK: 18,450 ↑      Trop: 142 ↑      VitD: 14 ↓   │  │
│ │Progres-│ │  │  ⚠️ Accelerating    ⚠️ Worsening     ⚠️ Fracture   │  │
│ │sion    │ │  │  AST:412 ALT:340   BNP: 210          risk HIGH     │  │
│ │        │ │  │  ▁▂▃▄▅▆▇ (trend)   ▁▂▃▄▅▆ (trend)   Ca:8.2 P:4.1 │  │
│ │────────│ │  │                                                     │  │
│ │Therapy │ │  │  💊 STEROID FX      🧪 ORGAN SAFETY   📊 GENERAL   │  │
│ │Response│ │  │  HbA1c: 5.9 ↑      GGT: 28 ✓        CBC: Normal   │  │
│ │        │ │  │  ⚠️ Pre-diabetic    ✅ Liver safe     ✅ Stable     │  │
│ │────────│ │  │  Insulin:22 Glu:108 Cr:0.18 Cys:0.72  Hgb:14.2    │  │
│ │Safety  │ │  │  Chol:215 TG:168   BUN:12 Alb:4.1    Plt:280      │  │
│ │Monitor │ │  │                                                     │  │
│ │        │ │  └─────────────────────────────────────────────────────┘  │
│ │────────│ │                                                            │
│ │⚙️ Bio- │ │  ┌── MOTOR FUNCTION ───────────────────────────────────┐  │
│ │marker  │ │  │  NSAA: 10/34 ↓   6MWT: 185m ↓   Gowers: 12.4s ↑  │  │
│ │Selector│ │  │  ⚠️ HIGH RISK: 6MWT < 300m — ambulation at risk    │  │
│ │        │ │  └─────────────────────────────────────────────────────┘  │
│ └────────┘ │                                                            │
└────────────┴────────────────────────────────────────────────────────────┘
```

---

## 6 CLINICAL TILES — Detailed Specification

### Tile Behavior
- **Collapsed (default):** Shows tile icon, title, 2-3 key values, sparkline trend, 1-line alert
- **Expanded (on click):** Full chart view with all labs, data table, trend lines
- **Color coding:**
  - 🟢 Green glow/border = Improving or stable within range
  - 🟡 Yellow/amber = Borderline or slow deterioration
  - 🔴 Red glow/border = Worsening, critical, or out of range

### Tile Definitions

| Tile | Icon | Key Labs | Alert Logic |
|------|------|----------|-------------|
| **Muscle** | 🔴 | CK, AST, ALT, GGT, Lactic Acid | CK >15000 or rising >20% = RED; CK declining = GREEN |
| **Cardiac** | ❤️ | Troponin, BNP, Lipid Panel (Chol, LDL, HDL, TG) | Troponin >100 or BNP >200 = RED; declining = GREEN |
| **Bone** | 🦴 | Vit D, Ca, iCa, Ca Urine, Phos, PTH, ALP, CTX | VitD <20 = RED; CTX >0.5 = RED; all normal = GREEN |
| **Steroid Side Effects** | 💊 | HbA1c, Insulin, Glucose, Lipids, Testosterone, FSH | HbA1c >5.7 = YELLOW; >6.5 = RED; Testosterone low = YELLOW |
| **Organ Safety** | 🧪 | GGT, Bilirubin, Albumin, Cystatin C, Creatinine, BUN, Urine labs | GGT >60 = RED (true liver); Cystatin >0.95 = RED |
| **General Health** | 📊 | CBC (WBC, RBC, Hgb, Hct, Plt), PT/INR/PTT, TSH/T4, B12, Mg | Any critical flag = RED; all normal = GREEN |

### Alert Text Logic (1-liner per tile)
```
IF latest_CK > previous_CK * 1.20 → "⚠️ CK rising — muscle degeneration accelerating"
IF latest_CK < previous_CK * 0.85 → "✅ CK declining — muscle stabilizing"
IF latest_Troponin > 100           → "🚨 Troponin elevated — cardiac evaluation needed"
IF latest_VitD < 20                → "⚠️ Vitamin D critically low — fracture risk HIGH"
IF latest_HbA1c > 5.7              → "⚠️ Pre-diabetic range — steroid metabolic effect"
IF latest_GGT > 60                 → "🚨 GGT elevated — true liver injury suspected"
IF all labs normal in tile          → "✅ Stable — no concerns"
```

---

## LEFT MENU — 3 Clinical Categories

### Menu Option 1: Disease Progression
**Purpose:** Track natural course of DMD

**Biomarkers shown:** CK ✔, Troponin ✔, AST ✔, ALT ✔

**Sub-tabs:**
| Tab | Content |
|-----|---------|
| **Overview** | Summary cards: latest values, % change, trend arrows, risk score |
| **Functional** | NSAA total + item-level breakdown, 6MWT distance + % predicted, Gowers time |
| **Biomarkers** | Multi-line chart: CK, Troponin, AST, ALT over time (selectable) |
| **Organ Systems** | Organ-mapped view: Muscle panel, Cardiac panel side-by-side |
| **Video Analytics** | Placeholder: Upload/view gait analysis videos, movement scoring |
| **Timeline** | Chronological event log: every lab visit, motor test, GT dose, hospitalization |

### Menu Option 2: Therapy Response
**Purpose:** Is treatment working?

**Biomarkers shown:** CK ✔, Troponin ✔, AST ✔, ALT ✔

**Sub-tabs:**
| Tab | Content |
|-----|---------|
| **Overview** | Pre vs Post therapy comparison cards (for GT patients: baseline vs latest) |
| **Functional** | NSAA trajectory pre/post GT with trendline; 6MWT with predicted overlay |
| **Biomarkers** | CK decline curve, AST/ALT hepatotoxicity spike and recovery timeline |
| **Organ Systems** | Liver stress (GGT spike), Cardiac improvement (Troponin, BNP decline) |
| **Video Analytics** | Before/after movement comparison |
| **Timeline** | GT administration date marked, weekly→monthly→quarterly visit cadence visible |

### Menu Option 3: Safety Monitoring
**Purpose:** Are treatments causing harm?

**Biomarkers shown:** AST ✔, ALT ✔, GGT ✔, Bilirubin ✔, CBC ✔, Platelets ✔, PT/INR/PTT ✔

**Sub-tabs:**
| Tab | Content |
|-----|---------|
| **Overview** | Safety scorecard: Liver OK? Kidney OK? Bone marrow OK? Coagulation OK? |
| **Functional** | N/A for safety — show "No functional tests in this category" |
| **Biomarkers** | Full safety panel chart: GGT, Bili, CBC, Coag plotted with normal ranges |
| **Organ Systems** | Organ heatmap: Liver (GGT, AST, ALT, Bili), Kidney (Cystatin, Cr, BUN), Blood (CBC, Coag) |
| **Video Analytics** | Placeholder |
| **Timeline** | Drug start/stop events, dose changes, adverse event flags |

---

## BIOMARKER SELECTOR

Floating panel / drawer that lets the doctor customize which labs appear on charts and tiles.

```
┌── Biomarker Selector ──────────────────┐
│ Select labs to display:                │
│                                        │
│ MUSCLE                                 │
│  [✓] CK          [✓] AST              │
│  [✓] ALT         [ ] GGT              │
│  [ ] Lactic Acid                       │
│                                        │
│ CARDIAC                                │
│  [✓] Troponin    [✓] BNP              │
│  [ ] Total Chol  [ ] LDL              │
│  [ ] HDL         [ ] Triglycerides     │
│                                        │
│ BONE                                   │
│  [✓] Vitamin D   [ ] Calcium           │
│  [ ] PTH         [ ] CTX              │
│  ...                                   │
│                                        │
│ GT-SPECIFIC (if GT patient)            │
│  [✓] AAV Vector DNA                   │
│  [✓] T-cell Response                  │
│  [ ] AAV Antibody Titer               │
│  [✓] Dystrophin Expression            │
│                                        │
│  [Select All] [Clear All]             │
│  [Apply]  [Reset to Default]          │
└────────────────────────────────────────┘
```

---

## TIME FILTER BAR

```
[ 1W ] [ 1M ] [ 3M • ] [ 6M ] [ 1Y ]    📅 Custom: [____] to [____]
```

- **Default:** 3 months
- Affects ALL charts, tiles, and data tables on the current patient view
- Backend query adds: `WHERE o.TIMESTAMP >= DATEADD('month', -3, CURRENT_DATE())`
- "1W" = last 7 days (useful for GT intensive phase with weekly labs)

---

## ALERT SYSTEM

### Alert Color Logic (applied to tiles, values, and table rows)

```python
def get_alert_color(current_value, previous_value, normal_high, normal_low):
    # Trend
    if previous_value:
        pct_change = (current_value - previous_value) / previous_value * 100
    else:
        pct_change = 0

    # Critical out of range
    if current_value > normal_high * 1.5 or current_value < normal_low * 0.7:
        return "RED", "🚨 Critical"

    # Out of range
    if current_value > normal_high or current_value < normal_low:
        if pct_change > 10:
            return "RED", "↑ Worsening"
        elif pct_change < -10:
            return "GREEN", "↓ Improving"
        else:
            return "YELLOW", "→ Abnormal, stable"

    # Within range
    if pct_change < -10:
        return "GREEN", "↓ Improving"
    elif pct_change > 10:
        return "YELLOW", "↑ Trending up"
    else:
        return "GREEN", "✅ Stable"
```

### Special DMD Alert Rules
- **CK in Non-GT:** Always high — don't alert unless rising >20% between visits
- **Creatinine:** LOW is expected in DMD — never flag low creatinine as abnormal
- **GGT normal + AST/ALT high:** Alert = "Muscle source — NOT liver" (GREEN for GGT)
- **GGT elevated + AST/ALT high:** Alert = "True liver injury — investigate" (RED)
- **6MWT < 300m:** Always show "⚠️ HIGH RISK — loss of ambulation within 1 year"
- **NSAA declining > 4pts/6mo:** Show "⚠️ Rapid progression"

---

## API ENDPOINTS (FastAPI / Express)

```
POST   /auth/login              → { token, doctor_id, name }
GET    /patients                → List doctor's patients with latest KPIs
GET    /patients/:id            → Full patient detail
GET    /patients/:id/labs       → Lab results (filterable by time, analyte)
GET    /patients/:id/motor      → Motor function tests
GET    /patients/:id/tiles      → Pre-computed tile data (6 tiles)
GET    /patients/:id/trends     → Time-series data for charting
GET    /patients/:id/alerts     → Active alerts
GET    /biomarkers/catalog      → Full list of available biomarkers
POST   /preferences/biomarkers  → Save doctor's biomarker selection
```

### Key Snowflake Queries

**Tile Data (latest per analyte):**
```sql
WITH ranked AS (
    SELECT r.*, o.TIMESTAMP,
           ROW_NUMBER() OVER (
               PARTITION BY r.OBSERVATION_CODE 
               ORDER BY o.TIMESTAMP DESC
           ) AS rn
    FROM LAB_RESULTS r
    JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
    WHERE o.PATIENT = :patient_id
      AND o.TIMESTAMP >= DATEADD('month', -3, CURRENT_DATE())
)
SELECT * FROM ranked WHERE rn = 1;
```

**Trend Data (time-series):**
```sql
SELECT o.TIMESTAMP::DATE AS test_date,
       r.OBSERVATION_DESCRIPTION AS test_name,
       TRY_CAST(r.VALUE AS FLOAT) AS numeric_value,
       r.UNIT, r.NORMAL_RANGE, r.ABNORMAL_STATUS
FROM LAB_RESULTS r
JOIN LAB_ORDERS_LIST o ON r.LAB_ORDER = o.ID
WHERE o.PATIENT = :patient_id
  AND r.OBSERVATION_CODE IN (:selected_loinc_codes)
  AND o.TIMESTAMP >= DATEADD('month', -:months, CURRENT_DATE())
ORDER BY o.TIMESTAMP;
```

---

## TECH STACK RECOMMENDATION

| Layer | Technology | Reason |
|-------|-----------|--------|
| **Frontend** | React 18 + TypeScript | Component architecture, hooks for state |
| **Styling** | Tailwind CSS + shadcn/ui | Rapid dark-theme medical UI |
| **Charts** | Recharts or D3.js | Time-series, sparklines, multi-axis |
| **State** | React Context + React Query | Server state caching, auto-refresh |
| **API** | FastAPI (Python) | Snowflake connector native, async |
| **Auth** | JWT + bcrypt | Stateless, HIPAA-friendly |
| **DB** | Snowflake (ENTERPRISE.DMD) | Already provisioned |
| **Cache** | Redis | Tile pre-computation, session |
| **Deploy** | Vercel (FE) + AWS Lambda (API) | Serverless, scalable |

---

## FILE STRUCTURE

```
dmd-dashboard/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.tsx
│   │   │   ├── PatientOverview.tsx
│   │   │   ├── PatientDetail.tsx
│   │   │   ├── ClinicalTile.tsx
│   │   │   ├── TileDetail.tsx
│   │   │   ├── BiomarkerSelector.tsx
│   │   │   ├── TimeFilter.tsx
│   │   │   ├── TrendChart.tsx
│   │   │   ├── SparkLine.tsx
│   │   │   ├── AlertBadge.tsx
│   │   │   ├── MotorFunctionPanel.tsx
│   │   │   ├── MenuSidebar.tsx
│   │   │   └── TabNavigation.tsx
│   │   ├── hooks/
│   │   │   ├── usePatients.ts
│   │   │   ├── useLabResults.ts
│   │   │   ├── useMotorFunction.ts
│   │   │   └── useBiomarkerPrefs.ts
│   │   ├── api/
│   │   │   └── snowflakeClient.ts
│   │   ├── utils/
│   │   │   ├── alertLogic.ts
│   │   │   └── tileConfig.ts
│   │   └── App.tsx
│   └── package.json
├── backend/
│   ├── main.py                 (FastAPI app)
│   ├── auth.py                 (JWT login)
│   ├── db.py                   (Snowflake connector)
│   ├── routes/
│   │   ├── patients.py
│   │   ├── labs.py
│   │   ├── motor.py
│   │   └── preferences.py
│   └── requirements.txt
└── snowflake/
    └── snowflake_dmd_setup.py  (Already generated)
```
