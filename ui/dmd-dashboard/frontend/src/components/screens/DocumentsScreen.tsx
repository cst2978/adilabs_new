import { useParams } from 'react-router-dom'

// ── Color constants (spec) ────────────────────────────────────────────────────
const BG     = '#060A12'
const CARD   = '#0E1729'
const BORDER = '#1A2540'
const GREEN  = '#00D9A6'
const RED    = '#FF5A6E'
const ORANGE = '#FF9F43'
const BLUE   = '#3B8BF5'
const PURPLE = '#A57BFF'
const TEXT   = '#E0E6EF'
const MID    = '#8AA0C0'
const DIM    = '#5A7094'

// ── Types ─────────────────────────────────────────────────────────────────────
interface DocCard {
  tag: string
  tagColor: string
  anomaly?: boolean
  date: string
  title: string
  summary: string
  entityTags: string[]
  entityCount: number
  entityColor: string
  bottomRight: { label: string; color: string }
}

// ── Static document data ──────────────────────────────────────────────────────
const DOCUMENTS: DocCard[] = [
  {
    tag: 'CLINICAL NOTE',
    tagColor: GREEN,
    date: 'Feb 8, 2024',
    title: '6-Month Post-GTT Evaluation',
    summary:
      '6-month post-gene therapy evaluation. NSAA improved 24→30 points. ALT normalized. Troponin resolved to 4 ng/L from peak of 79.',
    entityTags: ['💪 Response', '🦴 Meds', '❤️ Safety'],
    entityCount: 12,
    entityColor: GREEN,
    bottomRight: { label: 'Auto-routed: ✓', color: GREEN },
  },
  {
    tag: 'LAB PDF',
    tagColor: RED,
    anomaly: true,
    date: 'Nov 21, 2023',
    title: 'SL12 Safety Laboratory Panel',
    summary:
      'SL12 safety labs. Troponin 79 ng/L (5.6× ULN). ALT 338 U/L (6.1× ULN). Platelets stable at 386K — does not meet TMA criteria.',
    entityTags: ['❤️ Safety', '⚠️ ANOMALY', '🫀 Liver'],
    entityCount: 8,
    entityColor: ORANGE,
    bottomRight: { label: 'Anomaly flagged: ⚠️', color: RED },
  },
  {
    tag: 'GENETIC REPORT',
    tagColor: PURPLE,
    date: 'Jul 1, 2022',
    title: 'Genetic Diagnosis — Exon 41',
    summary:
      'Exon 41 c.5868G>A (p.Trp1956*) nonsense variant confirmed. DMD diagnosis established. Patient determined eligible for gene therapy based on reading frame analysis.',
    entityTags: ['🧬 Genetics', '💉 GTT Eligibility'],
    entityCount: 3,
    entityColor: BLUE,
    bottomRight: { label: 'Auto-routed: ✓', color: GREEN },
  },
]

const GENERATE_BUTTONS = [
  'FDA IND Safety Report',
  'IRB Continuing Review',
  'Sponsor Data Package',
]

// ── Component ─────────────────────────────────────────────────────────────────
export default function DocumentsScreen() {
  const { id: patientId } = useParams<{ id: string }>()

  return (
    <div style={{ background: BG, minHeight: '100vh', padding: '32px 28px', fontFamily: 'inherit' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: TEXT, marginBottom: 4 }}>
          📋 Documents
        </div>
        <div style={{ fontSize: 13, color: MID }}>
          Clinical Records &amp; AI Entity Extraction · Patient P-{patientId}
        </div>
      </div>

      {/* ── Intelligence summary banner ── */}
      <div style={{
        background: CARD,
        borderLeft: `3px solid ${GREEN}`,
        borderRadius: 10,
        padding: '14px 20px',
        marginBottom: 24,
        fontSize: 13,
        color: MID,
        lineHeight: 1.5,
      }}>
        4 documents · 23 entities extracted · 18 auto-routed to organ × dimension · 2 anomalies flagged
      </div>

      {/* ── Document cards ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28 }}>
        {DOCUMENTS.map((doc, i) => (
          <div
            key={i}
            style={{
              background: CARD,
              border: `1px solid ${BORDER}`,
              borderRadius: 12,
              padding: '18px 20px',
            }}
          >
            {/* Card top row: tag + anomaly badge + date */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.8px',
                color: doc.tagColor,
                background: doc.tagColor + '1A',
                border: `1px solid ${doc.tagColor}40`,
                borderRadius: 5,
                padding: '3px 9px',
              }}>
                {doc.tag}
              </span>
              {doc.anomaly && (
                <span style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.5px',
                  color: RED,
                  background: RED + '1A',
                  border: `1px solid ${RED}40`,
                  borderRadius: 5,
                  padding: '3px 9px',
                }}>
                  ⚠️ ANOMALY DETECTED
                </span>
              )}
              <span style={{ marginLeft: 'auto', fontSize: 11, color: DIM }}>{doc.date}</span>
            </div>

            {/* Title */}
            <div style={{ fontSize: 15, fontWeight: 700, color: TEXT, marginBottom: 8 }}>
              {doc.title}
            </div>

            {/* Summary */}
            <div style={{ fontSize: 13, color: MID, lineHeight: 1.6, marginBottom: 12 }}>
              {doc.summary}
            </div>

            {/* Entity tags */}
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 14 }}>
              {doc.entityTags.map((tag, ti) => (
                <span key={ti} style={{
                  fontSize: 11,
                  color: MID,
                  background: '#1A2540',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 20,
                  padding: '3px 10px',
                }}>
                  {tag}
                </span>
              ))}
            </div>

            {/* Bottom row: entities extracted + auto-route / anomaly */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: `1px solid ${BORDER}`,
              paddingTop: 10,
              fontSize: 12,
            }}>
              <span style={{ color: doc.entityColor, fontWeight: 600 }}>
                Entities extracted: {doc.entityCount}
              </span>
              <span style={{ color: doc.bottomRight.color, fontWeight: 600 }}>
                {doc.bottomRight.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ── L3 AI generate panel ── */}
      <div style={{
        background: CARD,
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: '18px 20px',
      }}>
        <div style={{ fontSize: 13, color: MID, marginBottom: 14 }}>
          AI-generate clinical documents:
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {GENERATE_BUTTONS.map((label) => (
            <button
              key={label}
              style={{
                background: PURPLE,
                color: '#000',
                borderRadius: 8,
                padding: '8px 16px',
                fontWeight: 700,
                fontSize: 13,
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
