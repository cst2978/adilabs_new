import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePatientAlerts, usePatients } from '../hooks/usePatients'
import { C } from '../utils/colors'

type SideGroup = { items: SideItem[] } | 'divider'
type SideItem = { label: string; key: string; color: string; icon: React.ReactNode }

const SIDE_GROUPS: SideGroup[] = [
  {
    items: [
      {
        label: 'Command Centre', key: 'cmd', color: '#00D9A6',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
      },
      {
        label: 'Patient Registry', key: 'reg', color: '#3B8BF5',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
      },
    ],
  },
  'divider',
  {
    items: [
      {
        label: 'Biomarker Intelligence', key: 'biomarker', color: '#A57BFF',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg>,
      },
      {
        label: 'Lab Analytics', key: 'labs', color: '#00D4AA',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 3h6m-6 0v7l-4 9h14l-4-9V3"/><path d="M7 15h10"/></svg>,
      },
      {
        label: 'GTT Safety Module', key: 'safety', color: '#FF5A6E',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
      },
      {
        label: 'Functional Assessment', key: 'functional', color: '#00D9A6',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
      },
      {
        label: 'Organ Deep Dives', key: 'organs', color: '#FF9F43',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>,
      },
      {
        label: 'Medications', key: 'meds', color: '#E060A0',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.5 20H4a2 2 0 01-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 011.66.9l.82 1.2a2 2 0 001.66.9H20a2 2 0 012 2v3"/><path d="M16 19h6M19 16v6"/></svg>,
      },
    ],
  },
  'divider',
  {
    items: [
      {
        label: 'Video AI', key: 'video', color: '#3B8BF5',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
      },
      {
        label: 'Timeline', key: 'timeline', color: '#FF9F43',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
      },
      {
        label: 'Documents', key: 'docs', color: '#00D9A6',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
      },
      {
        label: 'AI Chat', key: 'chat', color: '#A57BFF',
        icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
      },
    ],
  },
]

interface Props {
  children: React.ReactNode
  patientId?: number
}

