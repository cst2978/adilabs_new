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

type BITab = 'intel' | 'safety'

interface BILabDef {
  name: string; unit: string; ref: string; uln: number | null; lln: number | null
  organKey: OrganKey; organs: string[]; dims: string[]
}

// ─── Lab catalog ──────────────────────────────────────────────────────────────

const BI_LABS: BILabDef[] = [
  { name: 'ALT',         unit: 'U/L',     ref: '<56',       uln: 56,   lln: null, organKey: 'liver',    organs: ['Liver', 'Muscle'],      dims: ['Safety', 'Response', 'Risk'] },
  { name: 'AST',         unit: 'U/L',     ref: '<40',       uln: 40,   lln: null, organKey: 'liver',    organs: ['Liver', 'Muscle'],      dims: ['Safety', 'Response'] },
  { name: 'GGT',         unit: 'U/L',     ref: '<61',       uln: 61,   lln: null, organKey: 'liver',    organs: ['Liver'],                dims: ['Safety', 'Differentiator'] },
  { name: 'Bilirubin',   unit: 'mg/dL',   ref: '<1.2',      uln: 1.2,  lln: null, organKey: 'liver',    organs: ['Liver'],                dims: ['Safety', 'Risk'] },
  { name: 'Troponin',    unit: 'ng/L',    ref: '<34',       uln: 34,   lln: null, organKey: 'heart',    organs: ['Cardiac', 'Immune'],    dims: ['Safety', 'Risk'] },
  { name: 'BNP',         unit: 'pg/mL',   ref: '<100',      uln: 100,  lln: null, organKey: 'heart',    organs: ['Cardiac'],              dims: ['Progression', 'Safety'] },
  { name: 'CK',          unit: 'U/L',     ref: '<200',      uln: 200,  lln: null, organKey: 'muscle',   organs: ['Muscle', 'Cardiac'],    dims: ['Progression', 'Response'] },
  { name: 'Platelets',   unit: 'K/uL',    ref: '150–400',   uln: 400,  lln: 150,  organKey: 'blood',    organs: ['Heme'],                 dims: ['Risk', 'Safety'] },
  { name: 'Vit D',       unit: 'ng/mL',   ref: '>30',       uln: null, lln: 30,   organKey: 'bone',     organs: ['Bone'],                 dims: ['Meds', 'Risk'] },
  { name: 'HbA1c',       unit: '%',       ref: '<5.7',      uln: 5.7,  lln: null, organKey: 'endocrine',organs: ['Endocrine'],            dims: ['Meds', 'Risk'] },
  { name: 'Glucose',     unit: 'mg/dL',   ref: '70–100',    uln: 100,  lln: 70,   organKey: 'endocrine',organs: ['Endocrine'],            dims: ['Meds', 'Safety'] },
  { name: 'BUN',         unit: 'mg/dL',   ref: '7–20',      uln: 20,   lln: 7,    organKey: 'kidney',   organs: ['Kidney'],               dims: ['Safety', 'Meds'] },
  { name: 'Lactic Acid', unit: 'mmol/L',  ref: '0.5–2.2',   uln: 2.2,  lln: 0.5,  organKey: 'muscle',   organs: ['Muscle'],               dims: ['Progression', 'Risk'] },
  { name: 'Albumin',     unit: 'g/dL',    ref: '>3.5',      uln: null, lln: 3.5,  organKey: 'liver',    organs: ['Liver', 'Kidney'],      dims: ['Progression', 'Risk'] },
]

// "Cystatin C" is not in standard labVal names as 'Cystatin C' — it is 'Cystatin C' in organScores. Keeping 13 labs as above.

// ─── Dimension colors ─────────────────────────────────────────────────────────

