# DMD Clinical Hub — Design Specification

**Stack:** React · TypeScript · Recharts · FastAPI · Snowflake (ENTERPRISE.DMD)
**Theme:** Dark clinical · `#0b1120` bg · Segoe UI

---

## Design System

### Colors

| Token | Hex | Role |
|---|---|---|
| `bg` | `#0b1120` | Page background |
| `nav` | `#0d1526` | Top bar, sidebar |
| `card` | `#111827` | Panel surfaces |
| `cardAlt` | `#0f1b2d` | Inset / secondary |
| `border` | `#1e2d45` | All dividers |
| `text` | `#e2e8f0` | Primary |
| `textMid` | `#94a3b8` | Secondary |
| `textDim` | `#4a5568` | Placeholder / metadata |
| `blue` | `#3b82f6` | Primary accent |
| `green` | `#10b981` | Normal / safe / GT positive |
| `orange` | `#f59e0b` | Warning |
| `red` | `#ef4444` | Critical |
| `purple` | `#8b5cf6` | Gene therapy events |
| `cyan` | `#06b6d4` | Trend highlights |

### Type Scale

| Use | Size | Weight |
|---|---|---|
| Section title | 15px | 700 |
| Card header | 14px | 700 |
| Body / label | 12–13px | 400 |
| Metadata | 11px | 400 |
| KPI value | 20–28px | 800 |

### Spacing

- **Card:** `18px 20px` padding · `10px` radius
- **Badge / pill:** `8px` / `5px` radius
- **Grid gaps:** `14px` inner · `18px` outer

---

## Navigation

### Top Bar (50px, sticky)

```
⚡ DMD Clinical Hub    [Patients]  [Cohort Analytics]  [Gen AI]    Parker Anderson ▾   🔔³  [PA]
```

- **Logo:** 28px square · blue→cyan gradient · lightning bolt
- **Patient switcher** (top-right dropdown): lists all patients with status dot — click to switch context globally
- **Bell:** critical alert count badge
- **Avatar:** doctor initials · click to logout

### Left Sidebar (48px, icon-only)

Icons for: Home · Patients · Analytics · Alerts · AI · Trends · Notes · Team
Active state: blue tinted background + 1px blue border ring

---

## Screen 1 — Command Center

*The first screen a doctor sees after selecting a patient.*

### Patient Header Strip

```
← Back   [DMD-1001]  Parker Anderson  · 11y · Male  · 💉 SRP-9001  Week 56   Active Alerts: 3 CRITICAL
```

Gene therapy patients show a purple `💉 [Product] · Wk N` badge.

### KPI Strip (4 tiles)

| Tile | Value | Meaning |
|---|---|---|
| Progression Index | 72 | Composite degeneration score (lower = worse) |
| Therapy Response | A− | Overall GTT efficacy grade |
| Safety Signals | 1 | Active critical safety flag count |
| Protocol Compliance | 78% | Required monitoring tasks completed |

### Organ Ring Grid (10 organs)

Ten circular rings arranged in a 5×2 grid. Each ring:

```
      ██████░░
    ██        ██
   ██  🫁 72  ██       ← composite score fills the ring
    ██        ██       ← color: green / orange / red
      ██████░░
        Liver
      [Safety ●]       ← active dimension alert tag
```

**Organs:** Liver · Muscle · Heart · Bone · Kidney · Blood · Endocrine · Brain / Neuro · Lung · Immune (GT)

Click any ring → opens the **Organ Deep Dive** panel.

### Quick Charts (below rings)

Two compact charts side by side:
- **ALT + Steroid Dose** — dual-axis line chart, last 6 months
- **NSAA Trajectory** — single line, last 12 months · green if GT patient

### Active Alert Banner

```
🔴  GTT Immune Monitoring — NEVER TESTED
    AAV DNA · T-cell · Anti-AAV Ab · Dystrophin Expression
    Patient is at Week 56 with no immune labs on record.    [Order Labs →]
```

---

## Screen 1b — Organ Deep Dive

*Opens inline when a ring is clicked. Replaces the ring grid with a full-width panel.*

### Dimension Tab Bar (7 tabs, consistent across all organs)

