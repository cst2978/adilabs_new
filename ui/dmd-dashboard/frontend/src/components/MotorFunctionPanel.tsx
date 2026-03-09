import { C } from '../utils/colors'
import { getMotorAlertText } from '../utils/alertLogic'
import type { MotorSummary } from '../types'

interface Props {
  motor: MotorSummary | undefined
  isLoading?: boolean
}

export default function MotorFunctionPanel({ motor, isLoading }: Props) {
  const nsaa = motor?.latest_nsaa ?? null
  const sixmwt = motor?.latest_6mwt ?? null
  const gowers = motor?.latest_gowers ?? null
  const nsaaChange = motor?.nsaa_change ?? null
  const alert = getMotorAlertText(nsaa, sixmwt)

  const metrics = [
    {
      label: 'NSAA Score',
      value: nsaa != null ? `${Math.round(nsaa)}/34` : '—',
      pct: nsaa != null ? (nsaa / 34) * 100 : 0,
      color: nsaa != null && nsaa < 5 ? C.red : nsaa != null && nsaa < 10 ? C.orange : C.blue,
      sub: nsaaChange != null ? `${nsaaChange >= 0 ? '↑' : '↓'} ${Math.abs(nsaaChange).toFixed(0)} pts vs previous` : '',
    },
    {
      label: '6MWT Distance',
      value: sixmwt != null && sixmwt > 0 ? `${Math.round(sixmwt)}m` : 'N/A',
      pct: sixmwt != null ? Math.min(100, (sixmwt / 500) * 100) : 0,
      color: sixmwt != null && sixmwt < 300 && sixmwt > 0 ? C.red : C.blue,
      sub: sixmwt != null && sixmwt < 300 && sixmwt > 0 ? '⚠ Below 300m threshold' : '',
    },
    {
      label: 'Rise from Floor (Gowers)',
      value: gowers != null ? `${gowers.toFixed(1)}s` : 'Unable',
      pct: gowers != null ? Math.max(10, 100 - gowers * 7) : 0,
      color: gowers == null ? C.red : gowers > 8 ? C.orange : C.green,
      sub: '',
    },
  ]

  return (
    <div style={{
      background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 20px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Motor Function</span>
        {alert && (
          <div style={{
            fontSize: 11, color: C.orange, background: C.orange + '15',
            padding: '3px 10px', borderRadius: 5, border: `1px solid ${C.orange}30`,
          }}>
            {alert}
          </div>
        )}
      </div>

      {isLoading ? (
        <div style={{ color: C.textDim, fontSize: 12, textAlign: 'center', padding: 12 }}>Loading…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
          {metrics.map((m, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: C.textMid }}>{m.label}</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: m.color }}>{m.value}</span>
              </div>
              <div style={{ width: '100%', height: 4, background: '#1a2438', borderRadius: 2 }}>
                <div style={{
                  width: `${m.pct}%`, height: '100%',
                  background: m.color, borderRadius: 2,
                  transition: 'width 0.4s',
                }} />
              </div>
              {m.sub && <div style={{ fontSize: 10, color: m.color, marginTop: 3 }}>{m.sub}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
