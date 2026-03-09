import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { C } from '../utils/colors'
import { usePatient, usePatientAlerts } from '../hooks/usePatients'
import { useTiles } from '../hooks/useLabResults'
import { useMotorFunction } from '../hooks/useMotorFunction'
import { getOrganScores } from '../utils/organScores'
import type { OrganScore, OrganKey } from '../utils/organScores'
import { steroidTimeline } from '../utils/steroidTimeline'
import { getBiomarkerHistory, HISTORY_MONTHS } from '../utils/biomarkerHistory'
import OrganRings from './OrganRings'
import OrganDeepDive from './OrganDeepDive'
import TileDetail from './TileDetail'
import ScheduleScreen from './screens/ScheduleScreen'
import CrossOrganScreen from './screens/CrossOrganScreen'
import type { TimeRange, TileData } from '../types'

type Screen = 'command' | 'schedule' | 'crossorgan'

// Video AI, Documents, and AI Chat are now dedicated sidebar routes.
// Schedule and Cross-Organ remain inline until they get dedicated routes.
const SCREENS: { id: Screen; label: string; icon: string }[] = [
  { id: 'command',    label: 'Command Center', icon: '⊞' },
  { id: 'schedule',   label: 'Schedule',       icon: '📅' },
  { id: 'crossorgan', label: 'Cross-Organ',    icon: '🔬' },
]

function calcAge(dob: string): number {
  const d = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--
  return age
}

// ─── KPI Strip ───────────────────────────────────────────────────────────────
function KPIStrip({ tiles, motor, alerts, isGT }: {
  tiles: TileData[]
  motor: ReturnType<typeof useMotorFunction>['data']
  alerts: { severity: string }[]
  isGT: boolean
}) {
  const nsaa = motor?.latest_nsaa ?? null
  const sixmwt = motor?.latest_6mwt ?? null

  // Progression Index: NSAA + CK composite
  const ck = tiles.find(t => t.tile_id === 'muscle')?.labs.find(l => l.name === 'CK')?.value ?? 0
  const progressionIdx = nsaa != null
    ? Math.min(100, Math.round((nsaa / 34) * 50 + (1 - Math.min(ck, 20000) / 20000) * 50))
    : 0

  // Therapy Response
  const reds   = tiles.filter(t => t.overall_status === 'RED').length
  const yellows = tiles.filter(t => t.overall_status === 'YELLOW').length
  const therapyGrade = reds === 0 && yellows <= 1 ? 'A' : reds <= 1 ? 'B' : reds <= 2 ? 'C' : 'D'
  const therapyColor = therapyGrade === 'A' ? C.green : therapyGrade === 'B' ? C.cyan : therapyGrade === 'C' ? C.orange : C.red

  // Safety Signals
  const criticals = alerts.filter(a => a.severity === 'critical').length
  const warnings  = alerts.filter(a => a.severity === 'warning').length

  // Protocol coverage
  const labsTracked = tiles.reduce((acc, t) => acc + t.labs.length, 0)
  const labsTotal = 31

  const kpis = [
    {
      label: 'Progression Index',
      value: nsaa != null ? progressionIdx : '—',
      unit: '/100',
      color: progressionIdx >= 65 ? C.green : progressionIdx >= 40 ? C.orange : C.red,
      sub: nsaa != null ? `NSAA ${nsaa}/34` : 'No motor data',
    },
    {
      label: 'Therapy Response',
      value: therapyGrade,
      unit: '',
      color: therapyColor,
      sub: `${reds} red · ${yellows} yellow tiles`,
    },
    {
      label: 'Safety Signals',
      value: criticals + warnings,
      unit: '',
      color: criticals > 0 ? C.red : warnings > 0 ? C.orange : C.green,
      sub: criticals > 0 ? `${criticals} critical` : warnings > 0 ? `${warnings} warnings` : 'All clear',
    },
    {
      label: 'Labs Tracked',
      value: labsTracked,
      unit: `/${labsTotal}`,
      color: labsTracked >= 20 ? C.green : C.orange,
      sub: isGT ? 'Incl. GT-specific' : 'Standard panel',
    },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
      {kpis.map(kpi => (
        <div key={kpi.label} style={{
          background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
          padding: '14px 18px',
        }}>
          <div style={{ fontSize: 11, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
            {kpi.label}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: kpi.color, lineHeight: 1 }}>{kpi.value}</span>
            {kpi.unit && <span style={{ fontSize: 13, color: C.textDim, fontWeight: 500 }}>{kpi.unit}</span>}
          </div>
          <div style={{ fontSize: 11, color: C.textDim, marginTop: 4 }}>{kpi.sub}</div>
        </div>
      ))}
    </div>
  )
}

