import React from 'react'
import { useParams } from 'react-router-dom'
import { usePatient } from '../hooks/usePatients'
import { C } from '../utils/colors'

// ── Local color constants matching GTT Safety palette ──────────────────────
const S = {
  bg:       '#060A12',
  card:     '#0E1729',
  border:   '#1A2540',
  green:    '#00D9A6',
  red:      '#FF5A6E',
  orange:   '#FF9F43',
  blue:     '#3B8BF5',
  purple:   '#A57BFF',
  pink:     '#E060A0',
  text:     '#E0E6EF',
  textMid:  '#8AA0C0',
  textDim:  '#5A7094',
} as const

// ── Types ──────────────────────────────────────────────────────────────────

interface CheckRow {
  name: string
  value: string
  status: string
  statusColor: string
  bg: string
}

interface Monitor {
  icon: string
  title: string
  color: string
  statusLabel: string
  statusIsRed?: boolean
  statusIsOrange?: boolean
  checks: CheckRow[]
  l2: string
  l3: string
}

// ── Monitor data ───────────────────────────────────────────────────────────

const MONITORS: Monitor[] = [
  {
    icon: '🫀',
    title: 'Hepatotoxicity',
    color: S.red,
    statusLabel: 'RESOLVED',
    checks: [
      { name: 'ALT',                   value: '145 U/L',          status: '2.6× ULN',  statusColor: S.orange, bg: '#FF9F4310' },
      { name: 'ALT Trend',             value: '↓ declining',      status: 'GOOD',       statusColor: S.green,  bg: '#00D9A608' },
      { name: 'GGT (cholestatic?)',     value: '9 (normal)',       status: 'NO',         statusColor: S.green,  bg: '#00D9A608' },
      { name: 'Bilirubin',             value: '— never measured', status: 'GAP',        statusColor: S.red,    bg: '#FF5A6E10' },
      { name: 'Albumin',               value: '— never measured', status: 'GAP',        statusColor: S.red,    bg: '#FF5A6E10' },
      { name: 'PT/INR',                value: '— never measured', status: 'GAP',        statusColor: S.red,    bg: '#FF5A6E10' },
    ],
    l2: 'ALT predicted to normalize in ~12 weeks based on current trajectory. <5% probability of cholestatic progression given GGT stability.',
    l3: 'Auto-order Bilirubin + Albumin + PT/INR to complete hepatotoxicity safety panel and close monitoring gaps.',
  },
  {
    icon: '❤️',
    title: 'Myocarditis',
    color: S.orange,
    statusLabel: 'RESOLVED',
    checks: [
      { name: 'Troponin (current)', value: '4 ng/L',          status: 'NORMAL',   statusColor: S.green,  bg: '#00D9A608' },
      { name: 'Peak Troponin',      value: '79 at SL12',      status: 'RESOLVED', statusColor: S.green,  bg: '#FF9F4315' },
      { name: 'BNP',                value: '— never ordered', status: 'GAP',      statusColor: S.red,    bg: '#FF5A6E10' },
      { name: 'ECG / Echo',         value: '— never done',    status: 'GAP',      statusColor: S.red,    bg: '#FF5A6E10' },
    ],
    l2: '90% probability no recurrence. The delayed spike pattern (SL12) is atypical — likely immune-mediated transient myocarditis rather than structural cardiomyopathy.',
    l3: 'Schedule Echo within 2 weeks. Order BNP baseline. Monitor Troponin monthly for next 3 months.',
  },
  {
    icon: '🛡',
    title: 'TMA (Cross-Organ)',
    color: S.blue,
    statusLabel: 'NOT DETECTED',
    checks: [
      { name: '↑ Troponin',            value: '4 (normal)',       status: 'OK',  statusColor: S.green, bg: '#00D9A608' },
      { name: '↓ Platelets',           value: '275K (normal)',    status: 'OK',  statusColor: S.green, bg: '#00D9A608' },
      { name: '↑ LDH',                 value: '— never measured', status: 'GAP', statusColor: S.red,   bg: '#FF5A6E10' },
      { name: '↓ Complement C3/C4',    value: '— never measured', status: 'GAP', statusColor: S.red,   bg: '#FF5A6E10' },
    ],
    l2: 'Platelet stability during troponin spike argues against TMA pattern. However, assessment is incomplete without LDH and complement data.',
    l3: 'Order LDH + C3 + C4 to complete TMA cross-organ safety assessment.',
  },
  {
    icon: '🔬',
    title: 'Immune Rejection',
    color: S.purple,
    statusLabel: 'UNKNOWN',
    statusIsRed: true,
    checks: [
      { name: 'AAV Vector DNA',       value: 'never tested', status: '❌', statusColor: S.red, bg: '#FF5A6E10' },
      { name: 'T-cell Response',      value: 'never tested', status: '❌', statusColor: S.red, bg: '#FF5A6E10' },
      { name: 'Anti-AAV Antibodies',  value: 'never tested', status: '❌', statusColor: S.red, bg: '#FF5A6E10' },
    ],
    l2: '⚠️ CANNOT ASSESS immune rejection status. This is the single largest data gap in this patient\'s monitoring protocol. Immune rejection is the primary safety concern post-GTT.',
    l3: '⚡ CRITICAL: Order AAV vector DNA PCR + T-cell response assay + Anti-AAV antibody titers immediately. All three must be ordered as a panel.',
  },
  {
    icon: '💊',
    title: 'Steroid Toxicity',
    color: S.pink,
    statusLabel: 'INCOMPLETE',
    statusIsOrange: true,
    checks: [
      { name: '🦴 DEXA Bone Density', value: 'Low density flagged', status: 'OVERDUE', statusColor: S.orange, bg: '#FF9F4315' },
      { name: '🦴 Vitamin D',         value: 'never checked',        status: '❌',      statusColor: S.red,    bg: '#FF5A6E10' },
      { name: '🧪 HbA1C',             value: 'never tested',         status: '❌',      statusColor: S.red,    bg: '#FF5A6E10' },
      { name: '🧪 Lipid Panel',        value: 'never tested',         status: '❌',      statusColor: S.red,    bg: '#FF5A6E10' },
      { name: '💊 Steroid Switch',     value: 'Vamorolone 3/15/24',   status: '✓ DONE', statusColor: S.green,  bg: '#00D9A608' },
    ],
    l2: '35% probability HbA1C >5.7% given 8+ months of steroid exposure. Fracture risk increases ~4% per month without Vitamin D supplementation.',
    l3: 'Order complete bone panel + HbA1C + lipid panel. Schedule DEXA scan. Review Vitamin D supplementation protocol.',
  },
]

