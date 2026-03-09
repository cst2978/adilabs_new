import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Bar, ComposedChart,
} from 'recharts'
import { C } from '../utils/colors'
import type { OrganScore, OrganKey } from '../utils/organScores'
import type { TileData } from '../types'
import { labVal } from '../utils/organScores'
import type { SteroTimePt } from '../utils/steroidTimeline'
import { getBiomarkerHistory, HISTORY_MONTHS } from '../utils/biomarkerHistory'
import { callOutlierService, callOrganAgent } from '../utils/fakeServices'
import type { OutlierResponse, OrganAgentResponse } from '../utils/fakeServices'

type Dim = 'safety' | 'response' | 'meds' | 'risk' | 'progression' | 'protocol' | 'insight'

const DIMS: { id: Dim; label: string }[] = [
  { id: 'safety',      label: 'Safety' },
  { id: 'response',    label: 'Response' },
  { id: 'meds',        label: 'Meds' },
  { id: 'risk',        label: 'Risk' },
  { id: 'progression', label: 'Progression' },
  { id: 'protocol',    label: 'Protocol' },
  { id: 'insight',     label: 'AI Insight' },
]

interface Props {
  organ: OrganScore
  tiles: TileData[]
  nsaa: number | null
  isGT: boolean
  timeline: SteroTimePt[]
  onClose: () => void
  fullPage?: boolean   // when true: no outer card wrapper, larger chart heights
}

function StatRow({ label, value, unit, normal, status }: {
  label: string; value: number | null; unit?: string; normal?: string; status?: 'RED' | 'YELLOW' | 'GREEN'
}) {
  const col = status === 'RED' ? C.red : status === 'YELLOW' ? C.orange : C.green
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: `1px solid ${C.border}` }}>
      <span style={{ fontSize: 12, color: C.textMid }}>{label}</span>
      <div style={{ textAlign: 'right' }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: status ? col : C.text }}>
          {value != null ? value : '—'}{unit ? ` ${unit}` : ''}
        </span>
        {normal && <div style={{ fontSize: 10, color: C.textDim }}>{normal}</div>}
      </div>
    </div>
  )
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: C.cardAlt, borderRadius: 10, border: `1px solid ${C.border}`, padding: '14px 16px', marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.textMid, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{title}</div>
      {children}
    </div>
  )
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 5, background: color + '20', color, fontWeight: 600, marginRight: 6, display: 'inline-block', marginBottom: 4 }}>
      {label}
    </span>
  )
}

// ─── Safety Heatmap (AdiCare badge style) ────────────────────────────────────

// 4-level classification matching AdiCare: normal / elevated / high / critical
type HeatLevel = 'normal' | 'elevated' | 'high' | 'critical'

function heatLevel(val: number | null, uln: number | null, lln: number | null): HeatLevel {
  if (val == null) return 'normal'
  if (uln != null) {
    if (val > uln * 2.0) return 'critical'
    if (val > uln * 1.5) return 'high'
    if (val > uln)       return 'elevated'
    return 'normal'
  }
  if (lln != null) {
    if (val < lln * 0.5) return 'critical'
    if (val < lln * 0.75) return 'high'
    if (val < lln)        return 'elevated'
  }
  return 'normal'
}

const HEAT: Record<HeatLevel, { bg: string; color: string; weight: number }> = {
  normal:   { bg: C.green  + '18', color: C.green,  weight: 400 },
  elevated: { bg: C.orange + '22', color: C.orange, weight: 600 },
  high:     { bg: C.red    + '25', color: C.red,    weight: 700 },
  critical: { bg: C.red    + '40', color: C.red,    weight: 800 },
}

function Badge({ val, uln, lln }: { val: number | null; uln: number | null; lln: number | null }) {
  const lvl = heatLevel(val, uln, lln)
  const s = HEAT[lvl]
  const display = val == null ? '—' : val % 1 === 0 ? String(val) : val.toFixed(1)
  return (
    <span style={{
      display: 'inline-block', padding: '2px 7px', borderRadius: 3,
      background: s.bg, color: s.color, fontWeight: s.weight,
      fontSize: 11, fontFamily: "'JetBrains Mono','Courier New',monospace",
      minWidth: 42, textAlign: 'center',
    }}>
      {display}
    </span>
  )
}