const DIM_COLORS: Record<string, string> = {
  Safety: C.red, Response: C.green, Progression: C.blue,
  Meds: C.purple, Risk: C.orange, Differentiator: C.cyan,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtVal(v: number | null, decimals = 1): string {
  if (v == null) return '—'
  return v % 1 === 0 ? String(v) : v.toFixed(decimals)
}

function chipStatusColor(row: BiomarkerHistoryRow | null): string {
  if (!row || row.current == null) return C.textDim
  if (row.status === 'RED') return C.red
  if (row.status === 'YELLOW') return C.orange
  return C.green
}

// ─── AI Observations ──────────────────────────────────────────────────────────

function genBIObservations(
  lab: BILabDef,
  row: BiomarkerHistoryRow | null,
  isGT: boolean,
  allRows: Map<string, BiomarkerHistoryRow>,
): string[] {
  if (!row || row.current == null) return ['No recent data available for this biomarker.']
  const obs: string[] = []

  // 1. Current vs ULN / LLN
  if (lab.uln != null && row.current > lab.uln * 3) {
    obs.push(`CRITICAL: ${lab.name} at ${fmtVal(row.current)} ${lab.unit} is ${(row.current / lab.uln).toFixed(1)}× ULN — significant hepatic/organ stress, immediate action required.`)
  } else if (lab.uln != null && row.current > lab.uln * 1.5) {
    obs.push(`${lab.name} at ${fmtVal(row.current)} ${lab.unit} is ${(row.current / lab.uln).toFixed(1)}× ULN — elevated above normal range; continue close monitoring.`)
  } else if (lab.uln != null && row.current > lab.uln) {
    obs.push(`${lab.name} mildly elevated at ${fmtVal(row.current)} ${lab.unit} (ULN ${lab.uln}) — borderline; trending context important.`)
  } else if (lab.lln != null && row.current < lab.lln) {
    obs.push(`${lab.name} below lower limit at ${fmtVal(row.current)} ${lab.unit} (LLN ${lab.lln}) — supplementation or intervention may be warranted.`)
  } else {
    obs.push(`${lab.name} within normal range at ${fmtVal(row.current)} ${lab.unit}${lab.uln ? ` (ULN ${lab.uln})` : lab.lln ? ` (LLN ${lab.lln})` : ''}.`)
  }

  // 2. Trend
  if (row.trend === 'down' && lab.uln != null) {
    obs.push(isGT
      ? `Declining trend is consistent with post-gene-therapy response — transaminase reduction typically follows gene expression onset.`
      : `Downward trend over 12 months suggests improving hepatic or organ status.`)
  } else if (row.trend === 'up' && lab.uln != null) {
    obs.push(`Rising trend detected over the observation window — consider dose adjustment or referral if trajectory continues.`)
  } else if (row.trend === 'up' && lab.lln != null) {
    obs.push(`Values are declining (lower is worse for ${lab.name}) — ensure supplementation is adequate.`)
  } else {
    obs.push(`Stable trajectory over the 12-month observation window.`)
  }

  // 3. Baseline change
  if (row.baseline != null && row.current != null) {
    const pct = Math.round((row.current - row.baseline) / row.baseline * 100)
    obs.push(`${Math.abs(pct)}% ${pct < 0 ? 'decrease' : 'increase'} from pre-treatment baseline (${fmtVal(row.baseline)} ${lab.unit} → ${fmtVal(row.current)} ${lab.unit}).`)
  }

  // 4. Cross-biomarker clinical observations
  if (lab.name === 'ALT') {
    const ggtRow = allRows.get('GGT')
    const ggt = ggtRow?.current
    if (ggt != null && row.current > (lab.uln ?? 56) && ggt <= 61) {
      obs.push(`GGT normal (${fmtVal(ggt)} U/L) while ALT elevated — pattern suggests immune-mediated hepatotoxicity, not cholestatic injury. Better prognosis; likely steroid-responsive.`)
    } else if (ggt != null && row.current > (lab.uln ?? 56) && ggt > 61) {
      obs.push(`Both ALT and GGT elevated — cholestatic pattern (drug-induced or biliary). Higher risk than isolated ALT rise; investigate etiology.`)
    }
    const astRow = allRows.get('AST')
    if (astRow?.current != null && row.current > (lab.uln ?? 56) && astRow.current > 40) {
      obs.push(`Concurrent AST elevation (${fmtVal(astRow.current)} U/L) with ALT — cross-organ signal; muscle vs hepatic origin must be differentiated using GGT and CK.`)
    }
  }

  if (lab.name === 'Troponin') {
    const pltsRow = allRows.get('Platelets')
    const plts = pltsRow?.current
    if (row.current != null && row.current > 34 && plts != null && plts < 150) {
      obs.push(`Troponin elevation with thrombocytopenia (Platelets ${fmtVal(plts)} K/uL) — TMA triad partially present; urgent LDH and complement levels required.`)
    } else if (row.current != null && row.current > 34 && plts != null && plts >= 150) {
      obs.push(`Isolated troponin elevation with normal platelets — isolated myocarditis pattern (not TMA); echo and ECG recommended.`)
    }
  }

  if (lab.name === 'CK') {
    const altRow = allRows.get('ALT')
    const ggtRow = allRows.get('GGT')
    if (altRow?.current != null && row.current > 200 && altRow.current > 56 && (ggtRow?.current ?? 0) <= 61) {
      obs.push(`CK markedly elevated alongside ALT — ALT may be muscle-origin (not hepatic) given normal GGT. Avoid unnecessary hepatotoxicity intervention.`)
    }
    if (isGT && row.trend === 'down') {
      obs.push(`CK decline post-GT infusion consistent with restored dystrophin expression reducing ongoing muscle fiber breakdown.`)
    }
  }

  if (lab.name === 'Vit D' && row.current != null && lab.lln != null && row.current < lab.lln) {
    obs.push(`Vitamin D deficiency in context of chronic corticosteroid use accelerates bone mineral density loss — bisphosphonate and supplementation protocol review recommended.`)
  }

  if (lab.name === 'HbA1c' && row.current != null && lab.uln != null && row.current > lab.uln) {
    obs.push(`Pre-diabetic HbA1c range — steroid-induced insulin resistance in 20–30% of DMD patients. Consider endocrine referral if HbA1c exceeds 6.5%.`)
  }

  return obs
}

// ─── Anomaly badge computation ────────────────────────────────────────────────

function getAnomalies(lab: BILabDef, row: BiomarkerHistoryRow | null): string[] {
  if (!row) return []
  const badges: string[] = []
  const allVals = [row.baseline, ...row.history, row.current].filter(v => v != null) as number[]

  if (lab.uln != null) {
    allVals.forEach((val, idx) => {
      if (val > lab.uln! * 3) {
        const monthLabel = idx === 0 ? 'Pre-treatment' : idx === allVals.length - 1 ? 'Current' : HISTORY_MONTHS[idx - 1] ?? `Month ${idx}`
        badges.push(`CRITICAL: ${lab.name} reached ${fmtVal(val)} ${lab.unit} (${(val / lab.uln!).toFixed(1)}× ULN) at ${monthLabel}`)
      }
    })
    if (row.current != null && row.current > lab.uln && !badges.some(b => b.startsWith('CRITICAL'))) {
      badges.push(`Elevated: ${lab.name} above reference range (${fmtVal(row.current)} / ULN ${lab.uln})`)
    }
  }

  const nullCount = row.history.filter(v => v == null).length
  if (nullCount > 0) {
    badges.push(`${nullCount} monitoring gap${nullCount > 1 ? 's' : ''} detected in 12-month history`)
  }

  if (row.trend === 'up' && lab.uln != null && row.current != null && row.current > lab.uln) {
    badges.push(`Rising trend above ULN — escalate monitoring frequency`)
  }

  return badges
}

// ─── CheckRow (safety panel row) ─────────────────────────────────────────────

type CheckStatus = 'ok' | 'watch' | 'alert' | 'emergency' | 'gap' | 'unknown'

function CheckRow({ label, value, unit, status, note, isGap }: {
  label: string; value: number | null; unit: string
  status: CheckStatus; note?: string; isGap?: boolean
}) {
  const cfg: Record<CheckStatus, { color: string; bg: string; badge: string }> = {
    ok:        { color: C.green,   bg: C.green   + '15', badge: 'NORMAL' },
    watch:     { color: C.orange,  bg: C.orange  + '15', badge: 'WATCH' },
    alert:     { color: C.red,     bg: C.red     + '18', badge: 'ALERT' },
    emergency: { color: C.red,     bg: C.red     + '35', badge: 'EMERGENCY' },
    gap:       { color: C.textDim, bg: C.cardAlt,        badge: 'DATA GAP' },
    unknown:   { color: C.cyan,    bg: C.cyan    + '15', badge: 'UNKNOWN' },
  }
  const c = cfg[status]
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '6px 10px', borderRadius: 6, background: c.bg,
      marginBottom: 4, border: `1px solid ${c.color}20`,
    }}>
      <div>
        <span style={{ fontSize: 12, fontWeight: 600, color: isGap ? C.textDim : C.text, fontStyle: isGap ? 'italic' : 'normal' }}>{label}</span>
        {note && <span style={{ fontSize: 10, color: C.textDim, marginLeft: 6 }}>{note}</span>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {value != null && (
          <span style={{ fontSize: 13, fontWeight: 700, color: c.color, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
            {fmtVal(value)} {unit}
          </span>
        )}
        <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 3, background: c.color + '25', color: c.color, fontWeight: 700 }}>
          {c.badge}
        </span>
      </div>
    </div>
  )
}

