import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { C } from '../utils/colors'
import { usePatient, usePatients } from '../hooks/usePatients'
import { useTiles } from '../hooks/useLabResults'
import { useMotorFunction } from '../hooks/useMotorFunction'
import { getBiomarkerHistory, HISTORY_MONTHS } from '../utils/biomarkerHistory'
import type { BiomarkerHistoryRow } from '../utils/biomarkerHistory'
import { steroidTimeline } from '../utils/steroidTimeline'
import { labVal } from '../utils/organScores'
import type { OrganKey } from '../utils/organScores'
import type { TileData } from '../types'

// ─── Types ────────────────────────────────────────────────────────────────────

type LabTab = 'labs' | 'labview' | 'safety' | 'gaps'
type LabStatus = 'normal' | 'elevated' | 'missing' | 'gtOnly'

interface LabDef {
  name: string; unit: string; ref: string; uln: number | null; lln: number | null
  organKey: OrganKey; orgs: string[]; dims: string[]; gtOnly?: boolean
}
interface LabCategory { key: string; label: string; color: string; labs: LabDef[] }

interface GapDef {
  name: string; unit: string; ref: string; urgency: 'critical' | 'high' | 'medium'
  category: string; why: string; gtSpecific?: boolean
}

// ─── Lab catalog (35+ biomarkers, 8 categories) ──────────────────────────────

const LAB_CATEGORIES: LabCategory[] = [
  {
    key: 'liver', label: '🫀 Liver / Hepatic', color: C.orange,
    labs: [
      { name: 'ALT',       unit: 'U/L',   ref: '<56',       uln: 56,   lln: null, organKey: 'liver',    orgs: ['Liver', 'Muscle'],  dims: ['Safety', 'Response', 'Progression', 'Meds', 'Risk'] },
      { name: 'AST',       unit: 'U/L',   ref: '<40',       uln: 40,   lln: null, organKey: 'liver',    orgs: ['Liver', 'Muscle'],  dims: ['Safety', 'Response', 'Meds'] },
      { name: 'GGT',       unit: 'U/L',   ref: '<61',       uln: 61,   lln: null, organKey: 'liver',    orgs: ['Liver'],            dims: ['Safety', 'Differentiator', 'Risk'] },
      { name: 'Bilirubin', unit: 'mg/dL', ref: '<1.2',      uln: 1.2,  lln: null, organKey: 'liver',    orgs: ['Liver'],            dims: ['Safety', 'Risk', 'Progression'] },
      { name: 'Albumin',   unit: 'g/dL',  ref: '>3.5',      uln: null, lln: 3.5,  organKey: 'liver',    orgs: ['Liver', 'Kidney'],  dims: ['Progression', 'Risk'] },
    ],
  },
  {
    key: 'heart', label: '❤️ Cardiac', color: C.red,
    labs: [
      { name: 'Troponin',  unit: 'ng/L',  ref: '<34',       uln: 34,   lln: null, organKey: 'heart',    orgs: ['Cardiac', 'Immune'], dims: ['Safety', 'Risk'] },
      { name: 'BNP',       unit: 'pg/mL', ref: '<100',      uln: 100,  lln: null, organKey: 'heart',    orgs: ['Cardiac'],           dims: ['Progression', 'Safety'] },
      { name: 'LDL',       unit: 'mg/dL', ref: '<130',      uln: 130,  lln: null, organKey: 'heart',    orgs: ['Cardiac'],           dims: ['Meds', 'Risk'] },
      { name: 'HDL',       unit: 'mg/dL', ref: '>40',       uln: null, lln: 40,   organKey: 'heart',    orgs: ['Cardiac'],           dims: ['Meds', 'Risk'] },
    ],
  },
  {
    key: 'muscle', label: '💪 Muscle', color: C.blue,
    labs: [
      { name: 'CK',          unit: 'U/L',    ref: '<200',     uln: 200,  lln: null, organKey: 'muscle', orgs: ['Muscle', 'Cardiac'], dims: ['Progression', 'Response', 'Safety'] },
      { name: 'AST',         unit: 'U/L',    ref: '<40',      uln: 40,   lln: null, organKey: 'muscle', orgs: ['Muscle', 'Liver'],   dims: ['Safety', 'Response'] },
      { name: 'Lactic Acid', unit: 'mmol/L', ref: '0.5–2.2',  uln: 2.2,  lln: 0.5,  organKey: 'muscle', orgs: ['Muscle'],            dims: ['Progression', 'Risk'] },
    ],
  },
  {
    key: 'bone', label: '🦴 Bone / Mineral', color: C.cyan,
    labs: [
      { name: 'Vit D',   unit: 'ng/mL', ref: '>30',       uln: null, lln: 30,   organKey: 'bone', orgs: ['Bone'],            dims: ['Meds', 'Risk', 'Protocol'] },
      { name: 'Calcium', unit: 'mg/dL', ref: '8.5–10.5',  uln: 10.5, lln: 8.5,  organKey: 'bone', orgs: ['Bone', 'Cardiac'], dims: ['Meds', 'Safety'] },
      { name: 'PTH',     unit: 'pg/mL', ref: '15–65',     uln: 65,   lln: 15,   organKey: 'bone', orgs: ['Bone'],            dims: ['Risk', 'Progression'] },
      { name: 'CTX',     unit: 'ng/mL', ref: '<0.5',      uln: 0.5,  lln: null, organKey: 'bone', orgs: ['Bone'],            dims: ['Risk', 'Progression'] },
      { name: 'ALP',     unit: 'U/L',   ref: '<200',      uln: 200,  lln: null, organKey: 'bone', orgs: ['Bone', 'Liver'],   dims: ['Safety', 'Meds'] },
    ],
  },
  {
    key: 'kidney', label: '🫘 Renal', color: C.green,
    labs: [
      { name: 'Cystatin C', unit: 'mg/L',  ref: '<0.95', uln: 0.95, lln: null, organKey: 'kidney', orgs: ['Kidney'],            dims: ['Safety', 'Progression', 'Meds'] },
      { name: 'BUN',        unit: 'mg/dL', ref: '7–20',  uln: 20,   lln: 7,    organKey: 'kidney', orgs: ['Kidney'],            dims: ['Meds', 'Safety'] },
    ],
  },
  {
    key: 'blood', label: '🩸 Hematology', color: '#c0392b',
    labs: [
      { name: 'Hgb',       unit: 'g/dL',  ref: '11.5–16.5', uln: 16.5, lln: 11.5, organKey: 'blood', orgs: ['Heme', 'Immune'], dims: ['Risk', 'Meds', 'Safety'] },
      { name: 'Platelets', unit: 'K/uL',  ref: '150–400',   uln: 400,  lln: 150,  organKey: 'blood', orgs: ['Heme'],           dims: ['Risk', 'Meds', 'Safety'] },
      { name: 'WBC',       unit: 'K/uL',  ref: '4.5–11.0',  uln: 11.0, lln: 4.5,  organKey: 'blood', orgs: ['Heme', 'Immune'], dims: ['Risk', 'Meds'] },
      { name: 'TSH',       unit: 'mIU/L', ref: '0.5–4.5',   uln: 4.5,  lln: 0.5,  organKey: 'blood', orgs: ['Endocrine'],      dims: ['Meds', 'Risk'] },
      { name: 'B12',       unit: 'pg/mL', ref: '>200',      uln: null, lln: 200,  organKey: 'blood', orgs: ['Heme'],           dims: ['Meds'] },
    ],
  },
  {
    key: 'endocrine', label: '🧪 Endocrine / Metabolic', color: C.purple,
    labs: [
      { name: 'HbA1c',        unit: '%',       ref: '<5.7',   uln: 5.7,  lln: null, organKey: 'endocrine', orgs: ['Endocrine'], dims: ['Meds', 'Risk', 'Progression'] },
      { name: 'Glucose',      unit: 'mg/dL',   ref: '70–100', uln: 100,  lln: 70,   organKey: 'endocrine', orgs: ['Endocrine'], dims: ['Meds', 'Safety'] },
      { name: 'Insulin',      unit: 'uIU/mL',  ref: '<20',    uln: 20,   lln: null, organKey: 'endocrine', orgs: ['Endocrine'], dims: ['Meds', 'Risk'] },
      { name: 'Testosterone', unit: 'ng/dL',   ref: 'Age-dep',uln: null, lln: null, organKey: 'endocrine', orgs: ['Endocrine'], dims: ['Meds', 'Risk', 'Progression'] },
    ],
  },
  {
    key: 'immune', label: '🛡️ GTT-Specific Immune', color: C.cyan,
    labs: [
      { name: 'AAV Vector DNA',  unit: 'copies/mL', ref: 'Undetectable', uln: null, lln: null, organKey: 'immune', orgs: ['Immune', 'GT'], dims: ['Response', 'Safety'],        gtOnly: true },
      { name: 'T-cell Response', unit: 'ELISPOT',   ref: 'Negative',     uln: null, lln: null, organKey: 'immune', orgs: ['Immune', 'GT'], dims: ['Safety', 'Risk'],            gtOnly: true },
      { name: 'Anti-AAV Ab',     unit: 'titer',     ref: 'Low/Absent',   uln: null, lln: null, organKey: 'immune', orgs: ['Immune', 'GT'], dims: ['Safety', 'Response'],        gtOnly: true },
      { name: 'Complement C3',   unit: 'mg/dL',     ref: '90–180',       uln: 180,  lln: 90,   organKey: 'immune', orgs: ['Immune'],        dims: ['Safety', 'Risk'],            gtOnly: true },
    ],
  },
]