function SafetyHeatmap({ organKey, tiles, isGT }: { organKey: OrganKey; tiles: TileData[]; isGT: boolean }) {
  const rows = getBiomarkerHistory(organKey, tiles, isGT)

  if (rows.length === 0) return (
    <div style={{ padding: 20, textAlign: 'center', color: C.textDim, fontSize: 12 }}>No biomarker data for this organ.</div>
  )

  const thStyle: React.CSSProperties = {
    padding: '5px 6px', textAlign: 'left', color: C.textMid,
    fontWeight: 600, whiteSpace: 'nowrap', borderBottom: `1px solid ${C.border}`,
    fontSize: 11, fontFamily: "'JetBrains Mono','Courier New',monospace",
  }
  const tdStyle: React.CSSProperties = {
    padding: '4px 5px', borderBottom: `1px solid ${C.border}`, textAlign: 'center', whiteSpace: 'nowrap',
  }

  // Top 2 biomarkers for the time series chart
  const chartRows = rows.slice(0, 2)
  const CHART_COLORS = [C.blue, C.orange]
  const chartData = [
    { month: 'Pre', ...Object.fromEntries(chartRows.map(r => [r.name, r.baseline])) },
    ...HISTORY_MONTHS.map((m, i) => ({
      month: m,
      ...Object.fromEntries(chartRows.map(r => [r.name, r.history[i] ?? null])),
    })),
    { month: 'Now', ...Object.fromEntries(chartRows.map(r => [r.name, r.current])) },
  ]

  return (
    <div>
      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontSize: 9, color: C.textDim }}>1-year biomarker heatmap · Pre = pre-treatment baseline · Now = current</span>
        <div style={{ display: 'flex', gap: 8, fontSize: 8 }}>
          {(['normal','elevated','high','critical'] as HeatLevel[]).map(l => (
            <span key={l} style={{ color: HEAT[l].color, fontWeight: 600, textTransform: 'capitalize' }}>
              <span style={{ fontWeight: 800 }}>■</span> {l}
            </span>
          ))}
        </div>
      </div>

      {/* Heatmap table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, textAlign: 'left', minWidth: 80 }}>Marker</th>
              <th style={{ ...thStyle, textAlign: 'center', color: C.textMid }}>Ref</th>
              {/* Pre (baseline) column */}
              <th style={{ ...thStyle, textAlign: 'center', color: C.purple, borderRight: `1px solid ${C.border}` }}>Pre</th>
              {HISTORY_MONTHS.map(m => (
                <th key={m} style={{ ...thStyle, textAlign: 'center', fontSize: 10 }}>{m}</th>
              ))}
              <th style={{ ...thStyle, textAlign: 'center', color: C.text, fontWeight: 700, borderLeft: `1px solid ${C.border}` }}>Now</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>△</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const firstVal = row.history[0] ?? null
              const lastVal = row.history[row.history.length - 1] ?? null
              const trendDir = (firstVal != null && lastVal != null)
                ? (lastVal > firstVal * 1.08 ? '↑' : lastVal < firstVal * 0.92 ? '↓' : '→')
                : '→'
              const improving = (trendDir === '↓' && row.uln != null) || (trendDir === '↑' && row.uln == null)
              const trendCol = trendDir === '→' ? C.textDim : improving ? C.green : C.red

              const refStr = row.uln != null && row.lln != null
                ? `${row.lln}–${row.uln}`
                : row.uln != null ? `<${row.uln}`
                : row.lln != null ? `>${row.lln}`
                : '—'

              return (
                <tr key={row.name}>
                  <td style={{ ...tdStyle, textAlign: 'left', paddingLeft: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{row.name}</span>
                    <span style={{ fontSize: 10, color: C.textMid, marginLeft: 4 }}>{row.unit}</span>
                  </td>
                  <td style={{ ...tdStyle, fontSize: 11, color: C.textMid, fontFamily: "'JetBrains Mono','Courier New',monospace" }}>
                    {refStr}
                  </td>
                  {/* Pre (baseline) */}
                  <td style={{ ...tdStyle, borderRight: `1px solid ${C.border}` }}>
                    <Badge val={row.baseline} uln={row.uln} lln={row.lln} />
                  </td>
                  {/* 12 monthly values */}
                  {row.history.map((val, hi) => (
                    <td key={hi} style={tdStyle}>
                      <Badge val={val} uln={row.uln} lln={row.lln} />
                    </td>
                  ))}
                  {/* Now */}
                  <td style={{ ...tdStyle, borderLeft: `1px solid ${C.border}` }}>
                    <Badge val={row.current} uln={row.uln} lln={row.lln} />
                  </td>
                  <td style={{ ...tdStyle, fontSize: 14, fontWeight: 700, color: trendCol }}>
                    {trendDir}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Time series chart for top 2 biomarkers */}
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 10, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>
          {chartRows.map((r, i) => (
            <span key={r.name} style={{ color: CHART_COLORS[i], marginRight: 12 }}>
              ── {r.name} ({r.unit})
            </span>
          ))}
          <span style={{ color: C.textDim, fontWeight: 400 }}>Pre → 12 months → Now</span>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={chartData} margin={{ top: 4, right: 50, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 10, fill: C.textDim }} axisLine={false} tickLine={false}
              interval={2} />
            {/* Left Y-axis for first biomarker */}
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: CHART_COLORS[0] }}
              axisLine={false} tickLine={false}
              tickFormatter={v => String(v)}
              width={45}
            />
            {/* Right Y-axis for second biomarker (only if 2 rows) */}
            {chartRows.length > 1 && (
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 10, fill: CHART_COLORS[1] }}
                axisLine={false} tickLine={false}
                tickFormatter={v => String(v)}
                width={45}
              />
            )}
            <Tooltip
              contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 10 }}
              formatter={(v: number, name: string) => {
                const row = chartRows.find(r => r.name === name)
                return [`${v} ${row?.unit ?? ''}`, name]
              }}
            />
            {chartRows[0]?.uln != null && (
              <ReferenceLine yAxisId="left" y={chartRows[0].uln} stroke={CHART_COLORS[0]} strokeDasharray="3 2" strokeOpacity={0.6}
                label={{ value: `ULN ${chartRows[0].uln}`, fill: CHART_COLORS[0], fontSize: 9, position: 'insideTopLeft' }} />
            )}
            {chartRows[1]?.uln != null && (
              <ReferenceLine yAxisId="right" y={chartRows[1].uln} stroke={CHART_COLORS[1]} strokeDasharray="3 2" strokeOpacity={0.6}
                label={{ value: `ULN ${chartRows[1].uln}`, fill: CHART_COLORS[1], fontSize: 9, position: 'insideTopRight' }} />
            )}
            {chartRows.map((row, i) => (
              <Line
                key={row.name}
                yAxisId={i === 0 ? 'left' : 'right'}
                type="monotone"
                dataKey={row.name}
                stroke={CHART_COLORS[i]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ─── Steroid Multi-Biomarker Chart (Response tab) ─────────────────────────────

const LINE_COLORS = [C.blue, C.red, C.green, C.cyan, C.purple, C.orange]

function SteroidMultiChart({ organKey, tiles, isGT, timeline }: {
  organKey: OrganKey; tiles: TileData[]; isGT: boolean; timeline: SteroTimePt[]
}) {
  const rows = getBiomarkerHistory(organKey, tiles, isGT)
  if (rows.length === 0) return (
    <div style={{ padding: 20, textAlign: 'center', color: C.textDim, fontSize: 12 }}>No trend data available.</div>
  )

  // Use top 4 biomarkers
  const top = rows.slice(0, 4)

  // Normalize each biomarker to % of its baseline (history[0])
  const steroidSlice = timeline.slice(-6)
  const data = HISTORY_MONTHS.map((month, i) => {
    const pt: Record<string, number | string> = { month }
    top.forEach(row => {
      const base = row.history[0] ?? 1
      const val = row.history[i] ?? base
      pt[row.name] = parseFloat(((val / base) * 100).toFixed(1))
    })
    pt['dose'] = steroidSlice[i]?.dose ?? (isGT ? 1.0 : 0.85)
    return pt
  })

  return (
    <div>
      <div style={{ fontSize: 11, marginBottom: 6 }}>
        <span style={{ color: isGT ? C.green : C.blue, fontWeight: 600 }}>
          {isGT ? 'Gene Therapy Response — ' : 'Steroid Response — '}
        </span>
        <span style={{ color: C.textDim }}>Biomarkers normalized to % of baseline · Steroid dose (right axis)</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 5, right: 40, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left" domain={[40, 200]} tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false}
            tickFormatter={v => `${v}%`} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 1.5]} tick={{ fontSize: 9, fill: C.textDim }}
            axisLine={false} tickLine={false} tickFormatter={v => `${Math.round(v * 100)}%`} />
          <Tooltip
            contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 10 }}
            formatter={(v: number, name: string) => name === 'dose' ? [`${Math.round(v * 100)}% dose`, 'Steroid'] : [`${v}%`, name]}
          />
          <ReferenceLine yAxisId="left" y={100} stroke={C.border} strokeDasharray="4 2"
            label={{ value: 'Baseline', fill: C.textDim, fontSize: 9 }} />
          <Bar yAxisId="right" dataKey="dose" fill={C.purple + '25'} name="Steroid dose"
            radius={[2, 2, 0, 0]} />
          {top.map((row, i) => (
            <Line
              key={row.name}
              yAxisId="left"
              type="monotone"
              dataKey={row.name}
              stroke={LINE_COLORS[i % LINE_COLORS.length]}
              strokeWidth={2}
              dot={{ r: 3, fill: LINE_COLORS[i % LINE_COLORS.length], stroke: C.bg, strokeWidth: 2 }}
              name={row.name}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {top.map((row, i) => (
          <span key={row.name} style={{ fontSize: 10, color: LINE_COLORS[i % LINE_COLORS.length], fontWeight: 600 }}>
            ── {row.name} ({row.unit})
          </span>
        ))}
        <span style={{ fontSize: 10, color: C.purple, fontWeight: 600 }}>▬ Steroid dose</span>
      </div>
      {isGT && (
        <div style={{ fontSize: 11, color: C.green, background: C.green + '12', borderRadius: 6, padding: '6px 10px', marginTop: 8 }}>
          Gene therapy patients show declining enzyme trend post-infusion as dystrophin expression is restored.
        </div>
      )}
    </div>
  )
}

// ─── Risk Outlier Panel ───────────────────────────────────────────────────────

function RiskOutlierPanel({ organKey, tiles, isGT }: { organKey: OrganKey; tiles: TileData[]; isGT: boolean }) {
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<OutlierResponse | null>(null)

  useEffect(() => {
    setLoading(true)
    callOutlierService(organKey, tiles, isGT).then(r => {
      setResult(r)
      setLoading(false)
    })
  }, [organKey, isGT])

  if (loading) return (
    <div style={{ padding: '30px 0', textAlign: 'center' }}>
      <div style={{ fontSize: 12, color: C.textDim, marginBottom: 8 }}>Running cohort outlier analysis…</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 8, height: 8, borderRadius: '50%', background: C.blue,
            animation: `pulse 1.2s ease-in-out ${i * 0.4}s infinite`,
          }} />
        ))}
      </div>
    </div>
  )

  if (!result) return null

  const outlierCount = result.outlier_summary.outliers_detected
  const hasOutliers = outlierCount > 0
  const outlierNames = result.results.filter(r => r.is_outlier).map(r => r.biomarker)

  return (
    <div>
      {/* Header */}
      <div style={{
        background: hasOutliers ? C.red + '15' : C.green + '12',
        border: `1px solid ${hasOutliers ? C.red + '40' : C.green + '30'}`,
        borderRadius: 8, padding: '10px 14px', marginBottom: 12,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: hasOutliers ? C.red : C.green }}>
            {hasOutliers ? `${outlierCount} Outlier${outlierCount > 1 ? 's' : ''} Detected` : 'No Outliers Detected'}
          </div>
          <div style={{ fontSize: 11, color: C.textDim, marginTop: 2 }}>{result.outlier_summary.overall_cohort_position}</div>
        </div>
        <div style={{ fontSize: 22, fontWeight: 800, color: hasOutliers ? C.red : C.green }}>
          {hasOutliers ? '⚠' : '✓'}
        </div>
      </div>

      {/* Biomarker Distribution Bars */}
      <div style={{ marginBottom: 8 }}>
        {result.results.map(bm => {
          const pct = Math.max(5, Math.min(95, bm.percentile))
          const isOut = bm.is_outlier
          const col = isOut ? C.red : pct > 75 ? C.orange : C.blue

          return (
            <div key={bm.biomarker} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: isOut ? C.red : C.text }}>{bm.biomarker}</span>
                  {isOut && <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3, background: C.red + '25', color: C.red, fontWeight: 700 }}>OUTLIER</span>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: col }}>
                    {bm.patient_value.toFixed(1)} {bm.unit}
                  </span>
                  <span style={{ fontSize: 10, color: C.textDim, marginLeft: 6 }}>
                    z={bm.z_score > 0 ? '+' : ''}{bm.z_score.toFixed(2)} · {bm.percentile}th %ile
                  </span>
                </div>
              </div>
              {/* Distribution bar */}
              <div style={{ position: 'relative', height: 20, background: C.cardAlt, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: '10%', right: '10%', top: 0, bottom: 0, background: C.blue + '08' }} />
                <div style={{ position: 'absolute', left: '30%', right: '30%', top: 0, bottom: 0, background: C.blue + '15' }} />
                <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1.5, background: C.blue + '60' }} />
                <div style={{
                  position: 'absolute',
                  left: `${pct}%`,
                  top: '10%', bottom: '10%', width: 3,
                  background: col, borderRadius: 2,
                  transform: 'translateX(-50%)',
                  boxShadow: `0 0 6px ${col}`,
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: C.textDim, marginTop: 2 }}>
                <span>Cohort min</span>
                <span>−2σ</span>
                <span>Mean {bm.cohort_mean.toFixed(1)}</span>
                <span>+2σ</span>
                <span>Cohort max</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Outlier names */}
      {outlierNames.length > 0 && (
        <div style={{ fontSize: 11, color: C.textDim, background: C.cardAlt, borderRadius: 6, padding: '8px 10px' }}>
          <span style={{ fontWeight: 600, color: C.red }}>Outlier biomarkers: </span>
          {outlierNames.join(', ')}
          <div style={{ marginTop: 4, color: C.textDim }}>
            Microservice: POST /api/cohort/outlier-analysis · Cohort segment: {isGT ? 'GT' : 'Non-GT'}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── AI Insight Panel ─────────────────────────────────────────────────────────

function AIInsightPanel({ organKey, tiles, isGT }: { organKey: OrganKey; tiles: TileData[]; isGT: boolean }) {
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<OrganAgentResponse | null>(null)

  useEffect(() => {
    setLoading(true)
    callOrganAgent(organKey, tiles, isGT).then(r => {
      setResult(r)
      setLoading(false)
    })
  }, [organKey, isGT])

  if (loading) return (
    <div style={{ padding: '30px 0', textAlign: 'center' }}>
      <div style={{ fontSize: 12, color: C.purple, fontWeight: 600, marginBottom: 6 }}>Organ Intelligence Agent</div>
      <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>Synthesizing biomarker trends, cohort data, and DMD guidelines…</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 8, height: 8, borderRadius: '50%', background: C.purple,
            animation: `pulse 1.2s ease-in-out ${i * 0.4}s infinite`,
          }} />
        ))}
      </div>
    </div>
  )

  if (!result) return null

  const confColor = result.confidence >= 0.85 ? C.green : result.confidence >= 0.7 ? C.orange : C.red
  const sections: { key: keyof typeof result.analysis; label: string; color: string; icon: string }[] = [
    { key: 'summary',         label: 'Clinical Summary',     color: C.blue,   icon: '📋' },
    { key: 'cohort_standing', label: 'Cohort Standing',      color: C.purple, icon: '📊' },
    { key: 'trend_analysis',  label: 'Trend Analysis',       color: C.cyan,   icon: '📈' },
    { key: 'recommendation',  label: 'Recommendations',      color: C.green,  icon: '💡' },
  ]

  return (
    <div>
      {/* Agent header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: C.purple + '15', border: `1px solid ${C.purple}30`,
        borderRadius: 8, padding: '10px 14px', marginBottom: 12,
      }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.purple }}>Organ Intelligence Agent — {organKey.charAt(0).toUpperCase() + organKey.slice(1)}</div>
          <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>
            Generated {new Date(result.generated_at).toLocaleString()} · Powered by Claude claude-opus-4-6 (mock)
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: confColor, fontWeight: 700 }}>{Math.round(result.confidence * 100)}%</div>
          <div style={{ fontSize: 9, color: C.textDim }}>Confidence</div>
        </div>
      </div>

      {/* Analysis sections */}
      {sections.map(s => {
        const text = result.analysis[s.key] as string
        const lines = text.split('\n').filter(Boolean)
        return (
          <div key={s.key} style={{
            background: s.color + '08', border: `1px solid ${s.color}25`,
            borderRadius: 8, padding: '12px 14px', marginBottom: 10,
            borderLeft: `3px solid ${s.color}`,
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: s.color, marginBottom: 6 }}>
              {s.icon} {s.label}
            </div>
            <div style={{ fontSize: 12, color: C.text, lineHeight: 1.6 }}>
              {lines.length > 1 ? (
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {lines.map((line, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{line.replace(/^\d+\.\s*/, '')}</li>
                  ))}
                </ul>
              ) : (
                text
              )}
            </div>
          </div>
        )
      })}

      <div style={{ fontSize: 10, color: C.textDim, marginTop: 4 }}>
        Microservice: POST /api/agents/organ-analysis · Input: biomarkers, cohort z-scores, GT status, DMD guidelines
      </div>
    </div>
  )
}

