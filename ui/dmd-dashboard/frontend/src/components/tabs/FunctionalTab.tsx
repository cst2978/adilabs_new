import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { C } from '../../utils/colors'
import type { PatientDetail, MotorSummary } from '../../types'

interface Props {
  patient: PatientDetail
  motor: MotorSummary | undefined
  isLoading?: boolean
}

export default function FunctionalTab({ patient, motor, isLoading }: Props) {
  const nsaa = motor?.latest_nsaa ?? null
  const sixmwt = motor?.latest_6mwt ?? null
  const gowers = motor?.latest_gowers ?? null
  const nsaaChange = motor?.nsaa_change ?? null
  const isGT = patient.cohort?.toLowerCase().includes('gene') ?? false

  const metrics = [
    {
      label: 'NSAA Score',
      value: nsaa != null ? `${Math.round(nsaa)}/34` : '—',
      pct: nsaa != null ? (nsaa / 34) * 100 : 0,
      color: nsaa != null && nsaa < 5 ? C.red : nsaa != null && nsaa < 10 ? C.orange : C.blue,
      sub: nsaaChange != null ? `${nsaaChange >= 0 ? '↑' : '↓'} ${Math.abs(nsaaChange).toFixed(0)} pts from baseline` : '',
      threshold: null,
    },
    {
      label: '6MWT Distance',
      value: sixmwt != null && sixmwt > 0 ? `${Math.round(sixmwt)}m` : 'N/A',
      pct: sixmwt != null ? Math.min(100, (sixmwt / 500) * 100) : 0,
      color: sixmwt != null && sixmwt < 300 && sixmwt > 0 ? C.red : C.blue,
      sub: sixmwt != null && sixmwt < 300 && sixmwt > 0 ? '⚠ Below 300m — ambulation at risk' : '',
      threshold: 300,
    },
    {
      label: 'Rise from Floor (Gowers)',
      value: gowers != null ? `${gowers.toFixed(1)}s` : 'Unable',
      pct: gowers != null ? Math.max(5, 100 - gowers * 7) : 0,
      color: gowers == null ? C.red : gowers > 8 ? C.orange : C.green,
      sub: gowers && gowers > 8 ? '⚠ Prolonged rise time — weakness progressing' : '',
      threshold: null,
    },
  ]

  // NSAA trajectory from motor history
  const historyByAttr = (attr: string) =>
    (motor?.history ?? [])
      .filter(t => t.attribute === attr && t.numeric_value != null)
      .slice(0, 12)
      .reverse()
      .map(t => ({ date: t.observation_date, value: t.numeric_value }))

  const nsaaHistory = historyByAttr('NSAA')
  const sixmwtHistory = historyByAttr('6MWT')

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 18 }}>
      {/* LEFT — Motor Function Summary */}
      <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '18px 20px' }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 18 }}>Motor Function Summary</div>

        {isLoading ? (
          <div style={{ color: C.textDim, textAlign: 'center', padding: 20 }}>Loading…</div>
        ) : (
          <>
            {metrics.map((m, i) => (
              <div key={i} style={{ marginBottom: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.textMid }}>{m.label}</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: m.color }}>{m.value}</span>
                </div>
                <div style={{ width: '100%', height: 5, background: '#1a2438', borderRadius: 3 }}>
                  <div style={{ width: `${m.pct}%`, height: '100%', background: m.color, borderRadius: 3, transition: 'width 0.4s' }} />
                </div>
                {m.sub && <div style={{ fontSize: 11, color: m.color, marginTop: 4 }}>{m.sub}</div>}
              </div>
            ))}

            {/* Ambulatory status */}
            <div style={{
              padding: '12px 14px', background: C.cardAlt,
              borderRadius: 8, border: `1px solid ${C.border}`, marginTop: 4,
            }}>
              <div style={{ fontSize: 11, color: C.textDim, marginBottom: 4 }}>Ambulatory Status</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>
                {patient.ambulatory_status ?? 'Unknown'}
              </div>
            </div>
          </>
        )}
      </div>

      {/* RIGHT — Charts */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* NSAA Chart */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 20px' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 14 }}>NSAA Trajectory</div>
          {nsaaHistory.length > 1 ? (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={nsaaHistory} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false} />
                <YAxis domain={[0, 34]} tick={{ fontSize: 10, fill: C.textDim }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="value" stroke={isGT ? C.green : C.blue} strokeWidth={2.5}
                  dot={{ fill: isGT ? C.green : C.blue, r: 4, stroke: C.bg, strokeWidth: 2 }} name="NSAA" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.textDim, fontSize: 12 }}>
              {nsaa != null ? `Latest NSAA: ${Math.round(nsaa)}/34 — Historical data pending` : 'No NSAA data available'}
            </div>
          )}
        </div>

        {/* 6MWT Chart */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>6-Minute Walk Test</div>
            {sixmwt !== null && sixmwt < 300 && sixmwt > 0 && (
              <span style={{ fontSize: 11, color: C.red, background: C.redBg, padding: '3px 8px', borderRadius: 5 }}>
                ⚠ HIGH RISK — Below 300m
              </span>
            )}
          </div>
          {sixmwtHistory.length > 1 ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={sixmwtHistory} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.textDim }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
                <ReferenceLine y={300} stroke={C.red} strokeDasharray="4 2" label={{ value: '300m threshold', fill: C.red, fontSize: 10 }} />
                <Line type="monotone" dataKey="value" stroke={C.orange} strokeWidth={2.5}
                  dot={{ fill: C.orange, r: 4, stroke: C.bg, strokeWidth: 2 }} name="6MWT (m)" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.textDim, fontSize: 12 }}>
              {sixmwt != null ? `Latest 6MWT: ${Math.round(sixmwt)}m — Historical data pending` : 'No 6MWT data available'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