// ─── Data gaps catalog ────────────────────────────────────────────────────────

const DATA_GAPS: GapDef[] = [
  { name: 'AAV Vector DNA',  unit: 'copies/mL', ref: 'Undetectable', urgency: 'critical', category: 'GTT Immune',  why: 'Persistent viral DNA = ongoing immune stimulation → T-cell attack on transduced cells', gtSpecific: true },
  { name: 'T-cell Response', unit: 'ELISPOT',   ref: 'Negative',     urgency: 'critical', category: 'GTT Immune',  why: 'Positive T-cell response = immune rejection of dystrophin-expressing cells', gtSpecific: true },
  { name: 'Anti-AAV Ab',     unit: 'titer',     ref: 'Low/Absent',   urgency: 'critical', category: 'GTT Immune',  why: 'Rising titer makes future re-dosing impossible — must capture at baseline', gtSpecific: true },
  { name: 'Complement C3/C4',unit: 'mg/dL',     ref: '90–180/10–40', urgency: 'critical', category: 'GTT TMA',     why: 'Low C3/C4 + ↑LDH + ↑Troponin + ↓Platelets = multi-organ TMA emergency', gtSpecific: true },
  { name: 'LDH',             unit: 'U/L',       ref: '<220',         urgency: 'critical', category: 'GTT TMA',     why: 'Required for TMA diagnosis — elevated LDH = hemolysis / organ damage', gtSpecific: true },
  { name: 'Bilirubin',       unit: 'mg/dL',     ref: '<1.2',         urgency: 'high',     category: 'Liver',       why: 'Critical hepatotoxicity progression marker — P103 cohort case reached 7.3 (cholestatic crisis)' },
  { name: 'Albumin',         unit: 'g/dL',      ref: '>3.5',         urgency: 'high',     category: 'Liver',       why: 'Liver synthetic function marker — low albumin signals severe hepatic dysfunction' },
  { name: 'PT / INR',        unit: 's / ratio', ref: '11–13.5 / <1.1',urgency: 'high',   category: 'Liver',       why: 'Coagulopathy indicator — INR >1.3 = significant liver failure, not just transaminitis' },
  { name: 'BNP',             unit: 'pg/mL',     ref: '<100',         urgency: 'high',     category: 'Cardiac',     why: 'Heart failure progression marker — supplements Troponin for full cardiac picture' },
  { name: 'Haptoglobin',     unit: 'mg/dL',     ref: '30–200',       urgency: 'high',     category: 'GTT TMA',     why: 'Low haptoglobin confirms hemolysis — needed with LDH for TMA confirmation', gtSpecific: true },
  { name: 'Cystatin C',      unit: 'mg/L',      ref: '<0.95',        urgency: 'high',     category: 'Renal',       why: 'Standard creatinine unreliable in DMD (low muscle mass falsely elevates eGFR) — Cystatin C is DMD-specific' },
  { name: 'HbA1c',           unit: '%',         ref: '<5.7',         urgency: 'high',     category: 'Endocrine',   why: 'Steroid-induced insulin resistance — 20–30% of DMD patients develop dysglycemia' },
  { name: 'Vit D',           unit: 'ng/mL',     ref: '>30',          urgency: 'high',     category: 'Bone',        why: 'Chronic steroid use depletes Vit D — fracture risk; P101 cohort found at 17 (deficient)' },
  { name: 'PTH',             unit: 'pg/mL',     ref: '15–65',        urgency: 'medium',   category: 'Bone',        why: 'Early warning for steroid-induced osteoporosis and fracture risk' },
  { name: 'CTX',             unit: 'ng/mL',     ref: '<0.5',         urgency: 'medium',   category: 'Bone',        why: 'Best predictor of bone resorption — direct bone turnover marker' },
  { name: 'Testosterone',    unit: 'ng/dL',     ref: 'Age-dependent',urgency: 'medium',   category: 'Endocrine',   why: 'Steroids suppress pubertal axis — critical monitoring window age 10–14' },
  { name: 'TSH / T4',        unit: 'mIU/L',     ref: '0.5–5',        urgency: 'medium',   category: 'Endocrine',   why: 'Thyroid function impacted by chronic corticosteroid therapy' },
  { name: 'Lipid Panel',     unit: 'mg/dL',     ref: 'TC <200',      urgency: 'medium',   category: 'Endocrine',   why: 'Steroid dyslipidemia → long-term cardiovascular risk in DMD' },
  { name: 'Magnesium',       unit: 'mg/dL',     ref: '1.7–2.2',      urgency: 'medium',   category: 'Bone',        why: 'Steroid-depleted electrolyte → hypomagnesemia causes arrhythmia risk' },
  { name: 'Lactic Acid',     unit: 'mmol/L',    ref: '0.5–2.2',      urgency: 'medium',   category: 'Muscle',      why: 'Muscle metabolic stress marker — elevated in active myopathy' },
  { name: 'Vitamin B12',     unit: 'pg/mL',     ref: '>200',         urgency: 'medium',   category: 'Hematology',  why: 'Nutritional deficiency common in steroid-dependent DMD patients' },
  { name: 'Phosphorus',      unit: 'mg/dL',     ref: '3.4–7.0',      urgency: 'medium',   category: 'Bone',        why: 'Bone mineral homeostasis — steroid-depleted, arrhythmia risk' },
]

// ─── Dim colors ───────────────────────────────────────────────────────────────

const DIM_COLORS: Record<string, string> = {
  Safety: C.red, Response: C.green, Progression: C.blue,
  Meds: C.purple, Risk: C.orange, Differentiator: C.cyan, Protocol: C.textMid,
}

// ─── Patient-specific biomarker insight ──────────────────────────────────────