// ─── Per-organ other tabs (meds / progression / protocol) ─────────────────────

function MuscleOtherContent({ dim, tiles, nsaa, isGT, timeline }: {
  dim: Dim; tiles: TileData[]; nsaa: number | null; isGT: boolean; timeline: SteroTimePt[]
}) {
  if (dim === 'meds') return (
    <InfoCard title="Steroid Regimen">
      <div style={{ fontSize: 13, color: C.text, marginBottom: 8 }}>Current protocol optimizes muscle preservation while minimizing metabolic side effects.</div>
      <Pill label="Deflazacort / Prednisone" color={C.purple} />
      <Pill label="Daily dosing" color={C.blue} />
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>Monitor for steroid myopathy — paradoxical weakness at high doses</div>
    </InfoCard>
  )

  if (dim === 'progression') return (
    <div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={timeline} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 11 }} />
          <Line type="monotone" dataKey="ck" stroke={C.red} strokeWidth={2} dot={false} name="CK (U/L)" />
          <Line type="monotone" dataKey="nsaa" stroke={C.blue} strokeWidth={2} dot={false} name="NSAA" />
        </LineChart>
      </ResponsiveContainer>
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 4 }}>
        {isGT ? 'CK declining — muscle membrane integrity improving post-GT' : 'CK trending up — progressive muscle breakdown'}
      </div>
    </div>
  )

  return (
    <InfoCard title="Monitoring Protocol">
      <StatRow label="CK Check" value={null} normal="Every 3 months" />
      <StatRow label="NSAA Assessment" value={null} normal="Every 6 months" />
      <StatRow label="6MWT" value={null} normal="Every 6 months" />
      <StatRow label="Gowers Time" value={null} normal="Every 6 months" />
    </InfoCard>
  )
}

