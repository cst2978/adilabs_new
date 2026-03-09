import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePatients } from '../hooks/usePatients'
import AlertBadge from './AlertBadge'
import { C } from '../utils/colors'

const TODAY = new Date().toISOString().split('T')[0]

function fmtApptDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  const today = new Date(); today.setHours(0,0,0,0)
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff <= 6) return `In ${diff} days`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function PatientOverview() {
  const { data: patients, isLoading, error } = usePatients()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [cohortFilter, setCohortFilter] = useState<'all' | 'gt' | 'ngt'>('all')

  const filtered = useMemo(() => {
    if (!patients) return []
    let list = patients
    if (query) {
      const q = query.toLowerCase()
      list = list.filter(p =>
        `${p.first_name} ${p.last_name} ${p.chart_id ?? ''}`.toLowerCase().includes(q)
      )
    }
    if (cohortFilter !== 'all') {
      list = list.filter(p =>
        cohortFilter === 'gt'
          ? p.cohort?.toLowerCase().includes('gene')
          : !p.cohort?.toLowerCase().includes('gene')
      )
    }
    // Sort by next appointment date ascending; no-appointment patients last
    return [...list].sort((a, b) => {
      if (!a.next_appointment_date && !b.next_appointment_date) return 0
      if (!a.next_appointment_date) return 1
      if (!b.next_appointment_date) return -1
      return a.next_appointment_date.localeCompare(b.next_appointment_date)
    })
  }, [patients, query, cohortFilter])

  const total = patients?.length ?? 0
  const gtCount = patients?.filter(p => p.cohort?.toLowerCase().includes('gene')).length ?? 0
  const highRisk = patients?.filter(p => p.risk_level === 'High Risk').length ?? 0
  const stable = patients?.filter(p => p.risk_level === 'Stable').length ?? 0

  return (
    <div style={{ padding: '18px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: C.textMid }}>Patients</span>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 8, padding: '7px 14px', width: 380,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search patients, chart ID, status…"
            style={{
              background: 'transparent', border: 'none',
              color: C.text, fontSize: 13, outline: 'none', flex: 1, fontFamily: 'inherit',
            }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={cohortFilter}
            onChange={e => setCohortFilter(e.target.value as 'all' | 'gt' | 'ngt')}
            style={{
              padding: '7px 12px', borderRadius: 8, border: `1px solid ${C.border}`,
              background: C.card, color: C.text, fontSize: 12, outline: 'none', fontFamily: 'inherit',
            }}
          >
            <option value="all">All Cohorts</option>
            <option value="gt">Gene Therapy</option>
            <option value="ngt">Non-Gene Therapy</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10, marginBottom: 18 }}>
        {[
          { label: 'Total Patients', value: total, color: C.blue },
          { label: 'Gene Therapy', value: gtCount, color: C.purple },
          { label: 'Non-Gene Therapy', value: total - gtCount, color: C.orange },
          { label: 'High Risk', value: highRisk, color: C.red },
          { label: 'Stable', value: stable, color: C.green },
        ].map((card, i) => (
          <div key={i} style={{
            background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '14px 16px',
          }}>
            <div style={{ fontSize: 11, color: C.textDim, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              {card.label}
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: card.color, marginTop: 2 }}>
              {isLoading ? '—' : card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: 40, textAlign: 'center', color: C.textDim }}>Loading patients…</div>
        ) : error ? (
          <div style={{ padding: 40, textAlign: 'center', color: C.red }}>
            Failed to load patients. Check backend connection.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Patient', 'Age', 'Cohort', 'Next Appointment', 'Risk', 'NSAA', 'CK', ''].map(h => (
                  <th key={h} style={{
                    padding: '9px 14px', textAlign: 'left',
                    color: C.textDim, fontWeight: 600, fontSize: 11,
                    textTransform: 'uppercase', letterSpacing: '0.4px',
                    borderBottom: `1px solid ${C.border}`,
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const isGT = p.cohort?.toLowerCase().includes('gene')
                const cohortColor = isGT ? C.purple : C.orange
                const ckHigh = (p.latest_ck ?? 0) > 15000
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/patients/${p.id}`)}
                    style={{ cursor: 'pointer', transition: 'background 0.12s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#151e33')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                  >
                    {/* Patient name */}
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%',
                          background: `linear-gradient(135deg, #1a3050, ${C.blue}40)`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, fontWeight: 700, color: C.blue, flexShrink: 0,
                        }}>
                          {p.first_name[0]}{p.last_name[0]}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: C.text }}>{p.first_name} {p.last_name}</div>
                          <div style={{ fontSize: 11, color: C.textDim }}>{p.chart_id ?? `#${p.id}`}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}`, color: C.textMid }}>{p.age ?? '—'}y</td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}` }}>
                      <span style={{ padding: '2px 9px', borderRadius: 5, fontSize: 11, fontWeight: 600, background: cohortColor + '18', color: cohortColor }}>
                        {isGT ? 'GT' : 'Non-GT'}
                      </span>
                    </td>
                    {/* Next Appointment */}
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}` }}>
                      {p.next_appointment_date ? (() => {
                        const isToday = p.next_appointment_date === TODAY
                        const label = fmtApptDate(p.next_appointment_date)
                        return (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              {isToday && (
                                <span style={{
                                  padding: '1px 6px', borderRadius: 4,
                                  background: C.orange + '25', color: C.orange,
                                  fontSize: 10, fontWeight: 700, letterSpacing: '0.3px',
                                }}>TODAY</span>
                              )}
                              <span style={{
                                fontWeight: 600,
                                color: isToday ? C.orange : C.text,
                                fontSize: 12,
                              }}>{label}</span>
                              {p.next_appointment_time && (
                                <span style={{ fontSize: 11, color: C.textDim }}>
                                  {p.next_appointment_time}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: C.textDim, marginTop: 1 }}>
                              {p.next_appointment_type}
                            </div>
                          </div>
                        )
                      })() : (
                        <span style={{ color: C.textDim, fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}` }}>
                      <AlertBadge status={p.risk_level ?? 'Stable'} small />
                    </td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}`, fontWeight: 700, color: (p.latest_nsaa ?? 99) < 10 ? C.red : C.text }}>
                      {p.latest_nsaa != null ? `${Math.round(p.latest_nsaa)}/34` : '—'}
                    </td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}`, fontWeight: 600, color: ckHigh ? C.red : C.textMid }}>
                      {p.latest_ck != null ? p.latest_ck.toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '10px 14px', borderBottom: `1px solid ${C.bg}` }}>
                      <span style={{ color: C.blue, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>View ↗</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        {!isLoading && filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: C.textDim }}>No patients match your filter.</div>
        )}
      </div>

      <div style={{ marginTop: 10, fontSize: 11, color: C.textDim, textAlign: 'right' }}>
        {filtered.length} of {total} patients
      </div>
    </div>
  )
}