// ─── Quick Insights Panel ────────────────────────────────────────────────────
function QuickInsights({ tiles, motor, alerts, isGT }: {
  tiles: TileData[]
  motor: ReturnType<typeof useMotorFunction>['data']
  alerts: { severity: string; message: string; category: string }[]
  isGT: boolean
}) {
  const nsaa = motor?.latest_nsaa ?? null
  const sixmwt = motor?.latest_6mwt ?? null

  const criticals = alerts.filter(a => a.severity === 'critical')
  const warnings  = alerts.filter(a => a.severity === 'warning')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Active Alerts */}
      <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '14px 16px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
          Active Alerts
        </div>
        {alerts.length === 0 ? (
          <div style={{ fontSize: 12, color: C.green }}>All clear — no active alerts</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {criticals.map((a, i) => (
              <div key={i} style={{ padding: '7px 10px', borderRadius: 7, background: C.red + '12', border: `1px solid ${C.red}30`, fontSize: 11, color: C.red }}>{a.message}</div>
            ))}
            {warnings.map((a, i) => (
              <div key={i} style={{ padding: '7px 10px', borderRadius: 7, background: C.orange + '12', border: `1px solid ${C.orange}30`, fontSize: 11, color: C.orange }}>{a.message}</div>
            ))}
          </div>
        )}
      </div>

      {/* Motor summary */}
      <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '14px 16px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
          Motor Function
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { label: 'NSAA', value: nsaa != null ? `${nsaa}/34` : '—', color: nsaa != null && nsaa < 5 ? C.red : nsaa != null && nsaa < 12 ? C.orange : C.green },
            { label: '6MWT', value: sixmwt != null && sixmwt > 0 ? `${sixmwt}m` : 'N/A', color: sixmwt != null && sixmwt < 300 && sixmwt > 0 ? C.red : C.text },
            { label: 'Gowers', value: motor?.latest_gowers != null ? `${motor.latest_gowers.toFixed(1)}s` : '—', color: motor?.latest_gowers != null && motor.latest_gowers > 8 ? C.orange : C.text },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: C.textMid }}>{item.label}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: item.color }}>{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* GT badge */}
      {isGT && (
        <div style={{ background: C.purple + '12', borderRadius: 10, border: `1px solid ${C.purple}30`, padding: '12px 14px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.purple, marginBottom: 4 }}>GENE THERAPY ACTIVE</div>
          <div style={{ fontSize: 11, color: C.textDim }}>T-cell monitoring · AAV safety · Dystrophin expression</div>
        </div>
      )}
    </div>
  )
}