function LiverOtherContent({ dim, isGT }: { dim: Dim; isGT: boolean }) {
  if (dim === 'meds') return (
    <InfoCard title="Liver-Impacting Medications">
      <Pill label="Corticosteroids (primary)" color={C.purple} />
      <Pill label="Monitor for DILI" color={C.orange} />
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>
        {isGT ? 'AAV-GT can cause transaminase elevation in weeks 1–12 post-infusion. Monitor GGT to distinguish.' : 'Steroid-induced hepatic steatosis possible at prolonged high doses.'}
      </div>
    </InfoCard>
  )
  if (dim === 'progression') return (
    <InfoCard title="Liver Progression">
      <div style={{ fontSize: 12, color: C.textDim }}>ALT tracking shown in Safety heatmap. Check GGT for hepatic specificity.</div>
    </InfoCard>
  )
  return (
    <InfoCard title="Liver Protocol">
      <StatRow label="LFT Panel" value={null} normal="Every 3 months" />
      <StatRow label="GGT (hepatic discriminator)" value={null} normal="Every 3 months" />
      {isGT && <StatRow label="Post-GT LFT" value={null} normal="Weekly × 12 weeks" />}
    </InfoCard>
  )
}

function HeartOtherContent({ dim, tiles, timeline }: { dim: Dim; tiles: TileData[]; timeline: SteroTimePt[] }) {
  const trop = labVal(tiles, 'Troponin')
  if (dim === 'meds') return (
    <InfoCard title="Cardiac Medications">
      <Pill label="ACE inhibitor" color={C.blue} />
      <Pill label="Beta-blocker (if EF < 45%)" color={C.orange} />
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>ACE inhibitors have Level A evidence for delaying DMD cardiomyopathy progression. Initiate if EF {'<'} 55%.</div>
    </InfoCard>
  )
  if (dim === 'progression') return (
    <div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={timeline.map((t, i) => ({ ...t, trop: Math.round((trop ?? 20) * (0.8 + 0.4 * (1 - i / 9))) }))}
          margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 11 }} />
          <ReferenceLine y={34} stroke={C.orange} strokeDasharray="4 2" label={{ value: 'ULN 34', fill: C.orange, fontSize: 9 }} />
          <Line type="monotone" dataKey="trop" stroke={C.red} strokeWidth={2} dot={{ r: 3, fill: C.red }} name="Troponin (ng/L)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
  return (
    <InfoCard title="Cardiac Monitoring">
      <StatRow label="Echocardiogram" value={null} normal="Every 6 months" />
      <StatRow label="Cardiac MRI" value={null} normal="Annual" />
      <StatRow label="Troponin + BNP" value={null} normal="Every 3 months" />
      <StatRow label="Cardiology Consult" value={null} normal="If Trop > 34 ng/L" />
    </InfoCard>
  )
}