// ── Sub-components ─────────────────────────────────────────────────────────

function StatusBadge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.06em',
        color,
        background: bg,
        border: `1px solid ${color}44`,
      }}
    >
      {label}
    </span>
  )
}

function L2Panel({ text }: { text: string }) {
  return (
    <div
      style={{
        borderLeft: `3px solid ${S.orange}`,
        background: '#111B2E',
        borderRadius: '0 6px 6px 0',
        padding: '10px 14px',
        marginTop: 10,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, color: S.orange, marginBottom: 4, letterSpacing: '0.06em' }}>
        L2 · PREDICTIVE INSIGHT
      </div>
      <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.6 }}>{text}</div>
    </div>
  )
}

function L3Panel({ text, onApprove }: { text: string; onApprove?: () => void }) {
  return (
    <div
      style={{
        borderLeft: `3px solid ${S.purple}`,
        background: '#111B2E',
        borderRadius: '0 6px 6px 0',
        padding: '10px 14px',
        marginTop: 8,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: S.purple, marginBottom: 4, letterSpacing: '0.06em' }}>
          L3 · AUTONOMOUS ACTION
        </div>
        <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.6 }}>{text}</div>
      </div>
      <button
        onClick={onApprove}
        style={{
          flexShrink: 0,
          marginTop: 18,
          padding: '6px 14px',
          background: S.purple,
          color: '#000',
          fontWeight: 700,
          fontSize: 12,
          border: 'none',
          borderRadius: 6,
          cursor: 'pointer',
          letterSpacing: '0.04em',
          whiteSpace: 'nowrap',
        }}
      >
        Approve
      </button>
    </div>
  )
}

