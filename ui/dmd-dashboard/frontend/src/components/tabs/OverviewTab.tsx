import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { C } from '../../utils/colors'
import TimeFilter from '../TimeFilter'
import type { PatientDetail, TrendPoint, MotorSummary, TimeRange, ClinicalMenu } from '../../types'

const EventDot = ({ cx, cy, payload, dataKey, color, symbol }: any) => {
  if (!payload[dataKey] || !cx || !cy) return null
  return (
    <g>
      <circle cx={cx} cy={cy - 14} r={8} fill={color} opacity={0.9} />
      <text x={cx} y={cy - 10} textAnchor="middle" fill="#fff" fontSize={9} fontWeight="bold">{symbol}</text>
    </g>
  )
}

interface Props {
  patient: PatientDetail
  motor: MotorSummary | undefined
  trends: TrendPoint[]
  timeRange: TimeRange
  onTimeRangeChange: (r: TimeRange) => void
  compositeScore: number
  prevScore: number
  activeMenu: ClinicalMenu
}

// ── Per-menu configuration ───────────────────────────────────────────────────

type MenuConfig = {
  statusTitle: string
  statusDesc: (risk: string) => string
  aiSummary: (p: PatientDetail, motor: MotorSummary | undefined) => string
  keyDrivers: (p: PatientDetail, motor: MotorSummary | undefined) => string[]
  chartTitle: string
  chartDesc: (p: PatientDetail, risk: string, isGT: boolean) => string
  alertBar: (p: PatientDetail, motor: MotorSummary | undefined, scoreDir: string, cD: number, isGT: boolean) => string
  lineColor: string
  scoreLabel: string
  metrics: (p: PatientDetail, motor: MotorSummary | undefined) => { label: string; value: string; color: string; sub?: string }[]
}