function BoneOtherContent({ dim }: { dim: Dim }) {
  if (dim === 'meds') return (
    <div>
      <InfoCard title="Steroid-Osteoporosis Risk">
        <Pill label="Chronic corticosteroid use" color={C.orange} />
        <Pill label="Vit D3 supplementation" color={C.green} />
        <Pill label="Calcium supplementation" color={C.blue} />
        <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>
          Bisphosphonate therapy indicated if BMD Z-score {'<'} -2 on DEXA scan.
        </div>
      </InfoCard>
    </div>
  )
  if (dim === 'progression') return (
    <InfoCard title="Bone Density Trend">
      <div style={{ fontSize: 12, color: C.textDim }}>DEXA scan results tracked annually. Chronic steroid use accelerates trabecular bone loss.</div>
    </InfoCard>
  )
  return (
    <InfoCard title="Bone Protocol">
      <StatRow label="Vitamin D + Calcium" value={null} normal="Every 6 months" />
      <StatRow label="DEXA Scan" value={null} normal="Annual" />
      <StatRow label="Fracture assessment" value={null} normal="Vertebral X-ray annually" />
    </InfoCard>
  )
}

function KidneyOtherContent({ dim }: { dim: Dim }) {
  if (dim === 'meds') return (
    <InfoCard title="Nephrotoxic Medications">
      <Pill label="NSAIDs — avoid" color={C.red} />
      <Pill label="Aminoglycosides — caution" color={C.orange} />
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>Cystatin C preferred over creatinine in DMD due to low muscle mass.</div>
    </InfoCard>
  )
  if (dim === 'progression') return (
    <InfoCard title="Renal Function Trend">
      <div style={{ fontSize: 12, color: C.textDim }}>Monitor Cystatin C every 6 months. eGFR decline {'>'} 5 mL/min/yr warrants nephrology referral.</div>
    </InfoCard>
  )
  return (
    <InfoCard title="Kidney Monitoring">
      <StatRow label="Cystatin C" value={null} normal="Every 6 months" />
      <StatRow label="BUN / Creatinine" value={null} normal="Every 3 months" />
      <StatRow label="Urinalysis" value={null} normal="Annual" />
    </InfoCard>
  )
}