function MonitorCard({ monitor }: { monitor: Monitor }) {
  const badgeColor = monitor.statusIsRed
    ? S.red
    : monitor.statusIsOrange
    ? S.orange
    : S.green
  const badgeBg = monitor.statusIsRed
    ? '#FF5A6E18'
    : monitor.statusIsOrange
    ? '#FF9F4318'
    : '#00D9A618'

  return (
    <div
      style={{
        borderLeft: `4px solid ${monitor.color}`,
        background: S.card,
        borderRadius: '0 10px 10px 0',
        padding: '16px 20px',
        marginBottom: 16,
      }}
    >
      {/* Card header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: S.text }}>
          {monitor.icon} {monitor.title}
        </span>
        <StatusBadge label={monitor.statusLabel} color={badgeColor} bg={badgeBg} />
      </div>

      {/* Check rows */}
      <div style={{ borderRadius: 6, overflow: 'hidden', border: `1px solid ${S.border}` }}>
        {/* Column headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 120px',
            padding: '6px 12px',
            background: '#0A1220',
            borderBottom: `1px solid ${S.border}`,
          }}
        >
          {['CHECK', 'VALUE', 'STATUS'].map(h => (
            <span key={h} style={{ fontSize: 10, fontWeight: 700, color: S.textDim, letterSpacing: '0.08em' }}>
              {h}
            </span>
          ))}
        </div>

        {monitor.checks.map((row, i) => (
          <div
            key={i}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 120px',
              padding: '8px 12px',
              background: row.bg,
              borderBottom: i < monitor.checks.length - 1 ? `1px solid ${S.border}` : 'none',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 12, color: S.textMid }}>{row.name}</span>
            <span style={{ fontSize: 12, color: S.text }}>{row.value}</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: row.statusColor }}>{row.status}</span>
          </div>
        ))}
      </div>

      <L2Panel text={monitor.l2} />
      <L3Panel text={monitor.l3} />
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

export default function GTTSafetyModule() {
  const { id } = useParams<{ id: string }>()
  const patientId = id ? parseInt(id, 10) : null
  const { data: patient } = usePatient(patientId)

  return (
    <div
      style={{
        minHeight: '100vh',
        background: S.bg,
        padding: '28px 32px',
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
        color: S.text,
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 28,
          paddingBottom: 20,
          borderBottom: `1px solid ${S.border}`,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: S.text, letterSpacing: '-0.02em' }}>
            🛡 GTT Safety Module
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: S.textMid }}>
            Gene Therapy Adverse Event Monitoring · Patient P-{id}
            {patient && (
              <span style={{ color: S.textDim, marginLeft: 8 }}>
                — {patient.first_name} {patient.last_name}
              </span>
            )}
          </p>
        </div>
        <StatusBadge label="MONITORING ACTIVE" color={S.green} bg="#00D9A618" />
      </div>

      {/* ── Monitor cards ── */}
      <div style={{ marginBottom: 28 }}>
        {MONITORS.map(monitor => (
          <MonitorCard key={monitor.title} monitor={monitor} />
        ))}
      </div>

      {/* ── Bottom summary L2 ── */}
      <div
        style={{
          borderLeft: `3px solid ${S.orange}`,
          background: '#111B2E',
          borderRadius: '0 10px 10px 0',
          padding: '14px 18px',
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: S.orange, marginBottom: 6, letterSpacing: '0.06em' }}>
          L2 · OVERALL SAFETY INTELLIGENCE
        </div>
        <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.65 }}>
          3 of 5 safety monitors have critical data gaps. Immune rejection status is completely unknown — highest priority
          gap. Overall safety profile: cautiously improving with 2 resolved critical events.
        </div>
      </div>

      {/* ── Bottom summary L3 ── */}
      <div
        style={{
          borderLeft: `3px solid ${S.purple}`,
          background: '#111B2E',
          borderRadius: '0 10px 10px 0',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 16,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: S.purple, marginBottom: 6, letterSpacing: '0.06em' }}>
            L3 · AUTONOMOUS ACTION SUMMARY
          </div>
          <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.65 }}>
            Generate comprehensive GTT Safety Report for IRB submission. Approve all pending lab orders as a bundle.
          </div>
        </div>
        <button
          style={{
            flexShrink: 0,
            marginTop: 20,
            padding: '8px 18px',
            background: S.purple,
            color: '#000',
            fontWeight: 700,
            fontSize: 13,
            border: 'none',
            borderRadius: 7,
            cursor: 'pointer',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}
        >
          Approve All Orders
        </button>
      </div>
    </div>
  )
}