// ─── Safety Card wrapper ──────────────────────────────────────────────────────

function SafetyCard({ title, borderColor, statusLabel, statusColor, children, note }: {
  title: string; borderColor: string; statusLabel: string; statusColor: string
  children: React.ReactNode; note?: string
}) {
  return (
    <div style={{
      background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
      borderLeft: `3px solid ${borderColor}`, marginBottom: 12, overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px', background: borderColor + '0c',
        borderBottom: `1px solid ${C.border}`,
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{title}</div>
        <span style={{ fontSize: 10, padding: '2px 9px', borderRadius: 4, background: statusColor + '25', color: statusColor, fontWeight: 700 }}>
          {statusLabel}
        </span>
      </div>
      <div style={{ padding: '10px 12px' }}>
        {children}
        {note && (
          <div style={{
            marginTop: 8, padding: '7px 10px', borderRadius: 6,
            background: C.purple + '0c', border: `1px solid ${C.purple}20`,
            borderLeft: `2px solid ${C.purple}`,
            fontSize: 11, color: C.textMid, lineHeight: 1.5,
          }}>
            <span style={{ color: C.purple, fontWeight: 700 }}>Assessment: </span>{note}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Lab Detail Panel ─────────────────────────────────────────────────────────

function LabDetailPanel({
  lab, tiles, isGT,
  timeline: stTimeline,
  allRows,
  onClose,
  font,
}: {
  lab: BILabDef; tiles: TileData[]; isGT: boolean
  timeline: ReturnType<typeof steroidTimeline>
  allRows: Map<string, BiomarkerHistoryRow>
  onClose: () => void
  font: string
}) {
  const rows = getBiomarkerHistory(lab.organKey, tiles, isGT)
  const row = rows.find(r => r.name === lab.name) ?? null

  const allVals = row
    ? [row.baseline, ...row.history, row.current].filter(v => v != null) as number[]
    : []
  const peak   = allVals.length ? Math.max(...allVals) : null
  const pctFromPeak = peak != null && row?.current != null && peak > 0
    ? Math.round((row.current - peak) / peak * 100)
    : null

  const chartData = row
    ? [
        { month: 'Pre',  val: row.baseline ?? null, dose: isGT ? 1.0 : 0.9 },
        ...HISTORY_MONTHS.map((m, i) => ({
          month: m,
          val: row.history[i] ?? null,
          dose: stTimeline[i]?.dose ?? 0.85,
        })),
        { month: 'Now',  val: row.current ?? null,  dose: stTimeline[stTimeline.length - 1]?.dose ?? 0.85 },
      ]
    : []

  const observations = genBIObservations(lab, row, isGT, allRows)
  const anomalies = getAnomalies(lab, row)

  const accent = lab.organKey === 'liver' ? C.orange
    : lab.organKey === 'heart' ? C.red
    : lab.organKey === 'muscle' ? C.blue
    : lab.organKey === 'bone' ? C.cyan
    : lab.organKey === 'endocrine' ? C.purple
    : lab.organKey === 'kidney' ? C.green
    : lab.organKey === 'blood' ? '#c0392b'
    : C.blue

  const kpiCards = [
    {
      label: 'Baseline',
      value: row?.baseline != null ? fmtVal(row.baseline) : '—',
      sub: 'Pre-treatment',
      color: C.textMid,
    },
    {
      label: 'Current',
      value: row?.current != null ? fmtVal(row.current) : '—',
      sub: row?.baseline && row?.current
        ? `${Math.round((row.current - row.baseline) / row.baseline * 100) > 0 ? '+' : ''}${Math.round((row.current - row.baseline) / row.baseline * 100)}% from base`
        : '—',
      color: row?.status === 'RED' ? C.red : row?.status === 'YELLOW' ? C.orange : C.green,
    },
    {
      label: 'Peak',
      value: peak != null ? fmtVal(peak) : '—',
      sub: lab.uln != null && peak != null ? `${(peak / lab.uln).toFixed(1)}× ULN` : '—',
      color: peak != null && lab.uln != null && peak > lab.uln ? C.red : C.textMid,
    },
    {
      label: 'Change from Peak',
      value: pctFromPeak != null ? `${pctFromPeak}%` : '—',
      sub: pctFromPeak != null ? (pctFromPeak < 0 ? 'Improving from peak' : 'Above nadir') : '—',
      color: pctFromPeak != null ? (pctFromPeak < 0 ? C.green : C.orange) : C.textDim,
    },
  ]

  return (
    <div style={{
      background: C.card, borderRadius: 12,
      border: `1px solid ${accent}40`, borderLeft: `3px solid ${accent}`,
      padding: '18px 20px',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 6 }}>
            {lab.name}
            <span style={{
              marginLeft: 10, fontSize: 11, fontWeight: 600,
              padding: '2px 9px', borderRadius: 4,
              background: accent + '20', color: accent,
            }}>
              Ref: {lab.ref} {lab.unit}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {lab.organs.map(o => (
              <span key={o} style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: C.blue + '18', color: C.blue, fontWeight: 600 }}>
                {o}
              </span>
            ))}
            {lab.dims.map(d => (
              <span key={d} style={{
                fontSize: 9, padding: '2px 6px', borderRadius: 3,
                background: (DIM_COLORS[d] ?? C.textDim) + '18',
                color: DIM_COLORS[d] ?? C.textDim, fontWeight: 700,
              }}>
                {d}
              </span>
            ))}
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 20, padding: '0 4px', fontFamily: font }}>
          ×
        </button>
      </div>

      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
        {kpiCards.map(kpi => (
          <div key={kpi.label} style={{
            background: C.cardAlt, borderRadius: 8, padding: '10px 12px',
            textAlign: 'center', border: `1px solid ${C.border}`,
          }}>
            <div style={{ fontSize: 9, color: C.textDim, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: kpi.color, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
              {kpi.value}
            </div>
            <div style={{ fontSize: 9, color: C.textDim, marginTop: 1 }}>{lab.unit || ''}</div>
            <div style={{ fontSize: 9, color: kpi.color, marginTop: 3, fontWeight: 600 }}>{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Trend chart */}
      {chartData.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.textMid, marginBottom: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ color: accent }}>── {lab.name} ({lab.unit})</span>
            <span style={{ color: C.purple }}>▬ Steroid dose</span>
            {lab.uln != null && <span style={{ color: C.orange, fontWeight: 400 }}>· · ULN {lab.uln}</span>}
            {lab.lln != null && <span style={{ color: C.cyan, fontWeight: 400 }}>· · LLN {lab.lln}</span>}
          </div>
          <ResponsiveContainer width="100%" height={170}>
            <ComposedChart data={chartData} margin={{ top: 4, right: 50, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} interval={2} />
              <YAxis yAxisId="left" tick={{ fontSize: 9, fill: accent }} axisLine={false} tickLine={false} width={48} />
              <YAxis
                yAxisId="right" orientation="right" domain={[0, 1.5]}
                tick={{ fontSize: 9, fill: C.purple }} axisLine={false} tickLine={false}
                tickFormatter={v => `${Math.round(v * 100)}%`} width={36}
              />
              <Tooltip
                contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 10 }}
                formatter={(v: number, name: string) =>
                  name === 'dose'
                    ? [`${Math.round(v * 100)}%`, 'Steroid dose']
                    : [`${fmtVal(v)} ${lab.unit}`, lab.name]
                }
              />
              {lab.uln != null && (
                <ReferenceLine
                  yAxisId="left" y={lab.uln} stroke={C.orange}
                  strokeDasharray="4 2" strokeOpacity={0.7}
                  label={{ value: `ULN ${lab.uln}`, fill: C.orange, fontSize: 9, position: 'insideTopLeft' }}
                />
              )}
              {lab.lln != null && (
                <ReferenceLine
                  yAxisId="left" y={lab.lln} stroke={C.cyan}
                  strokeDasharray="4 2" strokeOpacity={0.7}
                  label={{ value: `LLN ${lab.lln}`, fill: C.cyan, fontSize: 9, position: 'insideBottomLeft' }}
                />
              )}
              <Bar yAxisId="right" dataKey="dose" fill={C.purple + '20'} radius={[2, 2, 0, 0]} />
              <Line
                yAxisId="left" type="monotone" dataKey="val" stroke={accent} strokeWidth={2.5}
                dot={{ r: 3, fill: accent, stroke: C.bg, strokeWidth: 2 }}
                activeDot={{ r: 5 }} connectNulls name={lab.name}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* AI Observations */}
      <div style={{
        background: C.purple + '08', border: `1px solid ${C.purple}25`,
        borderLeft: `3px solid ${C.purple}`, borderRadius: 8,
        padding: '10px 14px', marginBottom: anomalies.length ? 10 : 0,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.purple, marginBottom: 6 }}>
          AI OBSERVATIONS
        </div>
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          {observations.map((obs, i) => (
            <li key={i} style={{ fontSize: 12, color: C.text, marginBottom: 4, lineHeight: 1.55 }}>{obs}</li>
          ))}
        </ol>
      </div>

      {/* Anomaly badges */}
      {anomalies.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {anomalies.map((a, i) => {
            const isCritical = a.startsWith('CRITICAL')
            const isInfo = a.includes('gap')
            const color = isCritical ? C.red : isInfo ? C.blue : C.orange
            return (
              <span key={i} style={{
                fontSize: 11, padding: '4px 10px', borderRadius: 5,
                background: color + '18', color, fontWeight: 600,
              }}>
                {isCritical ? '🔴' : isInfo ? 'ℹ️' : '⚠️'} {a}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Lab grid (no selection) ──────────────────────────────────────────────────

function LabGrid({ labs, allRows, onSelect, font }: {
  labs: BILabDef[]
  allRows: Map<string, BiomarkerHistoryRow>
  onSelect: (name: string) => void
  font: string
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
      {labs.map(lab => {
        const row = allRows.get(lab.name) ?? null
        const dotColor = chipStatusColor(row)
        const statusLabel = !row || row.current == null ? 'No data'
          : row.status === 'RED' ? 'Critical'
          : row.status === 'YELLOW' ? 'Elevated'
          : 'Normal'
        return (
          <div
            key={lab.name}
            onClick={() => onSelect(lab.name)}
            style={{
              background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
              borderLeft: `3px solid ${dotColor}`,
              padding: '12px 14px', cursor: 'pointer', transition: 'all 0.12s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = dotColor + '10'; (e.currentTarget as HTMLElement).style.borderColor = dotColor + '60' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = C.card; (e.currentTarget as HTMLElement).style.borderColor = C.border; (e.currentTarget as HTMLElement).style.borderLeftColor = dotColor }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{lab.name}</span>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, display: 'inline-block' }} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: dotColor, fontFamily: "'JetBrains Mono','Courier New',monospace", marginBottom: 3 }}>
              {row?.current != null ? fmtVal(row.current) : '—'}
              <span style={{ fontSize: 10, color: C.textDim, fontWeight: 400, marginLeft: 4 }}>{lab.unit}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 9, color: C.textDim }}>{lab.ref}</span>
              <span style={{
                fontSize: 9, padding: '1px 6px', borderRadius: 3,
                background: dotColor + '20', color: dotColor, fontWeight: 700,
              }}>
                {statusLabel}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Chip row ─────────────────────────────────────────────────────────────────

function ChipRow({ labs, selected, allRows, onSelect }: {
  labs: BILabDef[]; selected: string | null
  allRows: Map<string, BiomarkerHistoryRow>; onSelect: (name: string) => void
}) {
  return (
    <div style={{
      display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6,
      scrollbarWidth: 'thin', scrollbarColor: `${C.border} transparent`,
    }}>
      {labs.map(lab => {
        const row = allRows.get(lab.name) ?? null
        const dot = chipStatusColor(row)
        const isSelected = selected === lab.name
        return (
          <button
            key={lab.name}
            onClick={() => onSelect(lab.name)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
              padding: '5px 12px', borderRadius: 20, border: `1px solid ${isSelected ? dot : C.border}`,
              background: isSelected ? dot + '20' : C.cardAlt,
              color: isSelected ? dot : C.textMid,
              fontSize: 12, fontWeight: isSelected ? 700 : 500,
              cursor: 'pointer', transition: 'all 0.12s',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot, display: 'inline-block', flexShrink: 0 }} />
            {lab.name}
          </button>
        )
      })}
    </div>
  )
}

// ─── GTT Safety Module ────────────────────────────────────────────────────────

function GttSafetyModule({ tiles, isGT, patient }: {
  tiles: TileData[]; isGT: boolean
  patient?: { steroid_regimen?: string | null } | null
}) {
  const alt   = labVal(tiles, 'ALT')
  const ggt   = labVal(tiles, 'GGT')
  const bili  = labVal(tiles, 'Bilirubin')
  const alb   = labVal(tiles, 'Albumin')
  const trop  = labVal(tiles, 'Troponin')
  const plts  = labVal(tiles, 'Platelets')
  const vitD  = labVal(tiles, 'Vit D')
  const hba1c = labVal(tiles, 'HbA1c')
  const gluc  = labVal(tiles, 'Glucose')

  const altUln = 56

  // Hepatotoxicity
  const hepatoSt: CheckStatus = alt == null ? 'unknown'
    : alt > altUln * 5 ? 'emergency'
    : alt > altUln * 2 ? 'alert'
    : alt > altUln ? 'watch'
    : 'ok'
  const hepatoColor  = hepatoSt === 'emergency' || hepatoSt === 'alert' ? C.red : hepatoSt === 'watch' ? C.orange : C.green
  const hepatoLabel  = hepatoSt === 'emergency' ? 'EMERGENCY' : hepatoSt === 'alert' ? 'ALERT' : hepatoSt === 'watch' ? 'WATCH' : hepatoSt === 'unknown' ? 'UNKNOWN' : 'RESOLVED'
  const altTrend     = alt != null && alt > altUln ? '↑ Above ULN' : alt != null ? '→ Within range' : '— No data'
  const hepatoType   = alt != null && ggt != null
    ? (alt > altUln && ggt <= 61 ? 'Immune-mediated (ALT elevated, GGT normal) — steroids typically responsive'
      : alt > altUln && ggt > 61 ? 'Cholestatic pattern (ALT + GGT elevated) — drug/biliary etiology likely'
      : 'Both within normal limits')
    : 'GGT unavailable — pattern cannot be classified'

  // Myocarditis
  const tropSt: CheckStatus = trop == null ? 'gap' : trop > 79 ? 'emergency' : trop > 34 ? 'watch' : 'ok'
  const tropColor  = tropSt === 'emergency' ? C.red : tropSt === 'watch' ? C.orange : tropSt === 'gap' ? C.textDim : C.green
  const tropLabel  = tropSt === 'emergency' ? 'CONFIRMED' : tropSt === 'watch' ? 'ELEVATED' : tropSt === 'gap' ? 'NO DATA' : 'NORMAL'

  // TMA
  const tropElev = trop != null && trop > 34
  const pltsLow  = plts != null && plts < 150
  const tmaSt: CheckStatus = tropElev && pltsLow ? 'emergency' : tropElev ? 'watch' : 'ok'
  const tmaColor  = tmaSt === 'emergency' ? C.red : tmaSt === 'watch' ? C.orange : C.green
  const tmaLabel  = tmaSt === 'emergency' ? 'HIGH RISK' : tmaSt === 'watch' ? 'WATCH' : 'NOT DETECTED'

  // Steroid toxicity
  const vitDSt: CheckStatus  = vitD == null ? 'gap' : vitD < 20 ? 'alert' : vitD < 30 ? 'watch' : 'ok'
  const hba1cSt: CheckStatus = hba1c == null ? 'gap' : hba1c > 6.5 ? 'alert' : hba1c > 5.7 ? 'watch' : 'ok'
  const steroidIssues = [vitDSt, hba1cSt].filter(s => s === 'alert' || s === 'watch').length
  const steroidLabel = steroidIssues >= 2 ? 'MULTIPLE FLAGS' : steroidIssues === 1 ? 'WATCH' : 'MONITORING'
  const steroidColor = steroidIssues >= 2 ? C.orange : steroidIssues === 1 ? C.orange : C.textMid

  const regimen = (patient as any)?.steroid_regimen as string | undefined

  return (
    <div>
      <div style={{
        background: C.cardAlt, borderRadius: 8, padding: '10px 14px', marginBottom: 14,
        border: `1px solid ${C.border}`, fontSize: 12, color: C.textMid,
      }}>
        <span style={{ fontWeight: 700, color: C.text }}>GTT Safety Monitor</span>
        {' '}— 5 adverse event patterns tracked post-gene-therapy infusion.
        {!isGT && <span style={{ color: C.orange, marginLeft: 8 }}>Patient is not in GT cohort — panels shown for reference.</span>}
      </div>

      {/* 1. Hepatotoxicity */}
      <SafetyCard
        title="Hepatotoxicity Monitor"
        borderColor={C.red}
        statusLabel={hepatoLabel}
        statusColor={hepatoColor}
        note={hepatoType}
      >
        <CheckRow label="ALT Level" value={alt} unit="U/L" status={hepatoSt === 'unknown' ? 'gap' : hepatoSt}
          note={alt != null ? (alt > altUln ? `${(alt / altUln).toFixed(1)}× ULN` : '< ULN') : undefined} />
        <CheckRow label="ALT Trend" value={null} unit="" status={alt == null ? 'gap' : alt > altUln ? 'watch' : 'ok'}
          note={altTrend} />
        <CheckRow label="GGT (Differentiator)" value={ggt} unit="U/L" status={ggt == null ? 'gap' : ggt > 61 ? 'alert' : 'ok'}
          note="Normal GGT + elevated ALT = immune-mediated" />
        <CheckRow label="Bilirubin" value={bili} unit="mg/dL"
          status={bili == null ? 'gap' : bili > 2 ? 'alert' : bili > 1.2 ? 'watch' : 'ok'}
          isGap={bili == null} note={bili == null ? 'Not tracked — add to panel' : undefined} />
        <CheckRow label="Albumin" value={alb} unit="g/dL"
          status={alb == null ? 'gap' : alb < 2.5 ? 'alert' : alb < 3.5 ? 'watch' : 'ok'}
          isGap={alb == null} note={alb == null ? 'Liver synthetic function — not tracked' : undefined} />
        <CheckRow label="PT / INR" value={null} unit="" status="gap" isGap note="Coagulopathy marker — not tracked; INR >1.3 = significant liver failure" />
      </SafetyCard>

      {/* 2. Myocarditis */}
      <SafetyCard
        title="Myocarditis Monitor"
        borderColor={C.orange}
        statusLabel={tropLabel}
        statusColor={tropColor}
        note="Troponin spike weeks 2–6 post-infusion is typical. Isolated troponin elevation with normal platelets = myocarditis, not TMA. Echo and ECG required if troponin elevated."
      >
        <CheckRow label="Troponin" value={trop} unit="ng/L" status={tropSt}
          note={trop != null ? (trop > 79 ? 'Above myocarditis threshold (79 ng/L)' : trop > 34 ? 'Above ULN (34 ng/L)' : 'Within normal range') : 'Not measured'} />
        <CheckRow label="Peak Troponin" value={trop} unit="ng/L" status={tropSt}
          note="Highest from available data (12-month history not drilled here)" />
        <CheckRow label="BNP (Heart Failure)" value={null} unit="pg/mL" status="gap" isGap note="Not tracked — required for full cardiac picture" />
        <CheckRow label="ECG" value={null} unit="" status="gap" isGap note="Not recorded in system" />
        <CheckRow label="Echo LVEF" value={null} unit="" status="gap" isGap note="Not recorded — obtain if troponin above ULN" />
      </SafetyCard>

      {/* 3. TMA */}
      <SafetyCard
        title="TMA Monitor"
        borderColor={C.cyan}
        statusLabel={tmaLabel}
        statusColor={tmaColor}
        note="TMA requires ALL: Troponin elevated + Platelets low + LDH elevated + ALT elevated + C3/C4 low. Troponin elevated alone with stable platelets = isolated myocarditis (lower severity)."
      >
        <CheckRow label="Troponin" value={trop} unit="ng/L" status={trop == null ? 'gap' : tropElev ? 'alert' : 'ok'}
          note={tropElev ? 'PRESENT — triad criterion met' : '→ Normal'} />
        <CheckRow label="Platelets" value={plts} unit="K/uL"
          status={plts == null ? 'gap' : pltsLow ? 'emergency' : plts > 400 ? 'watch' : 'ok'}
          note={plts != null ? (pltsLow ? 'LOW — consumption pattern' : plts > 400 ? 'Reactive thrombocytosis' : 'Normal') : 'Not measured'} />
        <CheckRow label="LDH" value={null} unit="U/L" status="gap" isGap note="Hemolysis marker — CRITICAL for TMA diagnosis; never tested" />
        <CheckRow label="Haptoglobin" value={null} unit="mg/dL" status="gap" isGap note="Hemolysis confirmation — not tracked" />
        <CheckRow label="Complement C3/C4" value={null} unit="" status="gap" isGap note="GTT-specific — never tested. Low C3/C4 = complement activation = TMA" />
        <CheckRow label="ALT" value={alt} unit="U/L" status={alt == null ? 'gap' : alt > altUln ? 'watch' : 'ok'}
          note="Part of TMA triad — hepatic involvement" />
      </SafetyCard>

      {/* 4. Immune Rejection */}
      <SafetyCard
        title="Immune Rejection Monitor"
        borderColor={C.purple}
        statusLabel={isGT ? 'UNKNOWN — DATA GAPS' : 'N/A'}
        statusColor={isGT ? C.red : C.textDim}
        note="Immune rejection triad: Rising T-cell response + Rising ALT + Falling platelets. Persistent AAV DNA = ongoing immune stimulation → T-cell attack on transduced cells."
      >
        <CheckRow label="AAV Vector DNA (qPCR)" value={null} unit="copies/mL"
          status={isGT ? 'gap' : 'unknown'} isGap={isGT}
          note={isGT ? 'Never tested — measure monthly post-infusion' : 'GT-specific only'} />
        <CheckRow label="T-cell Response (ELISPOT)" value={null} unit="ELISPOT"
          status={isGT ? 'gap' : 'unknown'} isGap={isGT}
          note={isGT ? 'Never tested — positive result = immune attack on transduced cells' : 'GT-specific only'} />
        <CheckRow label="Anti-AAV Antibodies" value={null} unit="titer"
          status={isGT ? 'gap' : 'unknown'} isGap={isGT}
          note={isGT ? 'Never tested — high titer makes future re-dosing impossible' : 'GT-specific only'} />
        <CheckRow label="Steroid Immunosuppression" value={null} unit="" status="watch"
          note={regimen ? `Current: ${regimen}` : 'Confirm active peri-infusion steroid protocol'} />
      </SafetyCard>

      {/* 5. Steroid Toxicity */}
      <SafetyCard
        title="Steroid Toxicity Monitor"
        borderColor={C.purple}
        statusLabel={steroidLabel}
        statusColor={steroidColor}
        note="Chronic steroid toxicity is cumulative. Vit D + HbA1c + Testosterone should be checked every 6 months. DEXA scan annually for fracture risk assessment."
      >
        <CheckRow label="Bone DEXA Scan" value={null} unit="" status="gap" isGap note="Not in system — annual fracture risk assessment required" />
        <CheckRow label="Vitamin D" value={vitD} unit="ng/mL" status={vitDSt}
          note={vitD == null ? 'Deficiency common in chronic steroid use' : vitD < 20 ? 'DEFICIENT — supplementation required' : vitD < 30 ? 'Insufficient (target >30)' : 'Sufficient'} />
        <CheckRow label="HbA1c (Steroid Diabetes)" value={hba1c} unit="%" status={hba1cSt}
          note={hba1c == null ? 'Steroid-induced dysglycemia in 20–30% of DMD' : undefined} />
        <CheckRow label="Glucose" value={gluc} unit="mg/dL"
          status={gluc == null ? 'gap' : gluc > 200 ? 'alert' : gluc > 100 ? 'watch' : 'ok'}
          isGap={gluc == null} note={gluc == null ? 'Fasting glucose not parsed from CMP' : undefined} />
        <CheckRow label="Testosterone" value={null} unit="ng/dL" status="gap" isGap note="Age 10–14 critical window — steroids suppress pubertal axis (future concern)" />
        <CheckRow label="Lipid Panel" value={null} unit="" status="gap" isGap note="Steroid dyslipidemia → long-term cardiovascular risk" />
        <CheckRow label="Steroid Regimen" value={null} unit="" status="watch"
          note={regimen ?? 'Regimen not recorded'} />
      </SafetyCard>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function BiomarkerIntelligence() {
  const { id: idStr } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const urlPatientId = idStr && !isNaN(parseInt(idStr)) ? parseInt(idStr) : null
  const [localPatientId, setLocalPatientId] = useState<number | null>(null)
  const patientId = urlPatientId ?? localPatientId

  const { data: patients = [] } = usePatients()
  const { data: patient, isLoading } = usePatient(patientId)
  const { data: tiles = [] } = useTiles(patientId, '3M')
  const { data: motor } = useMotorFunction(patientId)

  const isGT  = patient?.cohort?.toLowerCase().includes('gene') ?? false
  const nsaa  = motor?.latest_nsaa ?? null
  const stTL  = tiles.length ? steroidTimeline(tiles, nsaa, isGT) : []

  const [activeTab, setActiveTab] = useState<BITab>('intel')
  const [selectedLab, setSelectedLab] = useState<string | null>(null)

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  // Pre-compute all biomarker rows for chip colors and grid
  const allRows = new Map<string, BiomarkerHistoryRow>()
  if (tiles.length) {
    const organs: OrganKey[] = ['liver', 'heart', 'muscle', 'bone', 'kidney', 'blood', 'endocrine', 'immune']
    organs.forEach(org => getBiomarkerHistory(org, tiles, isGT).forEach(r => allRows.set(r.name, r)))
  }

  const selectedLabDef = selectedLab ? BI_LABS.find(l => l.name === selectedLab) ?? null : null

  const handleLabSelect = (name: string) => {
    setSelectedLab(prev => prev === name ? null : name)
  }

  const TABS: { id: BITab; label: string }[] = [
    { id: 'intel',  label: 'Individual Lab Analytics' },
    { id: 'safety', label: 'GTT Safety Monitor' },
  ]

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font }}>

      {/* ── Header ── */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        marginBottom: 16, flexWrap: 'wrap', gap: 10,
      }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>Biomarker Intelligence</div>
          <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>
            Per-biomarker baseline · trend · AI observations · GTT safety checklist
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            value={patientId ?? ''}
            onChange={e => {
              const v = parseInt(e.target.value)
              if (!isNaN(v)) {
                if (urlPatientId) navigate(`/patients/${v}/biomarker`)
                else setLocalPatientId(v)
              }
            }}
            style={{
              padding: '8px 12px', borderRadius: 8, border: `1px solid ${C.border}`,
              background: C.cardAlt, color: patientId ? C.text : C.textDim,
              fontSize: 13, fontFamily: font, minWidth: 210, outline: 'none',
            }}
          >
            <option value="">— Select a patient —</option>
            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name}{p.cohort?.toLowerCase().includes('gene') ? ' (GT)' : ''}
              </option>
            ))}
          </select>
          {patientId !== null && (
            <button
              onClick={() => navigate(`/patients/${patientId}`)}
              style={{
                padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.border}`,
                background: C.cardAlt, color: C.textMid, fontSize: 12,
                cursor: 'pointer', fontFamily: font,
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M19 12H5M12 5l-7 7 7 7" />
              </svg>
              Command Center
            </button>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, background: C.cardAlt, borderRadius: 8, padding: 4 }}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.id
          const accentColor = tab.id === 'safety' ? C.red : C.blue
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: '1 1 auto', padding: '8px 16px', borderRadius: 6, border: 'none',
                background: isActive ? accentColor + '20' : 'transparent',
                color: isActive ? accentColor : C.textDim,
                fontSize: 13, fontWeight: isActive ? 700 : 400,
                cursor: 'pointer', fontFamily: font, transition: 'all 0.15s',
                borderBottom: isActive ? `2px solid ${accentColor}` : '2px solid transparent',
              }}
            >
              {tab.id === 'intel' ? '🧬' : '🛡️'} {tab.label}
            </button>
          )
        })}
      </div>

      {/* ── No patient placeholder ── */}
      {patientId === null && (
        <div style={{
          background: C.card, borderRadius: 12, border: `1px solid ${C.border}`,
          padding: '48px 20px', textAlign: 'center', color: C.textDim,
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🔬</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>
            Select a patient to begin biomarker intelligence
          </div>
          <div style={{ fontSize: 12 }}>
            Use the patient selector above to load per-biomarker baselines, trends, AI observations, and GTT safety checklists.
          </div>
        </div>
      )}

      {/* ── Loading ── */}
      {patientId !== null && isLoading && (
        <div style={{
          background: C.card, borderRadius: 12, border: `1px solid ${C.border}`,
          padding: '32px 20px', textAlign: 'center', color: C.textDim, fontSize: 13,
        }}>
          Loading biomarker data…
        </div>
      )}

      {/* ── TAB: Intel ── */}
      {patientId !== null && !isLoading && activeTab === 'intel' && (
        <div>
          {/* Chip bar */}
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '12px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: C.textDim, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Select Lab
            </div>
            <ChipRow labs={BI_LABS} selected={selectedLab} allRows={allRows} onSelect={handleLabSelect} />
          </div>

          {/* Detail panel if lab selected */}
          {selectedLab && selectedLabDef && tiles.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <LabDetailPanel
                lab={selectedLabDef}
                tiles={tiles}
                isGT={isGT}
                timeline={stTL}
                allRows={allRows}
                onClose={() => setSelectedLab(null)}
                font={font}
              />
            </div>
          )}

          {/* No lab selected: grid overview */}
          {!selectedLab && (
            <div>
              <div style={{ fontSize: 12, color: C.textDim, marginBottom: 10 }}>
                Click a chip above or a card below to drill into a biomarker.
              </div>
              {tiles.length > 0
                ? <LabGrid labs={BI_LABS} allRows={allRows} onSelect={handleLabSelect} font={font} />
                : (
                  <div style={{
                    background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
                    padding: '32px 20px', textAlign: 'center', color: C.textDim, fontSize: 13,
                  }}>
                    No lab data available for this patient yet.
                  </div>
                )
              }
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Safety ── */}
      {patientId !== null && !isLoading && activeTab === 'safety' && (
        <div>
          {!isGT && (
            <div style={{
              background: C.cardAlt, borderRadius: 8, padding: '12px 16px', marginBottom: 14,
              border: `1px solid ${C.orange}40`, borderLeft: `3px solid ${C.orange}`,
              fontSize: 13, color: C.orange, fontWeight: 500,
            }}>
              GTT Safety monitoring is designed for gene therapy patients. This patient is not in the GT cohort — panels are shown for clinical reference only.
            </div>
          )}
          <GttSafetyModule tiles={tiles} isGT={isGT} patient={patient} />
        </div>
      )}

    </div>
  )
}