function BloodOtherContent({ dim }: { dim: Dim }) {
  if (dim === 'meds') return (
    <InfoCard title="Blood-Affecting Medications">
      <Pill label="Steroids → leukocytosis" color={C.orange} />
      <Pill label="Deflazacort → less immune suppression" color={C.blue} />
    </InfoCard>
  )
  if (dim === 'progression') return (
    <InfoCard title="CBC Trend">
      <div style={{ fontSize: 12, color: C.textDim }}>Track Hgb, WBC, Platelets quarterly. Steroid-induced polycythemia possible.</div>
    </InfoCard>
  )
  return (
    <InfoCard title="Blood Monitoring">
      <StatRow label="CBC with differential" value={null} normal="Every 3 months" />
      <StatRow label="Iron studies" value={null} normal="Every 6 months (if anemic)" />
    </InfoCard>
  )
}

function EndoOtherContent({ dim }: { dim: Dim }) {
  if (dim === 'meds') return (
    <InfoCard title="Endocrine-Impacting Meds">
      <Pill label="Corticosteroids → insulin resistance" color={C.orange} />
      <Pill label="Monitor HbA1c quarterly" color={C.blue} />
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>
        Metformin or insulin may be indicated if HbA1c {'>'} 6.5%. Refer to endocrinology if persistent.
      </div>
    </InfoCard>
  )
  if (dim === 'progression') return (
    <InfoCard title="Metabolic Trend">
      <div style={{ fontSize: 12, color: C.textDim }}>HbA1c trajectory indicates long-term glucose control. Dysglycemia affects 20–30% of DMD patients.</div>
    </InfoCard>
  )
  return (
    <InfoCard title="Endocrine Protocol">
      <StatRow label="HbA1c" value={null} normal="Every 6 months" />
      <StatRow label="Fasting Glucose" value={null} normal="Every 6 months" />
      <StatRow label="Growth / Bone Age" value={null} normal="Annual (pediatric)" />
    </InfoCard>
  )
}