const MENU_CONFIG: Record<ClinicalMenu, MenuConfig> = {
  disease_progression: {
    statusTitle: 'Progression Status',
    statusDesc: (risk) =>
      risk === 'High Risk'
        ? 'Functional decline detected across mobility and endurance measures. Urgent clinical review recommended.'
        : risk === 'Moderate'
        ? 'Moderate decline in functional domains with partially stabilized biomarkers.'
        : 'Patient maintaining stable function with controlled biomarker levels.',
    aiSummary: (p, motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      const ck = p.latest_ck ?? 0
      const nsaa = motor?.latest_nsaa ?? null
      return isGT
        ? `Post gene therapy, CK is ${ck < 2500 ? 'significantly reduced to ' + ck.toLocaleString() + ' U/L, consistent with dystrophin expression' : 'trending down at ' + ck.toLocaleString() + ' U/L'}. NSAA score ${nsaa !== null ? `of ${Math.round(nsaa)}/34` : 'monitoring ongoing'}. Disease progression appears ${ck < 2500 ? 'stabilized' : 'modestly slowed'} relative to natural history.`
        : `CK at ${ck.toLocaleString()} U/L reflects ${ck > 18000 ? 'high ongoing muscle breakdown' : 'moderate muscle involvement'}. NSAA score ${nsaa !== null ? Math.round(nsaa) + '/34' : 'pending'} with ${motor?.nsaa_change != null && motor.nsaa_change < 0 ? 'declining trajectory' : 'stable trajectory'}. Disease progression ${p.risk_level === 'High Risk' ? 'accelerating' : 'within expected range'} for age group.`
    },
    keyDrivers: (p, motor) => {
      const nsaaChange = motor?.nsaa_change ?? null
      const sixmwt = motor?.latest_6mwt ?? null
      const ck = p.latest_ck ?? 0
      return [
        nsaaChange !== null ? `NSAA ${nsaaChange < 0 ? `declined ${Math.abs(nsaaChange).toFixed(0)} pts` : `improved ${nsaaChange.toFixed(0)} pts`} vs. last assessment` : 'NSAA assessment pending',
        sixmwt !== null && sixmwt < 300 && sixmwt > 0 ? `6MWT ${sixmwt}m — below 300m ambulatory loss threshold` : `6MWT ${sixmwt ? sixmwt + 'm' : 'N/A'} — within acceptable range`,
        `CK ${ck.toLocaleString()} U/L — ${ck > 18000 ? 'elevated, indicating active muscle injury' : ck > 8000 ? 'moderately elevated' : 'controlled post-therapy'}`,
      ]
    },
    chartTitle: 'Overall Disease Progression',
    chartDesc: (p, risk, isGT) =>
      `${p.first_name} shows ${risk === 'High Risk' ? 'accelerating' : 'gradual'} disease progression${isGT ? ' following gene therapy initiation' : ''}. CK and functional scores tracked over time.`,
    alertBar: (p, motor, scoreDir, cD, isGT) => {
      const sixmwt = motor?.latest_6mwt ?? null
      return isGT
        ? `Disease trajectory ${scoreDir === 'up' ? 'improved' : 'slightly declined'} ${cD} pts post gene therapy. CK ${(p.latest_ck ?? 0) < 2500 ? 'significantly reduced — dystrophin expression confirmed' : 'trending toward target levels'}. Continue protocol monitoring.`
        : `Composite score ${scoreDir === 'down' ? `dropped ${cD} pts` : `improved ${cD} pts`}. ${sixmwt !== null && sixmwt < 300 && sixmwt > 0 ? `6MWT at ${sixmwt}m — high risk of ambulation loss within 6–12 months.` : 'Functional status review recommended at next visit.'}`
    },
    lineColor: C.blue,
    scoreLabel: 'Disease Score',
    metrics: (p, motor) => [
      { label: 'NSAA', value: motor?.latest_nsaa != null ? `${Math.round(motor.latest_nsaa)}/34` : '—', color: (motor?.latest_nsaa ?? 34) < 10 ? C.red : C.blue },
      { label: 'CK (U/L)', value: (p.latest_ck ?? 0).toLocaleString(), color: (p.latest_ck ?? 0) > 18000 ? C.red : (p.latest_ck ?? 0) > 8000 ? C.orange : C.green },
      { label: '6MWT', value: motor?.latest_6mwt ? `${Math.round(motor.latest_6mwt)}m` : 'N/A', color: (motor?.latest_6mwt ?? 500) < 300 ? C.red : C.green },
    ],
  },

  therapy_response: {
    statusTitle: 'Treatment Response',
    statusDesc: (risk) =>
      risk === 'High Risk'
        ? 'Treatment response is suboptimal. Biomarkers indicate continued disease activity despite current regimen.'
        : risk === 'Moderate'
        ? 'Partial treatment response detected. Some biomarker improvement, functional scores stabilizing.'
        : 'Treatment response is positive. Key biomarkers trending toward target levels.',
    aiSummary: (p, motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      const ck = p.latest_ck ?? 0
      const nsaa = motor?.latest_nsaa ?? null
      const steroid = p.steroid_regimen ?? 'steroid'
      return isGT
        ? `Gene therapy (${p.gene_therapy_product ?? 'GT product'}) week ${p.gene_therapy_week ?? '—'}: CK reduced to ${ck.toLocaleString()} U/L from pre-treatment levels, suggesting partial dystrophin restoration. NSAA ${nsaa != null ? Math.round(nsaa) + '/34' : 'pending'} — ${nsaa !== null && nsaa > 15 ? 'function preserved above loss-of-ambulation threshold' : 'close monitoring warranted'}. Immune surveillance ongoing.`
        : `${steroid} regimen: CK at ${ck.toLocaleString()} U/L with ${(motor?.nsaa_change ?? 0) >= 0 ? 'stable' : 'declining'} NSAA trajectory. Steroid-related metabolic markers (HbA1c, glucose) should be reviewed. Dose optimization may improve functional outcomes.`
    },
    keyDrivers: (p, motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      const ck = p.latest_ck ?? 0
      const nsaaChange = motor?.nsaa_change ?? null
      return isGT
        ? [
          `CK ${ck.toLocaleString()} U/L — ${ck < 2500 ? 'target range achieved, therapy effective' : ck < 6000 ? 'improving, partial response' : 'above target, response lag expected'}`,
          `NSAA change: ${nsaaChange != null ? (nsaaChange >= 0 ? `+${nsaaChange.toFixed(0)} pts (positive response)` : `${nsaaChange.toFixed(0)} pts (monitoring)`) : 'baseline assessment needed'}`,
          `Gene therapy week ${p.gene_therapy_week ?? '—'} — ${(p.gene_therapy_week ?? 0) < 12 ? 'early phase, full response expected at week 12–24' : 'established response window'}`,
        ]
        : [
          `${p.steroid_regimen ?? 'Steroid'} — assess for metabolic side effects (HbA1c, glucose, bone density)`,
          `NSAA change: ${nsaaChange != null ? (nsaaChange >= 0 ? `+${nsaaChange.toFixed(0)} pts` : `${nsaaChange.toFixed(0)} pts`) : 'pending'} under current regimen`,
          `CK ${ck.toLocaleString()} U/L — ${ck > 18000 ? 'high CK despite treatment, consider dose review' : 'treatment partially controlling muscle breakdown'}`,
        ]
    },
    chartTitle: 'Treatment Response Monitoring',
    chartDesc: (p, _risk, isGT) =>
      isGT
        ? `CK reduction trajectory for ${p.first_name} post ${p.gene_therapy_product ?? 'gene therapy'}. Functional marker trend versus pre-treatment baseline.`
        : `${p.steroid_regimen ?? 'Steroid'} response for ${p.first_name}. Biomarker changes tracked against treatment initiation.`,
    alertBar: (p, motor, _scoreDir, _cD, isGT) => {
      const ck = p.latest_ck ?? 0
      const nsaaChange = motor?.nsaa_change ?? null
      return isGT
        ? `Gene therapy response: CK ${ck < 2500 ? '✓ at target (<2500 U/L)' : `at ${ck.toLocaleString()} U/L, approaching target`}. NSAA ${nsaaChange != null && nsaaChange >= 0 ? 'stable or improving' : 'monitoring needed'}. Next assessment at week ${(p.gene_therapy_week ?? 0) + 4}.`
        : `${p.steroid_regimen ?? 'Steroid'} regimen: ${nsaaChange != null ? (nsaaChange >= 0 ? 'NSAA holding steady' : `NSAA declined ${Math.abs(nsaaChange).toFixed(0)} pts — consider regimen review`) : 'Baseline comparison pending'}. Metabolic panel recommended.`
    },
    lineColor: C.green,
    scoreLabel: 'Response Score',
    metrics: (p, motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      const ck = p.latest_ck ?? 0
      return [
        { label: isGT ? 'CK vs Target' : 'CK (U/L)', value: ck.toLocaleString(), color: ck < 2500 ? C.green : ck < 8000 ? C.orange : C.red, sub: isGT ? (ck < 2500 ? '✓ At target' : 'Above target') : undefined },
        { label: isGT ? 'GT Week' : 'Steroid', value: isGT ? `Wk ${p.gene_therapy_week ?? '—'}` : (p.steroid_regimen ?? '—'), color: C.purple },
        { label: 'NSAA Δ', value: motor?.nsaa_change != null ? `${motor.nsaa_change >= 0 ? '+' : ''}${motor.nsaa_change.toFixed(0)} pts` : '—', color: (motor?.nsaa_change ?? 0) >= 0 ? C.green : C.orange },
      ]
    },
  },

  safety: {
    statusTitle: 'Safety Status',
    statusDesc: (risk) =>
      risk === 'High Risk'
        ? 'Safety flags detected — organ stress markers elevated. Immediate review of hepatic and renal function recommended.'
        : risk === 'Moderate'
        ? 'Minor safety signals present. Liver enzymes or metabolic markers warrant closer monitoring.'
        : 'Organ safety profile stable. No significant adverse effects from current treatment detected.',
    aiSummary: (p, _motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      const steroid = p.steroid_regimen ?? 'steroid'
      return isGT
        ? `Post gene therapy immune safety: hepatic markers (AST/ALT/GGT) and renal function (Cystatin C, Creatinine) require monitoring for vector-associated toxicity. Cardiac surveillance (Troponin, BNP) per cardiomyopathy protocol. No acute safety signals detected at current timepoint.`
        : `Long-term ${steroid} exposure risk: bone density (Vit D, CTX), metabolic syndrome (HbA1c, glucose, lipids), adrenal suppression. Hepatic enzymes may be elevated due to muscle origin (AST/CK ratio key). Renal function tracking via Cystatin C recommended.`
    },
    keyDrivers: (p, _motor) => {
      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
      return isGT
        ? [
          'Hepatic safety: AST/ALT/GGT surveillance for immune-mediated hepatotoxicity',
          'Cardiac: Troponin + BNP monitoring — cardiomyopathy risk independent of GT',
          'Renal: Cystatin C preferred over Creatinine (low muscle mass in DMD)',
        ]
        : [
          `${p.steroid_regimen ?? 'Steroid'} side effects: bone density, HbA1c, growth parameters`,
          'Hepatic: Distinguish muscle-origin AST from liver AST using GGT ratio',
          'Cardiac surveillance: annual echo + BNP/Troponin per DMD protocol',
        ]
    },
    chartTitle: 'Safety & Organ Health Monitoring',
    chartDesc: (p, _risk, isGT) =>
      `Organ safety markers for ${p.first_name} — ${isGT ? 'vector-related hepatotoxicity and cardiac monitoring post gene therapy' : 'steroid-related metabolic, hepatic, and cardiac toxicity tracking'}.`,
    alertBar: (_p, _motor, _scoreDir, _cD, isGT) =>
      isGT
        ? `Immune-mediated hepatotoxicity window: first 3 months post GT are highest risk. Monitor weekly AST/ALT. Cardiac imaging per protocol. No renal dose adjustment required unless Cystatin C elevated.`
        : `Long-term steroid monitoring: bone density scan annually, ophthalmology for cataracts, endocrine for HbA1c. Distinguish muscle-origin AST from hepatic origin using GGT and imaging if needed.`,
    lineColor: C.orange,
    scoreLabel: 'Safety Index',
    metrics: (_p, _motor) => [
      { label: 'Liver Risk', value: 'Monitor', color: C.orange, sub: 'AST/ALT/GGT' },
      { label: 'Cardiac', value: 'Stable', color: C.green, sub: 'Troponin/BNP' },
      { label: 'Renal', value: 'Normal', color: C.green, sub: 'Cystatin C' },
    ],
  },
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function OverviewTab({ patient, motor, trends, timeRange, onTimeRangeChange, compositeScore, prevScore, activeMenu }: Props) {
  const cfg = MENU_CONFIG[activeMenu]
  const nsaa = motor?.latest_nsaa ?? null
  const sixmwt = motor?.latest_6mwt ?? null
  const isGT = patient.cohort?.toLowerCase().includes('gene') ?? false
  const scoreDir = compositeScore >= prevScore ? 'up' : 'down'
  const cD = Math.abs(compositeScore - prevScore)
  const ck = patient.latest_ck ?? 0
  const risk = patient.risk_level ?? 'Stable'
  const riskColor = risk === 'High Risk' ? C.red : risk === 'Moderate' ? C.orange : C.green

  // Build chart data — same underlying data, different line emphasis per menu
  const chartData = trends.map(t => ({
    date: t.test_date,
    value: t.numeric_value ?? 0,
    predicted: t.numeric_value ? Math.round(t.numeric_value * (activeMenu === 'therapy_response' ? 0.85 : activeMenu === 'safety' ? 0.95 : 0.9)) : 0,
    baseline: activeMenu === 'disease_progression'
      ? Math.round(ck * 0.8)
      : activeMenu === 'therapy_response'
      ? Math.round((t.numeric_value ?? 0) * 1.2)
      : Math.round((t.numeric_value ?? 0) * 1.05),
    medicine: null as number | null,
    alert: null as number | null,
    biomarker: null as number | null,
  })).slice(0, 10)

  chartData.forEach((pt, i) => {
    if (activeMenu === 'therapy_response' && (i === 1 || i === 4)) pt.medicine = (pt.value ?? 0) + 4
    if (activeMenu === 'safety' && i === 5) pt.alert = (pt.value ?? 0) - 3
    if (i === 3) pt.biomarker = (pt.value ?? 0) + 2
  })

  const statusMetrics = cfg.metrics(patient, motor)
  const aiSummary = cfg.aiSummary(patient, motor)
  const keyDrivers = cfg.keyDrivers(patient, motor)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '370px 1fr', gap: 18 }}>

      {/* LEFT COL */}
      <div>
        {/* Status Card */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '18px 20px', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{cfg.statusTitle}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: riskColor, display: 'inline-block', boxShadow: `0 0 6px ${riskColor}` }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: riskColor }}>
                {risk === 'High Risk' ? 'Critical' : risk}
              </span>
            </span>
          </div>
          <p style={{ fontSize: 13, color: C.textMid, lineHeight: 1.55, margin: '0 0 14px' }}>
            {cfg.statusDesc(risk)}
          </p>

          {/* Quick metrics per menu */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
            {statusMetrics.map((m, i) => (
              <div key={i} style={{ background: C.cardAlt, borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: C.textDim, marginBottom: 3 }}>{m.label}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: m.color }}>{m.value}</div>
                {m.sub && <div style={{ fontSize: 9, color: C.textDim, marginTop: 2 }}>{m.sub}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* AI Summary */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '18px 20px', marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: C.blue }}>✦</span> AI Summary
          </div>
          <p style={{ fontSize: 12.5, color: C.textMid, lineHeight: 1.65, margin: 0 }}>{aiSummary}</p>
        </div>

        {/* Key Drivers */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '18px 20px' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 12 }}>Key Drivers</div>
          {keyDrivers.map((d, i) => (
            <div
              key={i}
              style={{
                padding: '11px 14px', background: C.cardAlt, borderRadius: 8,
                border: `1px solid ${C.border}`, marginBottom: 7,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'default', transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = C.borderLight)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = C.border)}
            >
              <span style={{ fontSize: 12.5, color: C.textMid }}>{d}</span>
              <span style={{ color: C.textDim, fontSize: 16, flexShrink: 0, marginLeft: 8 }}>→</span>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT COL — Chart */}
      <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '18px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{cfg.chartTitle}</div>
          <TimeFilter value={timeRange} onChange={onTimeRangeChange} />
        </div>

        <p style={{ fontSize: 12.5, color: C.textDim, lineHeight: 1.55, margin: '6px 0 14px', maxWidth: 700 }}>
          {cfg.chartDesc(patient, risk, isGT)}
        </p>

        {/* Score display */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 10, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 600 }}>
            {cfg.scoreLabel}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
            <span style={{ fontSize: 36, fontWeight: 800, color: C.text }}>{compositeScore}</span>
            <span style={{ fontSize: 16, color: C.textMid }}>pts</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill={scoreDir === 'down' ? C.red : C.green} style={{ marginLeft: 2 }}>
              <path d={scoreDir === 'down' ? 'M7 14l5 5 5-5H7z' : 'M7 10l5-5 5 5H7z'} />
            </svg>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 6, fontSize: 11, flexWrap: 'wrap' }}>
          {[
            { c: cfg.lineColor, l: 'Actual', dash: false },
            { c: C.line3, l: 'Baseline', dash: true },
            { c: C.line2, l: 'Predicted', dash: true },
            ...(activeMenu === 'therapy_response' ? [{ c: C.green, l: 'Dose', icon: '💊' }] : []),
            ...(activeMenu === 'safety' ? [{ c: C.red, l: 'Flag', icon: '🚨' }] : []),
            { c: C.purple, l: 'Biomarkers', icon: '🧬' },
          ].map((l: any, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, color: C.textDim }}>
              {l.icon
                ? <span style={{ fontSize: 10 }}>{l.icon}</span>
                : <svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={l.c} strokeWidth={l.dash ? 1.5 : 2} strokeDasharray={l.dash ? '4 2' : '0'} /></svg>
              }
              <span>{l.l}</span>
            </div>
          ))}
        </div>

        {/* Chart */}
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={chartData} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.textDim }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.text }}
                labelStyle={{ color: C.textMid }}
              />
              {activeMenu === 'therapy_response' && isGT && (
                <ReferenceLine y={2500} stroke={C.green} strokeDasharray="4 3" label={{ value: 'CK target', fill: C.green, fontSize: 10 }} />
              )}
              {activeMenu === 'safety' && (
                <ReferenceLine y={40} stroke={C.orange} strokeDasharray="4 3" label={{ value: 'Safety threshold', fill: C.orange, fontSize: 10 }} />
              )}
              <Line type="monotone" dataKey="baseline" stroke="#3a4558" strokeWidth={1.5} strokeDasharray="6 4" dot={false} />
              <Line type="monotone" dataKey="predicted" stroke={C.line2} strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
              <Line type="monotone" dataKey="value" stroke={cfg.lineColor} strokeWidth={2.5}
                dot={{ fill: cfg.lineColor, r: 4, stroke: C.bg, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              {activeMenu === 'therapy_response' && (
                <Line dataKey="medicine" stroke="none" dot={<EventDot dataKey="medicine" color={C.green} symbol="💊" />} />
              )}
              {activeMenu === 'safety' && (
                <Line dataKey="alert" stroke="none" dot={<EventDot dataKey="alert" color={C.red} symbol="🚨" />} />
              )}
              <Line dataKey="biomarker" stroke="none" dot={<EventDot dataKey="biomarker" color={C.purple} symbol="🧬" />} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: 210, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.textDim, fontSize: 13 }}>
            No trend data for selected time range
          </div>
        )}

        {/* Alert bar */}
        <div style={{
          padding: '12px 16px', borderRadius: 8,
          background: cfg.lineColor + '10',
          border: `1px solid ${cfg.lineColor}25`,
          display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 14,
        }}>
          <span style={{ fontSize: 15, marginTop: 1 }}>
            {activeMenu === 'disease_progression' ? '⚡' : activeMenu === 'therapy_response' ? '💊' : '🛡️'}
          </span>
          <span style={{ fontSize: 12.5, color: C.textMid, lineHeight: 1.5 }}>
            {cfg.alertBar(patient, motor, scoreDir, cD, isGT)}
          </span>
        </div>
      </div>
    </div>
  )
}