function getLabNote(lab: LabDef, row: BiomarkerHistoryRow | null, isGT: boolean): string {
  if (!row || row.current == null) {
    return isGT
      ? `No ${lab.name} data recorded — this should be monitored post gene therapy.`
      : `No ${lab.name} data recorded for this patient yet.`
  }

  const val = row.current
  const unit = lab.unit
  const trend = row.trend
  const trendStr = trend === 'down' ? 'declining ↓' : trend === 'up' ? 'rising ↑' : 'stable →'
  const pctFromBase = row.baseline != null
    ? Math.round((val - row.baseline) / row.baseline * 100)
    : null

  // Elevated above ULN
  if (lab.uln && val > lab.uln) {
    const xUln = (val / lab.uln).toFixed(1)
    if (isGT) {
      if (trend === 'down') return `Post gene therapy elevation — ${lab.name} was ${xUln}× ULN but is now declining (${val} ${unit}). Looks like a response pattern.${pctFromBase != null ? ` ${Math.abs(pctFromBase)}% ${pctFromBase < 0 ? 'below' : 'above'} baseline.` : ''}`
      if (trend === 'up')   return `Post gene therapy — ${lab.name} is rising (${val} ${unit}, ${xUln}× ULN). Monitor closely; could indicate an adverse reaction.${pctFromBase != null ? ` Now ${Math.abs(pctFromBase)}% above baseline.` : ''}`
      return `Post gene therapy — ${lab.name} remains elevated at ${val} ${unit} (${xUln}× ULN), holding stable. Continue monitoring.${pctFromBase != null ? ` ${Math.abs(pctFromBase)}% above pre-treatment baseline.` : ''}`
    } else {
      if (trend === 'down') return `${lab.name} was elevated but is now declining (${val} ${unit}, ${xUln}× ULN). Improving trend — continue current management.${pctFromBase != null ? ` ${Math.abs(pctFromBase)}% ${pctFromBase < 0 ? 'improvement' : 'increase'} vs baseline.` : ''}`
      if (trend === 'up')   return `${lab.name} is elevated and rising (${val} ${unit}, ${xUln}× ULN). Warrants dose or regimen review.${pctFromBase != null ? ` Now ${Math.abs(pctFromBase)}% above baseline.` : ''}`
      return `${lab.name} elevated at ${val} ${unit} (${xUln}× ULN), holding steady. No worsening but not resolving.${pctFromBase != null ? ` ${Math.abs(pctFromBase)}% above pre-treatment baseline.` : ''}`
    }
  }

  // Below LLN (low is bad)
  if (lab.lln && val < lab.lln) {
    if (isGT) {
      if (trend === 'down') return `${lab.name} is below normal and still falling (${val} ${unit}, LLN: ${lab.lln}). Post gene therapy supplementation or intervention may be needed.`
      return `${lab.name} is below normal (${val} ${unit}, LLN: ${lab.lln}) — ${trendStr}. This is common in steroid-treated DMD; supplement levels may need adjustment.`
    } else {
      return `${lab.name} below normal range (${val} ${unit}, LLN: ${lab.lln}) — ${trendStr}. Consider supplementation or further evaluation.`
    }
  }

  // Within normal range
  if (isGT) {
    if (trend === 'down' && row.baseline != null && row.baseline > (lab.uln ?? 0)) {
      return `${lab.name} is back within normal range (${val} ${unit}) — good response to gene therapy. Was elevated at baseline (${row.baseline} ${unit}); now normalized.`
    }
    if (pctFromBase != null && pctFromBase < -10) {
      return `${lab.name} at ${val} ${unit} — within normal range and improved ${Math.abs(pctFromBase)}% from pre-treatment baseline. Positive gene therapy response.`
    }
    return `${lab.name} within normal range at ${val} ${unit} — ${trendStr}. No concerns at this time post gene therapy.`
  } else {
    if (pctFromBase != null && Math.abs(pctFromBase) > 10) {
      return `${lab.name} within normal range at ${val} ${unit} (${Math.abs(pctFromBase)}% ${pctFromBase < 0 ? 'lower than' : 'higher than'} baseline) — ${trendStr}.`
    }
    return `${lab.name} within normal range at ${val} ${unit} — ${trendStr}. No action required.`
  }
}

const STATUS_META: Record<LabStatus, { color: string; bg: string; label: string }> = {
  normal:   { color: C.green,   bg: C.green   + '18', label: '✓ Normal' },
  elevated: { color: C.orange,  bg: C.orange  + '22', label: '⚠ Elevated' },
  missing:  { color: C.textDim, bg: C.cardAlt,        label: '— Missing' },
  gtOnly:   { color: C.cyan,    bg: C.cyan    + '18', label: 'GT Only' },
}

function getLabStatus(lab: LabDef, histRow: BiomarkerHistoryRow | null): LabStatus {
  if (lab.gtOnly) return 'gtOnly'
  if (!histRow || histRow.current == null) return 'missing'
  if (histRow.status === 'RED' || histRow.status === 'YELLOW') return 'elevated'
  return 'normal'
}

// ─── AI observations ──────────────────────────────────────────────────────────

function genObservations(lab: LabDef, row: BiomarkerHistoryRow | null, isGT: boolean): string[] {
  if (!row || row.current == null) return ['No recent data available for this biomarker.']
  const obs: string[] = []
  if (lab.uln && row.current > lab.uln * 2) {
    obs.push(`⚠️ ${lab.name} at ${row.current} ${lab.unit} is ${(row.current / lab.uln).toFixed(1)}× ULN — significant elevation, close monitoring required.`)
  } else if (lab.uln && row.current > lab.uln) {
    obs.push(`${lab.name} at ${row.current} ${lab.unit} is ${(row.current / lab.uln).toFixed(1)}× ULN — above normal range.`)
  } else if (lab.uln) {
    obs.push(`${lab.name} within normal range at ${row.current} ${lab.unit} (ULN: ${lab.uln}).`)
  } else if (lab.lln && row.current < lab.lln) {
    obs.push(`${lab.name} below lower limit (${row.current} ${lab.unit}, LLN: ${lab.lln}) — supplementation may be indicated.`)
  } else {
    obs.push(`${lab.name} within acceptable range at ${row.current} ${lab.unit}.`)
  }
  if (row.trend === 'down' && lab.uln != null) {
    obs.push(isGT ? '↓ Declining trend consistent with gene therapy response post-infusion.' : '↓ Improving downward trend over the observed 12 months.')
  } else if (row.trend === 'up' && lab.uln != null) {
    obs.push('↑ Rising trend detected — consider dose review if trajectory continues.')
  } else {
    obs.push('→ Stable trajectory over the observed 12-month period.')
  }
  if (row.baseline != null && row.current != null) {
    const pct = Math.round((row.current - row.baseline) / row.baseline * 100)
    obs.push(`${Math.abs(pct)}% ${pct < 0 ? 'decrease' : 'increase'} from pre-treatment baseline (${row.baseline} ${lab.unit}).`)
  }
  obs.push(`Protocol: monitor ${lab.name} per DMD ${lab.dims.slice(0, 2).join(' / ')} guidelines${lab.dims.includes('Safety') ? ' — key safety biomarker' : ''}.`)
  return obs
}

// ─── GTT Safety Module ────────────────────────────────────────────────────────

function safetyBadge(status: string, colors: { text: string; bg: string }) {
  return (
    <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: colors.bg, color: colors.text, fontWeight: 700 }}>
      {status}
    </span>
  )
}

function CheckRow({ label, value, unit, status, note, isGap }: {
  label: string; value: number | null; unit: string; status: 'ok' | 'watch' | 'alert' | 'emergency' | 'gap' | 'unknown'; note?: string; isGap?: boolean
}) {
  const cfg = {
    ok:        { color: C.green,   bg: C.green  + '15', badge: '✓ Normal' },
    watch:     { color: C.orange,  bg: C.orange + '15', badge: '⚠ Watch' },
    alert:     { color: C.red,     bg: C.red    + '18', badge: '🔴 Alert' },
    emergency: { color: C.red,     bg: C.red    + '35', badge: '🚨 Emergency' },
    gap:       { color: C.textDim, bg: C.cardAlt,       badge: '— DATA GAP' },
    unknown:   { color: C.cyan,    bg: C.cyan   + '15', badge: '? Unknown' },
  }[status]
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '6px 10px', borderRadius: 6, background: cfg.bg,
      marginBottom: 4, border: `1px solid ${cfg.color}20`,
    }}>
      <div>
        <span style={{ fontSize: 12, fontWeight: 600, color: isGap ? C.textDim : C.text, fontStyle: isGap ? 'italic' : 'normal' }}>{label}</span>
        {note && <span style={{ fontSize: 10, color: C.textDim, marginLeft: 6 }}>{note}</span>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {value != null && (
          <span style={{ fontSize: 13, fontWeight: 700, color: cfg.color, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
            {value % 1 === 0 ? value : value.toFixed(1)} {unit}
          </span>
        )}
        <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 3, background: cfg.color + '25', color: cfg.color, fontWeight: 700 }}>
          {cfg.badge}
        </span>
      </div>
    </div>
  )
}