export default function Layout({ children, patientId: propPatientId }: Props) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Derive patient ID from the current URL so the sidebar always carries context forward
  const urlMatch = location.pathname.match(/^\/patients\/(\d+)/)
  const patientId = urlMatch ? parseInt(urlMatch[1]) : (propPatientId ?? undefined)

  const { data: alerts } = usePatientAlerts(patientId ?? null)
  const { data: patients = [] } = usePatients()
  const alertCount = alerts?.filter(a => a.severity === 'critical').length ?? 0
  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  // Persist the last visited patient so sidebar navigation always has context
  useEffect(() => {
    if (patientId) {
      sessionStorage.setItem('adicare_last_patient', String(patientId))
    }
  }, [patientId])

  // Effective patient ID: from URL, or last visited, or first in list (default)
  const effectivePatientId: number | undefined =
    patientId ??
    (() => {
      const stored = sessionStorage.getItem('adicare_last_patient')
      if (stored) return parseInt(stored)
      return patients[0]?.id
    })()

  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switcherSearch, setSwitcherSearch] = useState('')
  const switcherRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false)
        setSwitcherSearch('')
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  const currentPatient = (patientId ?? effectivePatientId)
    ? patients.find(p => p.id === (patientId ?? effectivePatientId))
    : null

  const filteredPatients = patients.filter(p => {
    const q = switcherSearch.toLowerCase()
    if (!q) return true
    return `${p.first_name} ${p.last_name}`.toLowerCase().includes(q) ||
      (p.chart_id ?? '').toLowerCase().includes(q) ||
      (p.cohort ?? '').toLowerCase().includes(q)
  }).slice(0, 12)

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'DR'

  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text, fontFamily: font, fontSize: 13 }}>
      {/* TOP NAV */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: C.nav, borderBottom: `1px solid ${C.border}`,
        height: 50, padding: '0 20px', position: 'sticky', top: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>DMD Clinical Hub</span>
        </div>

        {/* Center nav */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {[
            { label: 'Patients', path: '/patients' },
            { label: 'Cohort Analytics', path: null },
            { label: 'Gen AI Playground', path: null },
          ].map((tab) => {
            const active = tab.path && window.location.pathname.startsWith(tab.path)
            return (
              <button
                key={tab.label}
                onClick={() => tab.path && navigate(tab.path)}
                style={{
                  padding: '7px 18px', borderRadius: 8, border: 'none',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  background: active ? C.blueBg : 'transparent',
                  color: active ? C.blue : C.textDim,
                  fontFamily: font, transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            )
          })}

          {/* Patient Switcher — always visible once a patient context is available */}
          {effectivePatientId && (
            <div ref={switcherRef} style={{ position: 'relative', marginLeft: 6 }}>
              <button
                onClick={() => setSwitcherOpen(prev => !prev)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 8,
                  border: `1px solid ${switcherOpen ? C.blue : C.border}`,
                  background: switcherOpen ? C.blueBg : C.cardAlt,
                  color: switcherOpen ? C.blue : C.textMid,
                  fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: font,
                  transition: 'all 0.15s',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0113 0"/>
                </svg>
                {currentPatient ? `${currentPatient.first_name} ${currentPatient.last_name}` : 'Switch Patient'}
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </button>

              {switcherOpen && (
                <div style={{
                  position: 'absolute', top: 'calc(100% + 6px)', right: 0,
                  width: 280, background: C.nav, border: `1px solid ${C.border}`,
                  borderRadius: 10, boxShadow: '0 8px 32px #00000060', zIndex: 200, overflow: 'hidden',
                }}>
                  <div style={{ padding: '10px 12px', borderBottom: `1px solid ${C.border}` }}>
                    <input
                      autoFocus
                      value={switcherSearch}
                      onChange={e => setSwitcherSearch(e.target.value)}
                      placeholder="Search patient…"
                      style={{
                        width: '100%', padding: '6px 10px', borderRadius: 7,
                        border: `1px solid ${C.border}`, background: C.cardAlt,
                        color: C.text, fontSize: 12, outline: 'none', fontFamily: font,
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                    {filteredPatients.map(p => {
                      const isGT = p.cohort?.toLowerCase().includes('gene') ?? false
                      const isCurrent = p.id === (patientId ?? effectivePatientId)
                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            // Navigate to same sub-screen for new patient (e.g. /patients/2/safety → /patients/3/safety)
                            const subPath = location.pathname.replace(/^\/patients\/\d+/, '')
                            const dest = subPath && subPath !== '/' ? `/patients/${p.id}${subPath}` : `/patients/${p.id}`
                            navigate(dest)
                            setSwitcherOpen(false)
                            setSwitcherSearch('')
                          }}
                          style={{
                            padding: '10px 14px', cursor: 'pointer',
                            background: isCurrent ? C.blueBg : 'transparent',
                            borderBottom: `1px solid ${C.border}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            transition: 'background 0.1s',
                          }}
                          onMouseEnter={e => { if (!isCurrent) (e.currentTarget as HTMLElement).style.background = C.cardAlt }}
                          onMouseLeave={e => { if (!isCurrent) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                        >
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: isCurrent ? C.blue : C.text }}>
                              {p.first_name} {p.last_name}
                            </div>
                            <div style={{ fontSize: 11, color: C.textDim, marginTop: 1 }}>
                              {p.chart_id} · {p.age != null ? `${p.age}yr` : '—'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {isGT && (
                              <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: C.purple + '25', color: C.purple, fontWeight: 700 }}>GT</span>
                            )}
                            {p.risk_level === 'High Risk' && (
                              <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: C.red + '25', color: C.red, fontWeight: 700 }}>HIGH RISK</span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    {filteredPatients.length === 0 && (
                      <div style={{ padding: '20px', textAlign: 'center', color: C.textDim, fontSize: 12 }}>No patients found</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right — Doctor info + bell + avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right', lineHeight: 1.3 }}>
            <div style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>{user?.name ?? 'Doctor'}</div>
            <div style={{ fontSize: 11, color: C.textDim }}>{user?.job_title ?? ''}</div>
          </div>

          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.textMid} strokeWidth="2">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
            </svg>
            {alertCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: C.red, color: '#fff', borderRadius: '50%',
                width: 14, height: 14, fontSize: 9, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {alertCount}
              </span>
            )}
          </div>

          <div
            onClick={logout}
            title="Logout"
            style={{
              width: 32, height: 32, borderRadius: '50%',
              background: `linear-gradient(135deg, #1a3a5f, ${C.blue})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: '#fff', cursor: 'pointer',
            }}
          >
            {initials}
          </div>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 50px)' }}>
        {/* SIDEBAR */}
        <div style={{
          width: 168, background: '#0B1120', borderRight: `1px solid ${C.border}`,
          display: 'flex', flexDirection: 'column',
          paddingTop: 8, paddingBottom: 8, paddingLeft: 8, paddingRight: 8, flexShrink: 0,
          overflowY: 'auto',
        }}>
          {SIDE_GROUPS.map((group, gi) => {
            if (group === 'divider') {
              return <div key={`div-${gi}`} style={{ height: 1, background: C.border, margin: '6px 4px' }} />
            }
            return group.items.map((item) => {
              const p = location.pathname
              let isActive = false
              if (item.key === 'cmd') {
                isActive = p === `/patients/${effectivePatientId}` || (p === '/patients' && !effectivePatientId)
              } else if (item.key === 'reg') {
                isActive = p === '/patients'
              } else {
                isActive = p.includes(`/${item.key}`)
              }
              return (
                <div
                  key={item.key}
                  title={item.label}
                  onClick={() => {
                    if (item.key === 'cmd') {
                      navigate(effectivePatientId ? `/patients/${effectivePatientId}` : '/patients')
                    } else if (item.key === 'reg') {
                      navigate('/patients')
                    } else if (effectivePatientId) {
                      navigate(`/patients/${effectivePatientId}/${item.key}`)
                    } else {
                      navigate('/patients')
                    }
                  }}
                  style={{
                    width: '100%', height: 34, borderRadius: 7, marginBottom: 2,
                    display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 8,
                    cursor: 'pointer',
                    color: isActive ? item.color : C.textDim,
                    background: isActive ? item.color + '18' : 'transparent',
                    border: isActive ? `1px solid ${item.color}40` : '1px solid transparent',
                    transition: 'all 0.12s',
                    boxSizing: 'border-box',
                  }}
                  onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = '#111B2E'; (e.currentTarget as HTMLElement).style.color = '#8AA0C0' } }}
                  onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = C.textDim } }}
                >
                  {item.icon}
                  <span style={{ fontSize: 11.5, fontWeight: isActive ? 600 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.label}
                  </span>
                </div>
              )
            })
          })}
        </div>

        {/* CONTENT */}
        <div style={{ flex: 1, overflowY: 'auto', maxHeight: 'calc(100vh - 50px)' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