```
[Safety]  [Response]  [Meds]  [Risk]  [Progression]  [Protocol]  [AI Insight]
```

Each organ surfaces different content per tab, but the tab structure is always the same — so doctors build muscle memory.

---

### Organ Deep Dive — Updated Tab Specs

#### Safety Tab — Biomarker Trend Heatmap (all organs)

All organs now show a **2D heatmap** instead of a static stat table:

- **Rows:** every biomarker tracked for that organ
- **Columns:** last 6 monthly time points + current value
- **Cell color:** GREEN / YELLOW / RED based on normal range
- **Trend arrow:** ↑ ↓ → computed from oldest to newest value
- **ULN ratio label:** e.g. `2.1×` if above upper limit of normal

```
Biomarker    May  Jun  Jul  Aug  Sep  Feb  Trend   Current
CK           ██   ██   ██   ██   ██   ██    ↓       14,200 U/L
AST          ██   ██   ██   ██   ██   ██    ↓         340 U/L
ALT          ██   ██   ██   ██   ██   ██    →         240 U/L
GGT           ▒    ▒    ▒    ▒    ▒    ▒    →          28 U/L
```

Color key: ■ RED (>1.5×ULN)  ▒ YELLOW (>ULN)  □ GREEN (normal)

---

#### Response Tab — Steroid vs Multi-Biomarker (GT focus)

For Gene Therapy patients, steroid dose is given consistently throughout treatment. Show a **multi-line overlay** chart:

- **X-axis:** time (last 10 months)
- **Y-axis left:** normalized biomarker values (% of baseline, 0–200%)
- **Y-axis right:** steroid dose (relative, 0–1 scale)
- **Lines:** CK · ALT · NSAA · Troponin (each a different color)
- **Bars:** Steroid dose (purple, translucent, right axis)
- **Annotation:** GT infusion date marked with vertical reference line

Goal: visually confirm that steroid dose changes co-move with biomarker changes (attribution) or that biomarkers improve independent of steroids (GT efficacy signal).

---

#### Risk Tab — Cohort Outlier Analysis

Patient's biomarker values compared against the **full cohort distribution**:

- Calls `POST /api/cohort/outlier-analysis` (microservice — see `fake_services/outlier_service_sample.txt`)
- Shows **z-score** and **percentile rank** per biomarker
- Visual: horizontal bar chart showing patient position vs cohort mean ± 1σ / 2σ
- **Outlier flag:** if |z| > 2, mark as outlier with color highlight
- Cohort segmentation: GT vs non-GT comparison shown separately

Future: this will be a dedicated microservice computing cohort stats from all 100 patients in real-time.

---

#### AI Insight Tab — Organ Intelligence Agent

Each organ has a dedicated **AI agent** that receives the full organ profile and returns a structured clinical narrative:

- Calls `POST /api/agents/organ-analysis` (microservice — see `fake_services/organ_agent_sample.txt`)
- Input: organ key + all biomarker values + trend data + cohort position + GT status
- Output: structured text with 4 sections:
  - **Summary:** 2-sentence clinical snapshot
  - **Cohort Standing:** how patient compares to the cohort
  - **Trend Analysis:** what's improving / worsening and rate of change
  - **Recommendation:** 2–3 actionable clinical items

One agent per organ. Each agent is tuned to organ-specific clinical thresholds and DMD care guidelines.

Future: agents will be powered by Claude with real-time Snowflake data and cohort statistics.

---

---

### Liver Deep Dive

#### Safety tab
- Labs: ALT · AST · GGT · Bilirubin · Albumin · PT/INR
- Thresholds shown inline: `ALT ≤ 56 U/L · AST ≤ 32 · GGT ≤ 40`
- **Liver heatmap** — these 6 labs filtered from the full cohort view, showing this patient vs cohort range
- Alert if any > 2× ULN for > 4 weeks

#### Response tab
- ALT + GGT + Steroid Dose chart — three lines overlaid, dual Y-axis
- Steroid dose as a confounder: orange dashed line shows when dose changed
- Clinical question answered: *"Is liver stress from the gene therapy or the steroid?"*

#### Meds tab
- Current steroid: dose · duration · next taper date
- Hepatotoxic risk flag if ALT > 2× ULN while on steroids