function SafetyCard({ title, emoji, statusLabel, statusColor, statusBg, children, patternNote }: {
  title: string; emoji: string; statusLabel: string; statusColor: string; statusBg: string
  children: React.ReactNode; patternNote?: string
}) {
  return (
    <div style={{
      background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
      borderLeft: `3px solid ${statusColor}`, marginBottom: 12,
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px', background: statusColor + '0c',
        borderBottom: `1px solid ${C.border}`,
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{emoji} {title}</div>
        {safetyBadge(statusLabel, { text: statusColor, bg: statusBg })}
      </div>
      <div style={{ padding: '10px 12px' }}>
        {children}
        {patternNote && (
          <div style={{
            marginTop: 8, padding: '7px 10px', borderRadius: 6,
            background: C.purple + '0c', border: `1px solid ${C.purple}20`,
            borderLeft: `2px solid ${C.purple}`,
            fontSize: 11, color: C.textMid, lineHeight: 1.5,
          }}>
            <span style={{ color: C.purple, fontWeight: 700 }}>🔍 Pattern: </span>{patternNote}
          </div>
        )}
      </div>
    </div>
  )
}

function GttSafetyModule({ tiles, isGT }: { tiles: TileData[]; isGT: boolean }) {
  const alt  = labVal(tiles, 'ALT')
  const ggt  = labVal(tiles, 'GGT')
  const bili = labVal(tiles, 'Bilirubin')
  const alb  = labVal(tiles, 'Albumin')
  const trop = labVal(tiles, 'Troponin')
  const plts = labVal(tiles, 'Platelets')
  const vitD = labVal(tiles, 'Vit D')
  const hba1c = labVal(tiles, 'HbA1c')
  const gluc = labVal(tiles, 'Glucose')

  // Hepatotoxicity
  const altUln = 56
  const hepatoStatus = alt == null ? 'unknown' : alt > 500 ? 'emergency' : alt > 200 ? 'alert' : alt > altUln ? 'watch' : 'ok'
  const hepatoType = (alt != null && ggt != null)
    ? (alt > altUln && ggt <= 61 ? 'Immune-mediated (ALT↑ + GGT normal) — better prognosis'
      : alt > altUln && ggt > 61 ? 'Cholestatic (ALT↑ + GGT↑) — higher risk, drug-induced or biliary'
      : 'Both within normal range')
    : 'GGT not available — cannot classify'

  const hepatoSColor = hepatoStatus === 'emergency' ? C.red : hepatoStatus === 'alert' ? C.red : hepatoStatus === 'watch' ? C.orange : C.green
  const hepatoSBg    = hepatoSColor + '20'
  const hepatoLabel  = hepatoStatus === 'emergency' ? '🚨 EMERGENCY' : hepatoStatus === 'alert' ? '🔴 Alert' : hepatoStatus === 'watch' ? '⚠ Watch' : hepatoStatus === 'unknown' ? '? Unknown' : '✓ Resolved'

  // Myocarditis
  const tropStatus = trop == null ? 'unknown' : trop > 79 ? 'emergency' : trop > 34 ? 'watch' : 'ok'
  const tropLabel  = tropStatus === 'emergency' ? '🚨 Confirmed' : tropStatus === 'watch' ? '⚠ Elevated' : tropStatus === 'unknown' ? '? Unknown' : '✓ Normal'
  const tropColor  = tropStatus === 'emergency' ? C.red : tropStatus === 'watch' ? C.orange : tropStatus === 'unknown' ? C.cyan : C.green

  // TMA
  const tropElev = trop != null && trop > 34
  const pltsLow  = plts != null && plts < 150
  const tmaRisk  = tropElev && pltsLow ? 'emergency' : tropElev && plts != null && plts > 150 ? 'watch' : 'ok'
  const tmaLabel = tmaRisk === 'emergency' ? '🚨 HIGH RISK' : tmaRisk === 'watch' ? '⚠ Watch (Trop↑/Plt stable)' : '✓ Low Risk'
  const tmaColor = tmaRisk === 'emergency' ? C.red : tmaRisk === 'watch' ? C.orange : C.green

  // Steroid
  const vitDStatus = vitD == null ? 'gap' : vitD < 20 ? 'alert' : vitD < 30 ? 'watch' : 'ok'
  const hba1cStatus = hba1c == null ? 'gap' : hba1c > 6.5 ? 'alert' : hba1c > 5.7 ? 'watch' : 'ok'
  const steroidIssues = [vitDStatus, hba1cStatus].filter(s => s === 'alert' || s === 'watch').length
  const steroidLabel = steroidIssues >= 2 ? '⚠ Multiple Flags' : steroidIssues === 1 ? '⚠ Watch' : '✓ Monitoring'
  const steroidColor = steroidIssues >= 2 ? C.orange : C.textMid

  const gapNote = !isGT ? '(Immune rejection labs shown for GT patients only — not applicable here)' : undefined

  return (
    <div>
      <div style={{
        background: C.cardAlt, borderRadius: 8, padding: '10px 14px', marginBottom: 14,
        border: `1px solid ${C.border}`, fontSize: 12, color: C.textMid,
      }}>
        <span style={{ fontWeight: 700, color: C.text }}>GTT Safety Monitor</span>
        {' '}— 5 adverse event patterns tracked post-gene-therapy infusion.
        {!isGT && <span style={{ color: C.orange, marginLeft: 8 }}>⚠ Patient is not in GT cohort — panels shown for reference.</span>}
      </div>

      {/* 1 Hepatotoxicity */}
      <SafetyCard title="Hepatotoxicity Monitor" emoji="🫀" statusLabel={hepatoLabel} statusColor={hepatoSColor} statusBg={hepatoSBg}
        patternNote={`ALT+GGT pattern: ${hepatoType}. ALT+GGT both high → cholestatic (drug/biliary). ALT high + GGT normal → immune-mediated (responds to steroids).`}>
        <CheckRow label="ALT Level" value={alt} unit="U/L" status={hepatoStatus === 'unknown' ? 'gap' : hepatoStatus} note={alt && alt > altUln ? `${(alt / altUln).toFixed(1)}× ULN` : '<1× ULN'} />
        <CheckRow label="GGT (Differentiator)" value={ggt} unit="U/L" status={ggt == null ? 'gap' : ggt > 61 ? 'alert' : 'ok'} note="Normal = immune-mediated; Elevated = cholestatic" />
        <CheckRow label="Bilirubin" value={bili} unit="mg/dL" status={bili == null ? 'gap' : bili > 2 ? 'alert' : bili > 1.2 ? 'watch' : 'ok'} isGap={bili == null} note={bili == null ? 'Not tracked — add to panel' : undefined} />
        <CheckRow label="Albumin" value={alb} unit="g/dL" status={alb == null ? 'gap' : alb < 2.5 ? 'alert' : alb < 3.5 ? 'watch' : 'ok'} isGap={alb == null} note={alb == null ? 'Liver synthetic function — not tracked' : undefined} />
        <CheckRow label="PT / INR" value={null} unit="" status="gap" isGap note="Coagulopathy — not tracked. INR >1.3 = significant liver failure" />
      </SafetyCard>

      {/* 2 Myocarditis */}
      <SafetyCard title="Myocarditis Monitor" emoji="❤️" statusLabel={tropLabel} statusColor={tropColor} statusBg={tropColor + '20'}
        patternNote="Delayed troponin spike (week 12) is atypical — most AAV myocarditis weeks 2–6. Isolated troponin ↑ with normal platelets = myocarditis, NOT TMA.">
        <CheckRow label="Troponin I" value={trop} unit="ng/L" status={tropStatus === 'unknown' ? 'gap' : tropStatus}
          note={trop != null ? (trop > 79 ? '↑ Confirmed myocarditis threshold' : trop > 34 ? '↑ Above ULN (34 ng/L)' : '< ULN') : 'Not measured'} />
        <CheckRow label="BNP (Heart Failure)" value={null} unit="" status="gap" isGap note="Not tracked — add for full cardiac picture" />
        <CheckRow label="ECG" value={null} unit="" status="gap" isGap note="Not recorded in system" />
        <CheckRow label="Echo LVEF" value={null} unit="" status="gap" isGap note="Not recorded — measure if Troponin > ULN" />
      </SafetyCard>

      {/* 3 TMA */}
      <SafetyCard title="TMA (Complement) Monitor" emoji="⚗️" statusLabel={tmaLabel} statusColor={tmaColor} statusBg={tmaColor + '20'}
        patternNote="TMA requires ALL 5: ↑Troponin + ↓Platelets + ↑LDH + ↓C3/C4 + ↑ALT. Troponin ↑ alone with stable platelets = isolated myocarditis (lower severity).">
        <CheckRow label="Troponin" value={trop} unit="ng/L" status={trop == null ? 'gap' : tropElev ? 'alert' : 'ok'} note={tropElev ? '↑ PRESENT' : '→ Normal'} />
        <CheckRow label="Platelets" value={plts} unit="K/uL" status={plts == null ? 'gap' : pltsLow ? 'emergency' : plts > 400 ? 'watch' : 'ok'}
          note={plts != null ? (pltsLow ? '↓ LOW — consumption pattern' : plts > 400 ? '↑ Reactive thrombocytosis' : '→ Normal') : 'Not measured'} />
        <CheckRow label="LDH" value={null} unit="U/L" status="gap" isGap note="Hemolysis marker — CRITICAL for TMA diagnosis" />
        <CheckRow label="Haptoglobin" value={null} unit="mg/dL" status="gap" isGap note="Hemolysis confirmation — not tracked" />
        <CheckRow label="Complement C3/C4" value={null} unit="" status="gap" isGap note="GTT-specific — never tested. Low C3/C4 = complement activation = TMA" />
      </SafetyCard>

      {/* 4 Immune Rejection */}
      <SafetyCard title="Immune Rejection Monitor" emoji="🛡️" statusLabel={isGT ? '? UNKNOWN' : 'N/A'} statusColor={C.cyan} statusBg={C.cyan + '18'}
        patternNote={gapNote ?? "Immune rejection triad: Rising T-cell + Rising ALT + Dropping Platelets. Persistent AAV DNA = ongoing immune stimulation."}>
        <CheckRow label="AAV Vector DNA (qPCR)" value={null} unit="" status={isGT ? 'gap' : 'unknown'} isGap={isGT} note={isGT ? 'Never tested — measure monthly post-infusion' : 'GT-specific only'} />
        <CheckRow label="T-cell Response (ELISPOT)" value={null} unit="" status={isGT ? 'gap' : 'unknown'} isGap={isGT} note={isGT ? 'Never tested — positive = immune attack on transduced cells' : 'GT-specific only'} />
        <CheckRow label="Anti-AAV Antibodies" value={null} unit="" status={isGT ? 'gap' : 'unknown'} isGap={isGT} note={isGT ? 'Never tested — high titer = future re-dosing impossible' : 'GT-specific only'} />
        {isGT && <CheckRow label="Steroid Immunosuppression" value={null} unit="" status="watch" note="Confirm active peri-infusion steroid protocol" />}
      </SafetyCard>

      {/* 5 Steroid Toxicity */}
      <SafetyCard title="Steroid Co-Toxicity Monitor" emoji="💊" statusLabel={steroidLabel} statusColor={steroidColor} statusBg={steroidColor + '20'}
        patternNote="Chronic steroid toxicity is cumulative. Vit D + HbA1c + Testosterone should be checked every 6 months. DEXA scan annually for fracture risk.">
        <CheckRow label="Vitamin D" value={vitD} unit="ng/mL" status={vitDStatus} note={vitD == null ? 'Not tracked — deficiency common in DMD' : vitD < 20 ? 'DEFICIENT (<20)' : vitD < 30 ? 'Insufficient (20–30)' : 'Sufficient'} />
        <CheckRow label="HbA1c (Steroid Diabetes)" value={hba1c} unit="%" status={hba1cStatus} note={hba1c == null ? 'Not tracked — steroid-induced dysglycemia in 20–30%' : undefined} />
        <CheckRow label="Glucose" value={gluc} unit="mg/dL" status={gluc == null ? 'gap' : gluc > 200 ? 'alert' : gluc > 100 ? 'watch' : 'ok'} isGap={gluc == null} note={gluc == null ? 'Fasting glucose not parsed from CMP' : undefined} />
        <CheckRow label="Testosterone" value={null} unit="ng/dL" status="gap" isGap note="Age 10–14 critical window — steroids suppress puberty" />
        <CheckRow label="Lipid Panel" value={null} unit="" status="gap" isGap note="Steroid dyslipidemia → cardiovascular risk" />
        <CheckRow label="DEXA Bone Scan" value={null} unit="" status="gap" isGap note="Not in system — annual fracture risk assessment required" />
      </SafetyCard>
    </div>
  )
}

// ─── What's Missing Panel (HTML Tab 4 design) ────────────────────────────────

function WhatssMissingPanel({ isGT }: { isGT: boolean }) {
  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"
  const gaps = DATA_GAPS.filter(g => isGT || !g.gtSpecific)

  return (
    <div>
      {/* Banner */}
      <div style={{
        background: C.red + '12', borderRadius: 9, border: `1px solid ${C.red}30`,
        padding: '12px 16px', marginBottom: 14,
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.red, marginBottom: 4 }}>
          The Gap: Current Prototype vs Complete Clinical Intelligence
        </div>
        <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7 }}>
          What the prototype shows today vs what it needs for real clinical use. {gaps.length} biomarkers currently missing.
        </div>
      </div>

      {/* Two-column comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {/* Left: Current (missing) */}
        <div style={{ background: C.card, borderRadius: 9, border: `1px solid ${C.border}`, borderLeft: `3px solid ${C.red}`, padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.red, marginBottom: 10 }}>❌ CURRENT PROTOTYPE</div>
          <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.9 }}>
            <strong style={{ color: C.text }}>6 biomarkers tracked:</strong> AST, ALT, GGT, Troponin, Platelets, CK<br/>
            <strong style={{ color: C.text }}>Analytics shown:</strong> Heatmap with color coding across timepoints<br/><br/>
            <strong style={{ color: C.text }}>Missing for each lab:</strong><br/>
            — No baseline comparison panel<br/>
            — No trend phase analysis<br/>
            — No "what changed" with medication correlation<br/>
            — No AI observation layer<br/>
            — No anomaly detection with clinical context<br/>
            — No drill-into-individual-lab view<br/><br/>
            <strong style={{ color: C.text }}>Missing biomarkers:</strong> {gaps.length}+ labs not displayed<br/>
            (BNP, HbA1C, Vit D, PTH, CTX, Cystatin C, Insulin, Testosterone, FSH, TSH, Lipids, Lactic Acid, Albumin, ALP, Magnesium, B12, urine studies...)<br/><br/>
            <strong style={{ color: C.text }}>No GTT safety module:</strong> No structured hepatotoxicity / myocarditis / TMA / immune rejection checklist<br/><br/>
            <strong style={{ color: C.text }}>No steroid dose overlay:</strong> Lab trends shown WITHOUT steroid dose correlation
          </div>
        </div>

        {/* Right: Target (v4) */}
        <div style={{ background: C.card, borderRadius: 9, border: `1px solid ${C.border}`, borderLeft: `3px solid ${C.green}`, padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.green, marginBottom: 10 }}>✅ WHAT v4 SHOULD HAVE</div>
          <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.9 }}>
            <strong style={{ color: C.text }}>All 27+ biomarkers</strong> organized by 8 clinical categories<br/><br/>
            <strong style={{ color: C.text }}>For EACH lab, 5 analytics:</strong><br/>
            1️⃣ <strong>Baseline:</strong> Pre-GTT value, reference range, % above/below normal<br/>
            2️⃣ <strong>Trend:</strong> Phase analysis with chart (improving / plateau / rebound / new baseline)<br/>
            3️⃣ <strong>What Changed:</strong> Delta from peak, medication changes at each inflection point<br/>
            4️⃣ <strong>AI Observations:</strong> Contextual clinical intelligence (is this muscle origin? steroid effect? GTT toxicity?)<br/>
            5️⃣ <strong>Anomalies:</strong> Statistical outliers with clinical context and severity<br/><br/>
            <strong style={{ color: C.text }}>GTT Safety Module:</strong><br/>
            — Hepatotoxicity checklist (ALT + GGT + Bili + Albumin + PT/INR)<br/>
            — Myocarditis checklist (Troponin + BNP + ECG + Echo)<br/>
            — TMA checklist (Troponin + PLT + LDH + C3/C4 + Haptoglobin)<br/>
            — Immune rejection (AAV DNA + T-cell + Anti-AAV Ab)<br/>
            — Steroid toxicity (DEXA + VitD + HbA1C + Lipids + Growth)<br/><br/>
            <strong style={{ color: C.text }}>Steroid dose overlay</strong> on every lab chart<br/><br/>
            <strong style={{ color: C.text }}>Cross-lab correlation</strong> (ALT rising + GGT stable = safe; ALT rising + GGT rising = danger)
          </div>
        </div>
      </div>

      {/* Missing biomarkers ranked by urgency */}
      {(['critical', 'high', 'medium'] as const).map(urgency => {
        const meta = {
          critical: { color: C.red,     bg: C.red    + '12', label: '🚨 Critical — Immediate safety risk' },
          high:     { color: C.orange,  bg: C.orange + '12', label: '⚠️ High Priority — Recommended for complete monitoring' },
          medium:   { color: C.textMid, bg: C.cardAlt,       label: '📋 Standard — Routine DMD monitoring guidelines' },
        }[urgency]
        const items = gaps.filter(g => g.urgency === urgency)
        if (!items.length) return null
        return (
          <div key={urgency} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', borderRadius: 6, background: meta.bg, border: `1px solid ${meta.color}25`, marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: meta.color, flex: 1 }}>{meta.label}</span>
              <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 3, background: meta.color + '22', color: meta.color, fontWeight: 700, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>{items.length} labs</span>
            </div>
            {items.map(gap => (
              <div key={gap.name} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: C.card, borderRadius: 7, padding: '8px 12px', border: `1px solid ${C.border}`, marginBottom: 4, fontFamily: font }}>
                <div style={{ minWidth: 120 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: meta.color }}>{gap.name}</div>
                  <div style={{ fontSize: 9, color: C.textDim, fontFamily: "'JetBrains Mono','Courier New',monospace", marginTop: 1 }}>{gap.unit} · Ref: {gap.ref}</div>
                </div>
                <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: meta.color + '15', color: meta.color, fontWeight: 600, whiteSpace: 'nowrap', marginTop: 1 }}>{gap.category}{gap.gtSpecific ? ' · GT' : ''}</span>
                <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.5, flex: 1 }}>{gap.why}</div>
                <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: C.cardAlt, color: C.textDim, fontWeight: 600, whiteSpace: 'nowrap', marginTop: 1 }}>❌ NOT TRACKED</span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ─── Lab Detail Panel ─────────────────────────────────────────────────────────

