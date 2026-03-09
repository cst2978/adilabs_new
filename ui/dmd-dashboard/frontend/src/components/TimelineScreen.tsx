import { useParams } from 'react-router-dom'
import { C } from '../utils/colors'

// ─── Constants ────────────────────────────────────────────────────────────────

const BG       = '#060A12'
const CARD     = '#0E1729'
const BORDER   = '#1A2540'
const GREEN    = '#00D9A6'
const RED      = '#FF5A6E'
const ORANGE   = '#FF9F43'
const BLUE     = '#3B8BF5'
const PURPLE   = '#A57BFF'
const TEXT     = '#E0E6EF'
const TEXT_MID = '#8AA0C0'
const TEXT_DIM = '#5A7094'

// ─── Mock Data — in production these come from Snowflake ─────────────────────

const EVENTS = [
  {
    date:   'Jul 1, 2022',
    icon:   '🧬',
    color:  '#5A7094',
    label:  'Diagnosis',
    detail: 'Age 5 · Exon 41 c.5868G>A nonsense variant confirmed. Eligible for gene therapy.',
  },
  {
    date:   'Aug 3, 2023',
    icon:   '💪',
    color:  '#5A7094',
    label:  'Baseline Motor Assessment',
    detail: 'NSAA 24 · TTS 3.7s · 6MWT 403m · Prednisone 20mg',
  },
  {
    date:   'Aug 18, 2023',
    icon:   '💉',
    color:  BLUE,
    label:  'GTT Day 0 — Gene Therapy',
    detail: 'Gene therapy administered. Prednisone ↑ to 28mg immunosuppression.',
  },
  {
    date:   'Aug–Oct 2023',
    icon:   '📉',
    color:  GREEN,
    label:  'ALT Recovery',
    detail: 'ALT declined 616→132 over 8 weeks. GGT remained stable throughout.',
  },
  {
    date:   'Oct 23, 2023',
    icon:   '💊',
    color:  ORANGE,
    label:  'Steroid Taper',
    detail: 'Prednisone 28→19.5mg. ALT rebound observed at SL9.',
  },
  {
    date:   'Nov 21, 2023',
    icon:   '❤️',
    color:  RED,
    label:  'Troponin Spike — SL12',
    detail: 'Troponin 79 ng/L (5.6× ULN). Delayed myocarditis pattern. Resolved by 6m.',
  },
  {
    date:   'Nov 30, 2023',
    icon:   '💪',
    color:  GREEN,
    label:  '3-Month Motor Assessment',
    detail: 'NSAA 25. 6MWT 467m (+16%). Positive early response signal.',
  },
  {
    date:   'Feb 8, 2024',
    icon:   '🌟',
    color:  GREEN,
    label:  '6-Month Motor Assessment',
    detail: 'NSAA 30! CK ↓87% from peak. Troponin resolved to 4. Strong responder.',
  },
  {
    date:   'Mar 15, 2024',
    icon:   '💊',
    color:  PURPLE,
    label:  'Vamorolone Switch',
    detail: 'Switched to Vamorolone 56mg (bone-sparing). Previous: Prednisone 19.5mg.',
  },
  {
    date:   'Feb 2024',
    icon:   '🦴',
    color:  RED,
    label:  'Low Bone Density — NEW',
    detail: 'New comorbidity. DEXA overdue. Vitamin D never checked. All bone labs missing.',
  },
]

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TimelineScreen() {
  const { id: patientId } = useParams<{ id?: string }>()

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font, background: BG }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: TEXT }}>📅 Clinical Timeline</div>
        <div style={{ fontSize: 12, color: TEXT_DIM, marginTop: 2 }}>
          GTT-Anchored Event History · Patient {patientId ? `P-${patientId}` : '—'}
        </div>
      </div>

      {/* ── Vertical Timeline ── */}
      <div style={{ position: 'relative', paddingLeft: 60 }}>

        {/* Vertical spine line */}
        <div style={{
          position: 'absolute',
          left: 19,
          top: 20,
          bottom: 20,
          width: 2,
          background: BORDER,
          borderRadius: 1,
        }} />

        {EVENTS.map((evt, idx) => (
          <div key={idx} style={{ position: 'relative', marginBottom: 20 }}>

            {/* Circle node */}
            <div style={{
              position: 'absolute',
              left: -41,
              top: 0,
              width: 40, height: 40,
              borderRadius: '50%',
              background: evt.color + '20',
              border: `2px solid ${evt.color}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18,
              boxShadow: `0 0 10px ${evt.color}30`,
              zIndex: 1,
            }}>
              {evt.icon}
            </div>

            {/* Content card */}
            <div style={{
              background: CARD,
              borderRadius: 10,
              border: `1px solid ${BORDER}`,
              borderLeft: `3px solid ${evt.color}`,
              padding: '12px 16px',
            }}>
              {/* Date */}
              <div style={{ fontSize: 10, color: TEXT_DIM, marginBottom: 3 }}>{evt.date}</div>

              {/* Label */}
              <div style={{ fontSize: 14, fontWeight: 700, color: TEXT, marginBottom: 4 }}>{evt.label}</div>

              {/* Detail */}
              <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.6, marginBottom: 8 }}>{evt.detail}</div>

              {/* Event type badge */}
              <span style={{
                fontSize: 9, padding: '2px 8px', borderRadius: 3, fontWeight: 700,
                background: evt.color + '18', color: evt.color,
                letterSpacing: '0.4px',
              }}>
                {evt.label.includes('Assessment') ? 'MOTOR ASSESSMENT'
                  : evt.label.includes('Gene') ? 'GENE THERAPY'
                  : evt.label.includes('Troponin') ? 'CARDIAC EVENT'
                  : evt.label.includes('Taper') || evt.label.includes('Switch') ? 'MEDICATION CHANGE'
                  : evt.label.includes('ALT') ? 'LAB RECOVERY'
                  : evt.label.includes('Bone') ? 'NEW COMORBIDITY'
                  : evt.label.includes('Diagnosis') ? 'DIAGNOSIS'
                  : 'EVENT'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ── L2 / L3 Bottom Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 28 }}>

        {/* L2 — Predicted Events */}
        <div style={{ background: ORANGE + '08', borderRadius: 10, border: `1px solid ${ORANGE}25`, borderLeft: `3px solid ${ORANGE}`, padding: '14px 16px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 8 }}>L2 · Next Predicted Events</div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {[
              'Bone intervention needed in ~4 weeks (fracture risk window).',
              'Echo overdue — schedule within 2 weeks.',
              'Next motor assessment due: May 2024.',
            ].map((item, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                <span style={{ color: ORANGE, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>›</span>
                <span style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.6 }}>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* L3 — Recommended Action */}
        <div style={{ background: GREEN + '06', borderRadius: 10, border: `1px solid ${GREEN}25`, borderLeft: `3px solid ${GREEN}`, padding: '14px 16px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: GREEN, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 8 }}>L3 · Recommended Action</div>
          <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.7, marginBottom: 12 }}>
            Auto-schedule bone panel + DEXA + Echo as a single appointment bundle.
          </div>
          <button style={{
            padding: '8px 18px', borderRadius: 7,
            background: GREEN, color: '#000',
            fontWeight: 700, fontSize: 12,
            border: 'none', cursor: 'pointer',
            fontFamily: font,
            boxShadow: `0 0 12px ${GREEN}40`,
          }}>
            Schedule All
          </button>
        </div>

      </div>
    </div>
  )
}