#### Risk Prediction tab
- Hepatotox risk score (1–10) based on ALT trend slope × duration
- TMA pattern check: Platelet + Creatinine + Hemoglobin cross-signal

#### Progression tab
- Long-term ALT trend (24 months if available)
- Fibrosis risk flag if sustained > 3× ULN

#### Protocol tab
- Required tests and frequencies (per GTT protocol)
- Status per test: `ON TRACK` / `DUE` / `OVERDUE` / `NEVER`

---

### Muscle Deep Dive

#### Safety tab
- CK · LDH · Lactate — active breakdown markers
- Alert threshold: CK > 10× ULN = critical

#### Response tab *(Primary Endpoint)*
- **PRIMARY ENDPOINT** label — this is the clinical headline
- NSAA score with change from baseline and from GTT start
- NSAA chart with steroid dose at each timepoint overlaid — so doctors can see whether NSAA gains happened during steroid increases (steroid effect) or despite dose reductions (GTT effect)
- 6MWT if ambulatory, with 300m reference line

#### Meds tab
- Steroid confounder flag: *"NSAA may be steroid-mediated — see Response tab for dose overlay"*
- Current regimen with duration

#### Risk Prediction tab
- Ambulation loss risk based on 6MWT decline slope
- Predicted months to loss of ambulation if trend continues

#### Progression tab
- Muscle function composite over time
- CK trend as proxy for ongoing degeneration

#### Protocol tab
- NSAA frequency: required every 6 months
- 6MWT frequency: required every 6 months if ambulatory

---

### Bone Deep Dive

#### Meds tab *(Primary concern — steroid osteoporosis)*
- Current steroid · cumulative dose · duration
- Bone loss risk score: HIGH if on steroids > 12 months without DEXA
- Recommended supplements: Calcium + Vit D dosing

#### Protocol tab
- DEXA scan: **OVERDUE** (last: never)
- Vitamin D level: **OVERDUE** (last: never)
- Required annual for all steroid-treated DMD patients

#### Safety tab
- Vit D3 · Calcium · PTH · ALP — current values vs reference
- Fracture risk flag

---

## Screen 2 — Cohort Registry

*All patients at a glance. Clicking any patient switches the global context.*

### Patient Table

| Column | Detail |
|---|---|
| Chart ID | Color-coded: purple `GT` prefix for gene therapy |
| Name | Full name |
| Age | Years |
| Cohort | `Gene Therapy` or `Standard of Care` |
| Organ Badges | 10 small colored dots, one per organ — green / orange / red |
| Ambulatory | Ambulatory · Transitioning · Non-Ambulatory |
| Last Lab | Date |
| Alerts | Count badge — red for critical |

Row left border: green (Ambulatory) · orange (Transitioning) · red (Non-Ambulatory)

### Cohort Summary Bar (above table)

```
Total  100   |   Gene Therapy  50   |   Standard of Care  50   |   Critical Alerts  4
```

---

## Screen 3 — Video AI

### Layout
Upload zone (left 40%) + analysis results (right 60%)

### Upload Zone
```
        ↑ Upload Video
  Drag & drop or select file
  MP4 · MOV · AVI — max 500MB
       [Select File]
```

### NSAA Activity Breakdown (post-analysis)

Each of the 17 NSAA activity items displayed as a horizontal score bar:

```
Stand from chair         █░░  0   ← Critical
Walk 10m                 ███  2   ✅
Stand on one leg (R)     █░░  0   ← Impaired
Climb 4 steps            ██░  1   ⚠
...
─────────────────────────────
NSAA Total    7 / 34
```

### AI Observations

```
⚕  Standing tasks all scored 0/2 — proximal weakness pattern.
   Walking preserved. Re-assess in 8 weeks.
   → Feeds: Muscle × Risk Prediction
```

---

## Screen 4 — Documents

### Document List

Each document row shows the organ × dimension it auto-routes to:

```
📄 Clinical Note — 2025-01-10     → 💪 Response  +  🦴 Meds  +  🫀 Response
📄 Lab PDF — 2025-01-15           → 🫁 Safety [ANOMALY: Troponin 79]  +  💪 Safety
📄 Cardiology Report — 2024-12-01 → ❤️ Safety  +  ❤️ Risk Prediction
```