// ─── Organ Signal Charts (always-visible on command center) ──────────────────
function OrganSignalCharts({ organs, tiles, isGT }: {
  organs: OrganScore[]; tiles: TileData[]; isGT: boolean
}) {
  // Pick up to 4 worst/degrading organs that have tile data
  const flagged = [...organs]
    .sort((a, b) => a.score - b.score)
    .filter(o => o.score < 85 || o.signals.length > 0)
    .slice(0, 4)

  if (flagged.length === 0) return null

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 8 }}>
        Key Signal Charts — Degrading &amp; Watch Organs
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: flagged.length >= 3 ? 'repeat(2, 1fr)' : `repeat(${flagged.length}, 1fr)`,
        gap: 10,
      }}>
        {flagged.map(organ => {
          const rows = getBiomarkerHistory(organ.key, tiles, isGT)
          if (rows.length === 0) return null
          const top = rows.slice(0, 2)
          const COLORS = [organ.color, C.orange]

          const chartData = [
            { month: 'Pre', ...Object.fromEntries(top.map(r => [r.name, r.baseline])) },
            ...HISTORY_MONTHS.map((m, i) => ({
              month: m,
              ...Object.fromEntries(top.map(r => [r.name, r.history[i] ?? null])),
            })),
            { month: 'Now', ...Object.fromEntries(top.map(r => [r.name, r.current])) },
          ]

          const statusColor = organ.score >= 65 ? C.orange : C.red
          const statusLabel = organ.score >= 65 ? 'Watch' : organ.score >= 45 ? 'At Risk' : 'Critical'

          return (
            <div key={organ.key} style={{
              background: C.card, borderRadius: 10,
              border: `1px solid ${organ.color}30`,
              padding: '10px 12px',
            }}>
              {/* Chart title */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 13 }}>{
                    organ.key === 'muscle' ? '💪' : organ.key === 'heart' ? '❤️' :
                    organ.key === 'liver'  ? '🫀' : organ.key === 'bone' ? '🦴' :
                    organ.key === 'kidney' ? '🫘' : organ.key === 'blood' ? '🩸' :
                    organ.key === 'endocrine' ? '🧪' : '🛡️'
                  }</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.text }}>{organ.label}</span>
                  <span style={{ fontSize: 9, color: top.map((r, i) =>
                    `${r.name}`).join(' / '), opacity: 0 }}/>
                  <span style={{ fontSize: 9, color: C.textDim }}>
                    {top.map(r => r.name).join(' / ')}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                  <span style={{ fontSize: 8, padding: '1px 6px', borderRadius: 3, background: statusColor + '20', color: statusColor, fontWeight: 700 }}>
                    {statusLabel}
                  </span>
                  <span style={{ fontSize: 9, fontWeight: 700, color: organ.color, fontFamily: 'monospace' }}>
                    {organ.score}/100
                  </span>
                </div>
              </div>

              {/* Signals */}
              {organ.signals.length > 0 && (
                <div style={{ fontSize: 9, color: organ.color, marginBottom: 5, lineHeight: 1.4 }}>
                  {organ.signals.slice(0, 2).join(' · ')}
                </div>
              )}

              {/* Line chart */}
              <ResponsiveContainer width="100%" height={130}>
                <LineChart data={chartData} margin={{ top: 2, right: 6, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 7, fill: C.textDim }} axisLine={false} tickLine={false} interval={3} />
                  <YAxis tick={{ fontSize: 7, fill: C.textDim }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 9 }}
                  />
                  {top[0]?.uln != null && (
                    <ReferenceLine y={top[0].uln} stroke={C.orange} strokeDasharray="3 2" strokeWidth={1} />
                  )}
                  {top.map((row, i) => (
                    <Line
                      key={row.name}
                      type="monotone"
                      dataKey={row.name}
                      stroke={COLORS[i]}
                      strokeWidth={1.8}
                      dot={false}
                      activeDot={{ r: 3 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div style={{ display: 'flex', gap: 10, marginTop: 3 }}>
                {top.map((r, i) => (
                  <span key={r.name} style={{ fontSize: 8, color: COLORS[i], fontWeight: 600 }}>── {r.name} ({r.unit})</span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function PatientDetail() {
  const { id: idStr } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const patientId = idStr && !isNaN(parseInt(idStr, 10)) ? parseInt(idStr, 10) : null

  const [screen, setScreen] = useState<Screen>('command')
  const [timeRange] = useState<TimeRange>('3M')
  const [expandedTile, setExpandedTile] = useState<TileData | null>(null)

  const { data: patient, isLoading: patLoading } = usePatient(patientId)
  const { data: alerts = [] } = usePatientAlerts(patientId)
  const { data: tiles = [], isLoading: tilesLoading } = useTiles(patientId, timeRange)
  const { data: motor } = useMotorFunction(patientId)

  if (patLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: C.textDim, fontSize: 14 }}>
        Loading patient data…
      </div>
    )
  }

  if (!patient) {
    return (
      <div style={{ padding: 40, color: C.red, fontSize: 14 }}>
        Patient not found.{' '}
        <span onClick={() => navigate('/patients')} style={{ color: C.blue, cursor: 'pointer' }}>
          Back to patient list
        </span>
      </div>
    )
  }

  const isGT = patient.cohort?.toLowerCase().includes('gene') ?? false
  const age = patient.date_of_birth ? calcAge(patient.date_of_birth) : null
  const nsaa = motor?.latest_nsaa ?? null
  const organs = getOrganScores(tiles, nsaa, isGT)
  const timeline = steroidTimeline(tiles, nsaa, isGT)
  const criticals = alerts.filter(a => a.severity === 'critical').length

  function handleOrganSelect(key: OrganKey) {
    navigate(`/patients/${patientId}/organs/${key}`)
  }

  return (
    <div style={{ padding: '18px 24px', minHeight: '100%' }}>

      {/* Breadcrumb + Patient Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 12, color: C.textDim }}>
            <span onClick={() => navigate('/patients')} style={{ cursor: 'pointer', color: C.blue }}>Patients</span>
            <span>/</span>
            <span style={{ color: C.textMid }}>{patient.first_name} {patient.last_name}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              background: isGT ? C.purple + '25' : C.blue + '25',
              border: `2px solid ${isGT ? C.purple : C.blue}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 800, color: isGT ? C.purple : C.blue,
            }}>
              {patient.first_name?.[0] ?? '?'}
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.text }}>
                {patient.first_name} {patient.last_name}
              </div>
              <div style={{ fontSize: 12, color: C.textDim, marginTop: 1 }}>
                {age != null ? `${age} yr` : '—'} · {patient.chart_id ?? '—'} · {patient.ambulatory_status ?? '—'} · {patient.steroid_regimen ?? '—'}
              </div>
            </div>
            {isGT && (
              <span style={{ padding: '3px 10px', borderRadius: 5, background: C.purple + '20', color: C.purple, fontSize: 11, fontWeight: 700 }}>
                GENE THERAPY
                {patient.gene_therapy_product ? ` · ${patient.gene_therapy_product}` : ''}
                {patient.gene_therapy_week != null ? ` · Wk ${patient.gene_therapy_week}` : ''}
              </span>
            )}
            {criticals > 0 && (
              <span style={{ padding: '3px 10px', borderRadius: 5, background: C.red + '20', color: C.red, fontSize: 11, fontWeight: 700 }}>
                {criticals} CRITICAL
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Screen Tab Bar */}
      <div style={{
        display: 'flex', gap: 4, marginBottom: 18,
        background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
        padding: 4,
      }}>
        {SCREENS.map(s => (
          <button
            key={s.id}
            onClick={() => setScreen(s.id)}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 12px', borderRadius: 7, border: 'none',
              background: screen === s.id ? C.blue : 'transparent',
              color: screen === s.id ? '#fff' : C.textMid,
              fontSize: 12, fontWeight: screen === s.id ? 700 : 400,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{s.icon}</span>
            {s.label}
          </button>
        ))}
        {/* Quick-nav buttons to dedicated sidebar screens */}
        {[
          { label: '🎥 Video AI',   path: 'video' },
          { label: '📋 Documents',  path: 'docs' },
          { label: '💬 AI Chat',    path: 'chat' },
        ].map(item => (
          <button
            key={item.path}
            onClick={() => patientId && navigate(`/patients/${patientId}/${item.path}`)}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 12px', borderRadius: 7, border: `1px dashed ${C.border}`,
              background: 'transparent', color: C.textDim,
              fontSize: 12, fontWeight: 400,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = C.blue; (e.currentTarget as HTMLElement).style.borderColor = C.blue }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = C.textDim; (e.currentTarget as HTMLElement).style.borderColor = C.border }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ── COMMAND CENTER ── */}
      {screen === 'command' && (
        <>
          {/* KPI Strip */}
          {!tilesLoading && (
            <KPIStrip tiles={tiles} motor={motor} alerts={alerts} isGT={isGT} />
          )}

          {/* Main grid: Organ Rings + Quick Insights */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 14 }}>
            <div>
              <OrganRings organs={organs} selected={null} onSelect={handleOrganSelect} />
              <OrganSignalCharts organs={organs} tiles={tiles} isGT={isGT} />
            </div>

            <QuickInsights tiles={tiles} motor={motor} alerts={alerts} isGT={isGT} />
          </div>
        </>
      )}

      {/* ── SCHEDULE ── */}
      {screen === 'schedule' && <ScheduleScreen patient={patient} isGT={isGT} />}

      {/* ── CROSS-ORGAN ── */}
      {screen === 'crossorgan' && <CrossOrganScreen tiles={tiles} organs={organs} isGT={isGT} />}


      {/* Tile Detail Modal (keep for any residual usage) */}
      <TileDetail tile={expandedTile} onClose={() => setExpandedTile(null)} />
    </div>
  )
}