function LabDetailPanel({ lab, tiles, isGT, timeline, onClose }: {
  lab: LabDef; tiles: TileData[]; isGT: boolean
  timeline: ReturnType<typeof steroidTimeline>; onClose: () => void
}) {
  const rows = getBiomarkerHistory(lab.organKey, tiles, isGT)
  const row = rows.find(r => r.name === lab.name) ?? null

  const allVals = row ? [row.baseline, ...row.history, row.current].filter(v => v != null) as number[] : []
  const peak = allVals.length ? Math.max(...allVals) : null
  const nadir = allVals.length ? Math.min(...allVals) : null
  const pctChange = row?.baseline && row.current ? Math.round((row.current - row.baseline) / row.baseline * 100) : null

  const chartData = row ? [
    { month: 'Pre', val: row.baseline ?? null, dose: isGT ? 1.0 : 0.9 },
    ...HISTORY_MONTHS.map((m, i) => ({
      month: m, val: row.history[i] ?? null,
      dose: timeline[i]?.dose ?? (isGT ? 0.85 : 0.85),
    })),
    { month: 'Now', val: row.current ?? null, dose: timeline[timeline.length - 1]?.dose ?? 0.85 },
  ] : []

  const observations = genObservations(lab, row, isGT)
  const anomalies: string[] = []
  if (row?.current != null && row.baseline != null) {
    if (row.trend === 'up' && lab.uln && row.current > lab.uln) anomalies.push('⚠️ Above ULN with rising trend — escalate monitoring')
    if (isGT && row.trend === 'down' && lab.uln) anomalies.push('✓ Post-GT improvement pattern confirmed')
    if (row.current > (row.baseline ?? 0) * 1.5 && lab.uln) anomalies.push('⚠️ Rebound above pre-treatment baseline')
  }

  const accent = LAB_CATEGORIES.find(c => c.key === lab.organKey)?.color ?? C.blue

  return (
    <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${accent}40`, borderLeft: `3px solid ${accent}`, padding: '18px 20px', marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, color: C.text }}>
            🧪 {lab.name}
            <span style={{ marginLeft: 10, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: accent + '20', color: accent }}>
              Ref: {lab.ref} {lab.unit}
            </span>
          </div>
          <div style={{ fontSize: 11, color: C.textDim, marginTop: 4 }}>
            {lab.orgs.map(o => <span key={o} style={{ marginRight: 6, padding: '1px 5px', borderRadius: 3, background: C.blue + '15', color: C.blue, fontSize: 10 }}>📍 {o}</span>)}
            {lab.dims.map(d => (
              <span key={d} style={{ marginRight: 6, padding: '1px 5px', borderRadius: 3, background: (DIM_COLORS[d] ?? C.textDim) + '18', color: DIM_COLORS[d] ?? C.textDim, fontSize: 10, fontWeight: 600 }}>{d}</span>
            ))}
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 20 }}>×</button>
      </div>

      {/* KPI grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 14 }}>
        {[
          { label: 'Baseline', value: row?.baseline, color: C.textMid, note: 'Pre-treatment', unit: lab.unit },
          { label: 'Current',  value: row?.current,  color: row?.status === 'RED' ? C.red : row?.status === 'YELLOW' ? C.orange : C.green, note: pctChange != null ? `${pctChange > 0 ? '+' : ''}${pctChange}% from base` : '—', unit: lab.unit },
          { label: 'Peak',     value: peak,           color: peak != null && lab.uln && peak > lab.uln ? C.red : C.textMid, note: lab.uln ? `${peak != null ? (peak / lab.uln).toFixed(1) : '—'}× ULN` : '—', unit: lab.unit },
          { label: 'Nadir',    value: nadir,          color: C.green, note: 'Lowest observed', unit: lab.unit },
          { label: 'Datapoints', value: allVals.length, color: C.blue, note: 'Pre + 12mo + Now', unit: '' },
        ].map(kpi => (
          <div key={kpi.label} style={{ background: C.cardAlt, borderRadius: 8, padding: '10px 12px', textAlign: 'center', border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 9, color: C.textDim, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{kpi.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: kpi.color, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
              {kpi.value != null ? (typeof kpi.value === 'number' && kpi.value % 1 !== 0 ? kpi.value.toFixed(1) : kpi.value) : '—'}
            </div>
            {kpi.unit && <div style={{ fontSize: 9, color: C.textDim }}>{kpi.unit}</div>}
            <div style={{ fontSize: 9, color: kpi.color, marginTop: 2, fontWeight: 600 }}>{kpi.note}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>
            <span style={{ color: accent }}>── {lab.name} ({lab.unit})</span>
            <span style={{ color: C.purple, marginLeft: 12 }}>▬ Steroid dose</span>
            {lab.uln && <span style={{ color: C.orange, marginLeft: 10, fontWeight: 400 }}>· · ULN {lab.uln}</span>}
            <span style={{ color: C.textDim, fontWeight: 400, marginLeft: 10 }}>Pre → 12 months → Now</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={chartData} margin={{ top: 4, right: 50, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: C.textDim }} axisLine={false} tickLine={false} interval={2} />
              <YAxis yAxisId="left" tick={{ fontSize: 10, fill: accent }} axisLine={false} tickLine={false} width={50} />
              <YAxis yAxisId="right" orientation="right" domain={[0, 1.5]} tick={{ fontSize: 9, fill: C.purple }} axisLine={false} tickLine={false} tickFormatter={v => `${Math.round(v * 100)}%`} width={40} />
              <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 10 }}
                formatter={(v: number, name: string) => name === 'dose' ? [`${Math.round(v * 100)}%`, 'Steroid dose'] : [`${v} ${lab.unit}`, lab.name]} />
              {lab.uln != null && <ReferenceLine yAxisId="left" y={lab.uln} stroke={C.orange} strokeDasharray="4 2" strokeOpacity={0.7} label={{ value: `ULN ${lab.uln}`, fill: C.orange, fontSize: 9, position: 'insideTopLeft' }} />}
              {lab.lln != null && <ReferenceLine yAxisId="left" y={lab.lln} stroke={C.cyan} strokeDasharray="4 2" strokeOpacity={0.7} label={{ value: `LLN ${lab.lln}`, fill: C.cyan, fontSize: 9, position: 'insideBottomLeft' }} />}
              <Bar yAxisId="right" dataKey="dose" fill={C.purple + '20'} radius={[2, 2, 0, 0]} />
              <Line yAxisId="left" type="monotone" dataKey="val" stroke={accent} strokeWidth={2.5} dot={{ r: 3, fill: accent, stroke: C.bg, strokeWidth: 2 }} activeDot={{ r: 5 }} connectNulls name={lab.name} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Trend Analysis + What Changed */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.5px', color: C.textDim, marginBottom: 4, textTransform: 'uppercase' }}>TREND ANALYSIS</div>
          <div style={{ fontSize: 11, color: C.textMid, lineHeight: 1.7, padding: '8px 10px', background: C.cardAlt, borderRadius: 6 }}>
            {row ? (
              <>
                <strong style={{ color: C.text }}>Direction:</strong> {row.trend === 'down' ? '↓ Declining' : row.trend === 'up' ? '↑ Rising' : '→ Stable'}<br/>
                {row.baseline != null && row.current != null && (
                  <><strong style={{ color: C.text }}>Net change:</strong> {Math.abs(Math.round((row.current - row.baseline) / row.baseline * 100))}% {row.current < row.baseline ? 'improvement' : 'increase'} vs baseline<br/></>
                )}
                <strong style={{ color: C.text }}>Pattern:</strong> {row.trend === 'down' && lab.uln ? 'Recovery trajectory post-treatment' : row.trend === 'up' ? 'Escalating — monitor closely' : 'Stable plateau — new baseline'}<br/>
                {isGT && <><strong style={{ color: C.text }}>GTT context:</strong> Expected post-infusion monitoring window</>}
              </>
            ) : 'No trend data available for this period.'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.5px', color: C.textDim, marginBottom: 4, textTransform: 'uppercase' }}>WHAT CHANGED</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {row?.baseline != null && row.current != null && (
              <div style={{ padding: '5px 8px', borderRadius: 5, background: row.current < row.baseline ? C.green + '15' : C.orange + '15', fontSize: 11, display: 'flex', gap: 6 }}>
                <span style={{ color: row.current < row.baseline ? C.green : C.orange }}>{row.current < row.baseline ? '▼' : '▲'} {Math.abs(Math.round((row.current - row.baseline) / row.baseline * 100))}%</span>
                <span style={{ color: C.textMid }}>Peak to current ({row.baseline}→{row.current})</span>
              </div>
            )}
            {pctChange != null && (
              <div style={{ padding: '5px 8px', borderRadius: 5, background: C.blue + '12', fontSize: 11, display: 'flex', gap: 6 }}>
                <span style={{ color: C.blue }}>○ trend</span>
                <span style={{ color: C.textMid }}>{row?.trend === 'down' ? 'Downward trajectory' : row?.trend === 'up' ? 'Upward trajectory' : 'Stable'} over 12 months</span>
              </div>
            )}
            {isGT && (
              <div style={{ padding: '5px 8px', borderRadius: 5, background: C.purple + '12', fontSize: 11, display: 'flex', gap: 6 }}>
                <span style={{ color: C.purple }}>○ GTT</span>
                <span style={{ color: C.textMid }}>Post gene therapy monitoring active</span>
              </div>
            )}
            {!row?.baseline && !row?.current && (
              <div style={{ padding: '5px 8px', borderRadius: 5, background: C.cardAlt, fontSize: 11, color: C.textDim }}>No change data available</div>
            )}
          </div>
        </div>
      </div>

      {/* AI Observations */}
      <div style={{ background: C.purple + '08', border: `1px solid ${C.purple}25`, borderLeft: `3px solid ${C.purple}`, borderRadius: 8, padding: '10px 14px', marginBottom: anomalies.length ? 10 : 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.purple, marginBottom: 6 }}>🤖 AI OBSERVATIONS</div>
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          {observations.map((obs, i) => <li key={i} style={{ fontSize: 12, color: C.text, marginBottom: 4, lineHeight: 1.5 }}>{obs}</li>)}
        </ol>
      </div>

      {anomalies.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {anomalies.map((a, i) => (
            <span key={i} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 5, background: a.startsWith('✓') ? C.green + '18' : C.orange + '20', color: a.startsWith('✓') ? C.green : C.orange, fontWeight: 600 }}>{a}</span>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LabAnalytics() {
  const { id: idStr } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const urlPatientId = idStr && !isNaN(parseInt(idStr)) ? parseInt(idStr) : null
  const [localPatientId, setLocalPatientId] = useState<number | null>(null)
  const patientId = urlPatientId ?? localPatientId

  const { data: patients = [] } = usePatients()
  const { data: patient, isLoading } = usePatient(patientId)
  const { data: tiles = [] } = useTiles(patientId, '3M')
  const { data: motor } = useMotorFunction(patientId)

  const isGT = patient?.cohort?.toLowerCase().includes('gene') ?? false
  const nsaa = motor?.latest_nsaa ?? null
  const timeline = tiles.length ? steroidTimeline(tiles, nsaa, isGT) : []

  const [activeTab, setActiveTab] = useState<LabTab>('labs')
  const [expandedCat, setExpandedCat] = useState<string>('liver')
  const [selectedLab, setSelectedLab] = useState<{ catKey: string; labName: string } | null>(null)
  const [labviewLab, setLabviewLab] = useState<{ catKey: string; labName: string } | null>({ catKey: 'liver', labName: 'ALT' })

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  // Pre-compute all histories for summary counts
  const allHistories = new Map<string, BiomarkerHistoryRow>()
  if (tiles.length) {
    const organs: OrganKey[] = ['muscle', 'liver', 'heart', 'bone', 'kidney', 'blood', 'endocrine', 'immune']
    organs.forEach(org => getBiomarkerHistory(org, tiles, isGT).forEach(r => allHistories.set(r.name, r)))
  }

  let normalCount = 0, elevatedCount = 0, missingCount = 0, gtCount = 0
  LAB_CATEGORIES.forEach(cat => cat.labs.forEach(lab => {
    const st = getLabStatus(lab, allHistories.get(lab.name) ?? null)
    if (st === 'normal') normalCount++
    else if (st === 'elevated') elevatedCount++
    else if (st === 'gtOnly') gtCount++
    else missingCount++
  }))

  const selectedLabDef = selectedLab
    ? LAB_CATEGORIES.find(c => c.key === selectedLab.catKey)?.labs.find(l => l.name === selectedLab.labName) ?? null
    : null

  const labviewLabDef = labviewLab
    ? LAB_CATEGORIES.find(c => c.key === labviewLab.catKey)?.labs.find(l => l.name === labviewLab.labName) ?? null
    : null

  const TABS: { id: LabTab; label: string; icon: string }[] = [
    { id: 'labs',    label: 'Biomarker Categories (27+ Labs)', icon: '🧬' },
    { id: 'labview', label: 'Individual Lab Analytics',        icon: '📊' },
    { id: 'safety',  label: 'GTT Safety Module',               icon: '🛡️' },
    { id: 'gaps',    label: "What's Missing Today",            icon: '📋' },
  ]

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>Lab Analytics</div>
          <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>35+ biomarkers · 8 organ categories · Click any lab → baseline, trend, KPIs, AI observations</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select value={patientId ?? ''} onChange={e => {
            const v = parseInt(e.target.value)
            if (!isNaN(v)) { if (urlPatientId) navigate(`/patients/${v}/labs`); else setLocalPatientId(v) }
          }} style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${C.border}`, background: C.cardAlt, color: patientId ? C.text : C.textDim, fontSize: 13, fontFamily: font, minWidth: 200, outline: 'none' }}>
            <option value="">— Select a patient —</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} {p.cohort?.toLowerCase().includes('gene') ? '(GT)' : ''}</option>)}
          </select>
          {patientId !== null && (
            <button onClick={() => navigate(`/patients/${patientId}`)} style={{ padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.border}`, background: C.cardAlt, color: C.textMid, fontSize: 12, cursor: 'pointer', fontFamily: font, display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
              Command Center
            </button>
          )}
        </div>
      </div>

      {/* ── Summary stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 14 }}>
        {[
          { label: 'Normal',     count: normalCount,   color: C.green,   desc: 'Within reference range' },
          { label: 'Elevated',   count: elevatedCount, color: C.orange,  desc: 'Outside reference range' },
          { label: 'Missing',    count: missingCount,  color: C.textDim, desc: 'No data available' },
          { label: 'GT-Specific',count: gtCount,       color: C.cyan,    desc: 'Gene therapy labs' },
        ].map(s => (
          <div key={s.label} style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '12px 16px', borderLeft: `3px solid ${s.color}` }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
              {isLoading && patientId !== null ? '…' : s.count}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{s.label}</div>
            <div style={{ fontSize: 10, color: C.textDim }}>{s.desc}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 3, marginBottom: 14, background: C.cardAlt, borderRadius: 8, padding: 4, flexWrap: 'wrap' }}>
        {TABS.map(tab => {
          const tabColor = tab.id === 'safety' ? C.red : tab.id === 'gaps' ? C.orange : tab.id === 'labview' ? C.green : C.blue
          const tabBg   = tab.id === 'safety' ? C.red + '18' : tab.id === 'gaps' ? C.orange + '18' : tab.id === 'labview' ? C.green + '15' : C.blueBg
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              flex: '1 1 auto', padding: '7px 12px', borderRadius: 6, border: 'none',
              background: activeTab === tab.id ? tabBg : 'transparent',
              color: activeTab === tab.id ? tabColor : C.textDim,
              fontSize: 12, fontWeight: activeTab === tab.id ? 700 : 400,
              cursor: 'pointer', fontFamily: font, transition: 'all 0.15s',
              borderBottom: activeTab === tab.id ? `2px solid ${tabColor}` : '2px solid transparent',
              whiteSpace: 'nowrap',
            }}>
              {tab.icon} {tab.label}
              {tab.id === 'gaps' && <span style={{ marginLeft: 5, fontSize: 9, padding: '1px 5px', borderRadius: 3, background: C.orange + '25', color: C.orange, fontWeight: 700 }}>{DATA_GAPS.filter(g => isGT || !g.gtSpecific).length}</span>}
            </button>
          )
        })}
      </div>

      {/* ── No patient placeholder ── */}
      {patientId === null && (
        <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: '40px 20px', textAlign: 'center', color: C.textDim }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🧪</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>Select a patient to view lab analytics</div>
          <div style={{ fontSize: 12 }}>Use the patient selector above to load biomarker data, safety monitoring, and gap analysis.</div>
        </div>
      )}

      {/* ── Tab: Biomarker Categories ── */}
      {patientId !== null && activeTab === 'labs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {LAB_CATEGORIES.map(cat => {
            const isOpen = expandedCat === cat.key
            const catStats = cat.labs.reduce(
              (acc, lab) => {
                const st = getLabStatus(lab, allHistories.get(lab.name) ?? null)
                if (st === 'elevated') acc.elevated++
                else if (st === 'normal') acc.normal++
                else if (st === 'missing') acc.missing++
                else if (st === 'gtOnly') acc.gtOnly++
                return acc
              },
              { elevated: 0, normal: 0, missing: 0, gtOnly: 0 }
            )
            const summaryParts: string[] = []
            if (catStats.elevated > 0) summaryParts.push(`${catStats.elevated} elevated`)
            if (catStats.normal > 0) summaryParts.push(`${catStats.normal} normal`)
            if (catStats.missing > 0) summaryParts.push(`${catStats.missing} missing`)
            if (catStats.gtOnly > 0) summaryParts.push(`${catStats.gtOnly} GT-only`)
            const summaryText = summaryParts.join(' · ')
            const summaryColor = catStats.elevated > 0 ? C.orange : catStats.missing === cat.labs.length ? C.textDim : C.green
            return (
              <div key={cat.key} style={{ background: C.card, borderRadius: 10, border: `1px solid ${isOpen ? cat.color + '50' : C.border}`, overflow: 'hidden', transition: 'border-color 0.15s' }}>
                <div onClick={() => setExpandedCat(isOpen ? '' : cat.key)} style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: isOpen ? cat.color + '10' : 'transparent', transition: 'background 0.15s' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: isOpen ? cat.color : C.text }}>{cat.label}</div>
                    {summaryText && (
                      <div style={{ fontSize: 11, color: summaryColor, marginTop: 2, fontWeight: catStats.elevated > 0 ? 600 : 400 }}>
                        {catStats.elevated > 0 ? '⚠ ' : catStats.normal === cat.labs.length ? '✓ ' : ''}{summaryText}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: cat.color + '20', color: cat.color, fontWeight: 600, whiteSpace: 'nowrap' }}>{cat.labs.length} labs</span>
                  <div style={{ fontSize: 12, color: C.textDim, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>▾</div>
                </div>

                {isOpen && (
                  <div style={{ padding: '4px 10px 10px' }}>
                    {cat.labs.map(lab => {
                      const row = allHistories.get(lab.name) ?? null
                      const st = getLabStatus(lab, row)
                      const sm = STATUS_META[st]
                      const isSelected = selectedLab?.catKey === cat.key && selectedLab?.labName === lab.name

                      return (
                        <div key={lab.name}>
                          <div
                            onClick={() => setSelectedLab(isSelected ? null : { catKey: cat.key, labName: lab.name })}
                            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 7, marginBottom: 3, background: isSelected ? cat.color + '15' : C.cardAlt, border: `1px solid ${isSelected ? cat.color + '60' : C.border}`, cursor: 'pointer', transition: 'all 0.12s' }}
                            onMouseEnter={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.background = cat.color + '0d'; (e.currentTarget as HTMLElement).style.borderColor = cat.color + '40' } }}
                            onMouseLeave={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.background = C.cardAlt; (e.currentTarget as HTMLElement).style.borderColor = C.border } }}
                          >
                            <div style={{ minWidth: 130 }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: isSelected ? cat.color : C.text }}>{lab.name}</span>
                              <span style={{ fontSize: 10, color: C.textDim, marginLeft: 5 }}>{lab.unit}</span>
                            </div>
                            <div style={{ fontSize: 11, color: C.textDim, minWidth: 80, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>{lab.ref}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, flex: 1 }}>
                              {lab.orgs.map(o => <span key={o} style={{ fontSize: 9, padding: '1px 4px', borderRadius: 3, background: C.blue + '15', color: C.blue }}>📍 {o}</span>)}
                              {lab.dims.map(d => <span key={d} style={{ fontSize: 9, padding: '1px 4px', borderRadius: 3, background: (DIM_COLORS[d] ?? C.textDim) + '15', color: DIM_COLORS[d] ?? C.textDim, fontWeight: 600 }}>{d}</span>)}
                            </div>
                            {row?.current != null && <span style={{ fontSize: 12, fontWeight: 700, color: sm.color, fontFamily: "'JetBrains Mono','Courier New',monospace", minWidth: 60, textAlign: 'right' }}>{row.current % 1 === 0 ? row.current : row.current.toFixed(1)}</span>}
                            <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, minWidth: 75, textAlign: 'center', background: sm.bg, color: sm.color, fontWeight: 600, whiteSpace: 'nowrap' }}>{sm.label}</span>
                            <div style={{ fontSize: 14, fontWeight: 700, minWidth: 20, textAlign: 'center', color: row?.trend === 'down' && lab.uln ? C.green : row?.trend === 'up' && lab.uln ? C.red : C.textDim }}>
                              {row?.trend === 'up' ? '↑' : row?.trend === 'down' ? '↓' : '→'}
                            </div>
                            <span style={{ fontSize: 10, color: isSelected ? cat.color : C.textDim }}>{isSelected ? '▲' : '▼'}</span>
                          </div>
                          <div style={{
                            fontSize: 11, color: C.textDim, lineHeight: 1.55,
                            padding: '4px 10px 6px 12px',
                            borderLeft: `2px solid ${cat.color}30`,
                            marginBottom: 4, marginLeft: 2,
                          }}>
                            {getLabNote(lab, row, isGT)}
                          </div>
                          {isSelected && selectedLabDef && (
                            <LabDetailPanel lab={selectedLabDef} tiles={tiles} isGT={isGT} timeline={timeline} onClose={() => setSelectedLab(null)} />
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Tab: Individual Lab Analytics ── */}
      {patientId !== null && activeTab === 'labview' && (
        <div>
          <div style={{
            background: C.cardAlt, borderRadius: 8, padding: '10px 14px', marginBottom: 14,
            border: `1px solid ${C.border}`, fontSize: 12, color: C.textMid,
          }}>
            <span style={{ fontWeight: 700, color: C.green }}>Every Lab Gets 5 Analytics: </span>
            Baseline → Trend → Change → Observations → Anomalies.
            Click any biomarker below to drill into its full analytics breakdown.
          </div>

          {/* Lab picker — all labs as clickable chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {LAB_CATEGORIES.flatMap(cat => cat.labs.map(lab => {
              const row = allHistories.get(lab.name) ?? null
              const st = getLabStatus(lab, row)
              const sm = STATUS_META[st]
              const isActive = labviewLab?.catKey === cat.key && labviewLab?.labName === lab.name
              return (
                <button key={`${cat.key}-${lab.name}`}
                  onClick={() => setLabviewLab({ catKey: cat.key, labName: lab.name })}
                  style={{
                    padding: '5px 12px', borderRadius: 6, border: `1px solid ${isActive ? cat.color : C.border}`,
                    background: isActive ? cat.color + '18' : C.card, color: isActive ? cat.color : C.textMid,
                    fontSize: 12, fontWeight: isActive ? 700 : 400, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 5, transition: 'all 0.12s',
                  }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: sm.color, display: 'inline-block', flexShrink: 0 }} />
                  {lab.name}
                </button>
              )
            }))}
          </div>

          {/* Detail panel for selected lab */}
          {labviewLabDef && (
            <LabDetailPanel
              lab={labviewLabDef}
              tiles={tiles}
              isGT={isGT}
              timeline={timeline}
              onClose={() => setLabviewLab(null)}
            />
          )}
          {!labviewLabDef && (
            <div style={{ textAlign: 'center', padding: '30px', color: C.textDim, fontSize: 13 }}>
              Select a biomarker above to view its individual analytics
            </div>
          )}
        </div>
      )}

      {/* ── Tab: GTT Safety Monitor ── */}
      {patientId !== null && activeTab === 'safety' && <GttSafetyModule tiles={tiles} isGT={isGT} />}

      {/* ── Tab: What's Missing Today ── */}
      {activeTab === 'gaps' && <WhatssMissingPanel isGT={isGT} />}
    </div>
  )
}