### Intelligence Panel (right side)

```
Document Intelligence
  Entities extracted    23
  Auto-routed           18
  Needs review           5
```

Clicking a document shows the extracted entities highlighted and their organ × dimension mapping.

---

## Screen 5 — Schedule

*GTT protocol-aware monitoring calendar.*

### Table View

| Organ | Test | Required | Status |
|---|---|---|---|
| Liver | ALT / AST | Monthly (post-GTT wks 1–24) | 🔴 OVERDUE |
| Immune | AAV DNA | Weeks 1, 4, 12, 24 | ⬛ NEVER |
| Immune | T-cell Response | Weeks 1, 4, 12, 24 | ⬛ NEVER |
| Bone | DEXA | Annual | ⬛ NEVER |
| Bone | Vitamin D | Every 6 months | ⬛ NEVER |
| Cardiac | Troponin | Monthly (post-GTT wks 1–12) | 🟢 ON TRACK |
| Motor | NSAA | Every 6 months | 🟢 ON TRACK |

Status key: `ON TRACK` 🟢 · `DUE` 🔵 · `OVERDUE` 🔴 · `NEVER` ⬛

Feeds the **Protocol** dimension for each organ.

---

## Screen 6 — Cross-Organ Analytics

*The Excel replacement — all biomarkers in one view.*

### Biomarker Heatmap

Two extra columns added vs a standard lab table: **Organ** and **Dimension**.

| Biomarker | Last Value | Status | Organ | Dimension |
|---|---|---|---|---|
| ALT | 183 U/L | 🔴 3.3× ULN | Liver · Muscle | Safety · Response |
| CK | 9,976 U/L | 🔴 8× ULN | Muscle | Safety · Progression |
| Troponin I | 0.02 ng/mL | ✅ | Heart | Safety |
| AAV Vector DNA | — | ❌ Not tracked | Immune (GT) | Safety · Response |
| Vitamin D3 | — | ❌ Not tracked | Bone | Meds · Protocol |
| HbA1c | 5.4% | ✅ | Endocrine | Meds |

Color: 🔴 Abnormal · 🟡 Borderline · ✅ Normal · ❌ Gap

### Cohort ALT Comparison Chart

Four-patient ALT recovery overlay (named P100, P101, P102, P103). Each line a different color. ULN reference line at 56. Shows whether ALT normalizes post-GTT or remains elevated.

---

## Screen 7 — AI Chat

### Suggested Prompts

```
"Is P100 NSAA improvement from gene therapy or steroids?"
"Which labs are not being tracked?"
"Generate a GTT immune monitoring order set"
"Compare this patient's CK to the cohort"
```

### Example — Steroid vs GTT Attribution

**Query:** *"Is P100 NSAA improvement from gene therapy or steroids?"*

```
⚕  P100 NSAA improved from 4 to 7 between Feb–Aug 2025.

   Steroid dose during this period:
   · Feb 2025  — 0.9mg/kg/day
   · May 2025  — tapered to 0.6mg/kg/day
   · Aug 2025  — 0.6mg/kg/day (unchanged)

   NSAA gains of +3 occurred WHILE steroids decreased.
   A steroid-mediated effect would typically decline with dose reduction.

   Conclusion: improvement is consistent with GTT efficacy.
   Confidence: Moderate — recommend 6MWT and repeat NSAA at Week 64.
```

### Example — Tracking Gaps

**Query:** *"Which labs are not being tracked?"*

```
⚕  22 biomarkers have no recent results for this patient.

   GTT-Immune — CRITICAL (4):
     AAV Vector DNA · T-cell Response · Anti-AAV Antibody · Dystrophin Expression

   Bone Safety (4):
     DEXA · b-CrossLaps · Phosphate · ALP

   Cardiac Lipids (4):
     Cholesterol · LDL · HDL · Triglycerides

   Steroid Effects (4):
     Insulin · Testosterone · FSH · Fasting Glucose

   Organ Safety (3):
     PT/INR · Albumin trend · Cystatin C

   Hematology (3):
     TSH · Vitamin B12 · Magnesium

   [Generate Order Set →]
```