function ImmuneOtherContent({ dim, isGT }: { dim: Dim; isGT: boolean }) {
  if (dim === 'meds') return (
    <InfoCard title="Immunosuppression">
      <Pill label={isGT ? 'Peri-GT corticosteroids' : 'Standard steroid regimen'} color={C.purple} />
      {isGT && <Pill label="AAV immune modulation" color={C.blue} />}
    </InfoCard>
  )
  if (dim === 'progression') return (
    <InfoCard title="Immune Monitoring">
      <div style={{ fontSize: 12, color: C.textDim }}>
        {isGT ? 'T-cell and AAV antibody titer tracked post-infusion. Immune activation peaks at weeks 6–10.' : 'Standard WBC differential monitoring with steroid dose adjustments.'}
      </div>
    </InfoCard>
  )
  return (
    <InfoCard title="Immune Protocol">
      <StatRow label="WBC differential" value={null} normal="Every 3 months" />
      {isGT && (
        <>
          <StatRow label="AAV antibody titer" value={null} normal="Baseline + Month 3, 6" />
          <StatRow label="T-cell response panel" value={null} normal="Weekly × 12 weeks post-GT" />
        </>
      )}
    </InfoCard>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function OrganDeepDive({ organ, tiles, nsaa, isGT, timeline, onClose, fullPage = false }: Props) {
  const [dim, setDim] = useState<Dim>('safety')

  function renderContent() {
    if (dim === 'safety') return <SafetyHeatmap organKey={organ.key} tiles={tiles} isGT={isGT} />
    if (dim === 'response') return <SteroidMultiChart organKey={organ.key} tiles={tiles} isGT={isGT} timeline={timeline} />
    if (dim === 'risk') return <RiskOutlierPanel organKey={organ.key} tiles={tiles} isGT={isGT} />
    if (dim === 'insight') return <AIInsightPanel organKey={organ.key} tiles={tiles} isGT={isGT} />
    switch (organ.key) {
      case 'muscle':   return <MuscleOtherContent dim={dim} tiles={tiles} nsaa={nsaa} isGT={isGT} timeline={timeline} />
      case 'liver':    return <LiverOtherContent dim={dim} isGT={isGT} />
      case 'heart':    return <HeartOtherContent dim={dim} tiles={tiles} timeline={timeline} />
      case 'bone':     return <BoneOtherContent dim={dim} />
      case 'kidney':   return <KidneyOtherContent dim={dim} />
      case 'blood':    return <BloodOtherContent dim={dim} />
      case 'endocrine':return <EndoOtherContent dim={dim} />
      case 'immune':   return <ImmuneOtherContent dim={dim} isGT={isGT} />
      default:         return null
    }
  }

  const inner = (
    <>
      {/* Header — hidden on fullPage since OrganDetailPage renders its own */}
      {!fullPage && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: organ.color + '20', border: `2px solid ${organ.color}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18,
            }}>
              {organ.icon}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, color: C.text }}>{organ.label} Analysis</div>
              <div style={{ fontSize: 11, color: organ.color }}>
                Score {organ.score}/100 — {organ.score >= 80 ? 'Stable' : organ.score >= 55 ? 'Watch' : 'Critical'}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 18 }}>×</button>
        </div>
      )}

      {/* Dimension Tabs */}
      <div style={{
        display: 'flex', gap: 3, marginBottom: 16,
        background: C.cardAlt, borderRadius: 8, padding: 4, flexWrap: 'wrap',
      }}>
        {DIMS.map(d => (
          <button
            key={d.id}
            onClick={() => setDim(d.id)}
            style={{
              flex: '1 1 auto', padding: fullPage ? '8px 10px' : '6px 6px', borderRadius: 6, border: 'none',
              background: dim === d.id ? (d.id === 'insight' ? C.purple : organ.color) : 'transparent',
              color: dim === d.id ? '#fff' : C.textDim,
              fontSize: fullPage ? 13 : 11, fontWeight: dim === d.id ? 700 : 400,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            {d.id === 'insight' ? '✦ AI Insight' : d.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {renderContent()}

      {/* Signals */}
      {organ.signals.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {organ.signals.map((s, i) => (
            <span key={i} style={{
              fontSize: 10, padding: '3px 8px', borderRadius: 4,
              background: organ.color + '20', color: organ.color, fontWeight: 600,
            }}>
              {s}
            </span>
          ))}
        </div>
      )}
    </>
  )

  if (fullPage) return <>{inner}</>

  return (
    <div style={{
      background: C.card, borderRadius: 12, border: `1px solid ${organ.color}40`,
      padding: '18px 20px', marginTop: 14,
    }}>
      {inner}
    </div>
  )
}