---

## Organ × Dimension Matrix

The core information model. Every data point in the platform routes to one cell.

| | Safety | Response | Meds | Risk | Progression | Protocol |
|---|---|---|---|---|---|---|
| **Liver** | ALT, AST, GGT, Bili | ALT+steroid overlay | Steroid hepatotox | Hepatotox score | Long-term ALT | GTT liver monitoring |
| **Muscle** | CK, LDH | NSAA, 6MWT | Steroid confounder | Ambulation loss | CK trend | NSAA schedule |
| **Heart** | Troponin, BNP | — | Steroid lipids | Cardiomyopathy | Lipid trend | Echo, ECG |
| **Bone** | Vit D, Ca, PTH | — | **Steroid osteoporosis** | Fracture risk | — | DEXA, Vit D |
| **Kidney** | Cystatin C, Cr | — | — | CKD risk | — | Annual renal panel |
| **Immune (GT)** | AAV DNA | T-cell, Dystrophin | — | Rejection risk | — | GTT immune protocol |
| **Endocrine** | — | — | HbA1c, Glucose | Insulin resistance | — | Annual metabolic |
| **Blood** | Hgb, Plt, WBC | — | — | Anemia risk | — | CBC schedule |

---

## Data Model

### Snowflake Tables

| Table | Rows | Notes |
|---|---|---|
| `PATIENT_LIST` | 100 | Includes new `gene_therapy` boolean column |
| `DOCTOR_LIST` | 2 | |
| `LAB_ORDERS_LIST` | 1,658 | |
| `LAB_RESULTS` | 63,379 | |
| `MOTOR_FUNCTION_TESTS` | 10,395 | |

### `gene_therapy` Column (new)

Added to `PATIENT_LIST` directly after `cohort`:

```sql
SELECT * FROM PATIENT_LIST WHERE GENE_THERAPY = 'true';   -- 50 patients
SELECT * FROM PATIENT_LIST WHERE GENE_THERAPY = 'false';  -- 50 patients
```

### Cohort Breakdown

| Cohort | Product | Patients |
|---|---|---|
| Gene Therapy | SRP-9001 | 30 |
| Gene Therapy | Elevidys (delandistrogene moxeparvovec) | 20 |
| Standard of Care | — | 50 |

### Ambulatory Status

| Status | Approx. |
|---|---|
| Ambulatory | 45 |
| Transitioning | 35 |
| Non-Ambulatory | 20 |

---

## Alert Logic

| Severity | Trigger |
|---|---|
| Critical | CK > 10× ULN · GTT immune labs never ordered · Troponin positive |
| Warning | CK 3–10× ULN · ALT 2–3× ULN · NSAA < 10 |
| Info | Any tracking gap · 6MWT < 400m |

GTT rule: if `gene_therapy = true` and `gene_therapy_week ≥ 4` and immune labs never ordered → Critical.

---

## Component Structure

```
App
└── AuthProvider
    └── Layout (TopNav + PatientSwitcher + Sidebar)
        ├── PatientOverview  (/patients)
        │   └── CohortRegistry
        └── PatientDetail  (/patients/:id)
            ├── PatientHeader  (KPI strip · alert banner)
            ├── CommandCenter
            │   ├── OrganRingGrid  (10 rings)
            │   ├── QuickCharts  (ALT+steroid · NSAA)
            │   └── OrganDeepDive  (6 dimension tabs)
            ├── VideoAIScreen
            ├── DocumentsScreen
            ├── ScheduleScreen
            ├── CrossOrganScreen
            └── AIChatScreen
```

---

## API Routes

| Method | Route | Returns |
|---|---|---|
| POST | `/auth/login` | JWT token |
| GET | `/patients` | All patients with alert counts |
| GET | `/patients/:id` | Full patient detail |
| GET | `/labs/:id` | Lab results with time filter |
| GET | `/labs/:id/trends` | Trend data by test |
| GET | `/motor/:id` | Motor summary + history |
| GET | `/alerts/:id` | Active alerts |
| GET/PUT | `/preferences/:doctor_id` | Biomarker display prefs |

---

*DMD Clinical Hub v2.0 · adilabs_data_synthetic*
