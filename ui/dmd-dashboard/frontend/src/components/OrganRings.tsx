import { C } from '../utils/colors'
import type { OrganScore, OrganKey } from '../utils/organScores'

interface Props {
  organs: OrganScore[]
  selected: OrganKey | null
  onSelect: (key: OrganKey) => void
}

// ── SVG organ icons (anatomical style) ───────────────────────────────────────
const ORGAN_SVG: Record<OrganKey, React.ReactNode> = {
  muscle: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M7 4c0 0-2 1.5-2 5 0 2 1 3.5 2 4.5L6 20h12l-1-6.5c1-1 2-2.5 2-4.5 0-3.5-2-5-2-5L14 6l-2 1.5L10 6 7 4z" fill="currentColor" opacity="0.85"/>
      <path d="M10 6 C 9 8 9 10 12 10 C 15 10 15 8 14 6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
    </svg>
  ),
  liver: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M4 10 C 4 6 7 4 10 4 C 12 4 13.5 5 14.5 6.5 C 15.5 5 17 4 19 4 C 21 4 22 5.5 22 7.5 C 22 11 19 14 16 15.5 C 14 16.5 11.5 16.5 10 15.5 C 7 14 4 12.5 4 10 Z" fill="currentColor" opacity="0.85"/>
    </svg>
  ),
  heart: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M12 21s-9-5.5-9-11.5C3 6 5.5 4 8 4c1.5 0 3 .8 4 2 1-1.2 2.5-2 4-2 2.5 0 5 2 5 5.5C21 15.5 12 21 12 21z" fill="currentColor" opacity="0.9"/>
      <path d="M8 11 L10 13 L13 9" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.6"/>
    </svg>
  ),
  bone: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M8 6a2 2 0 1 0-2 2c.4 0 .8-.1 1.1-.3L12 13.2l4.9-5.5c.3.2.7.3 1.1.3a2 2 0 1 0-2-2c0 .4.1.8.3 1.1L12 11.2 7.7 7.1C7.9 6.8 8 6.4 8 6z" fill="currentColor" opacity="0.85"/>
      <path d="M7.7 16.9C7.4 16.6 7 16.5 6.5 16.5A2 2 0 1 0 8.5 18.5c0-.5-.2-.9-.5-1.2L12 12.8l4 4.5c-.3.3-.5.7-.5 1.2a2 2 0 1 0 2-2c-.5 0-.9.1-1.2.4L12 12.8l-4.3 4.1z" fill="currentColor" opacity="0.85"/>
    </svg>
  ),
  kidney: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M8 4C5.5 4 4 6 4 8.5 4 13 7 18 9.5 19.5 10.5 20 11.5 20 12 19.5c.5-.5.5-1.5 0-2.5C10.5 15 10 13 10.5 11 11 9 12 8 12 8c0-2.5-1.5-4-4-4z" fill="currentColor" opacity="0.85"/>
      <path d="M16 4c2.5 0 4 2 4 4.5 0 4.5-3 9.5-5.5 11-.5.5-1 .5-1.5 0-.5-.5-.5-1.5 0-2.5 1.5-2 2-4 1.5-6-.5-2-1.5-3-1.5-3 0-2.5 1.5-4 4-4z" fill="currentColor" opacity="0.65"/>
    </svg>
  ),
  blood: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M12 3 C 12 3 5 10 5 15 A 7 7 0 0 0 19 15 C 19 10 12 3 12 3 Z" fill="currentColor" opacity="0.85"/>
      <path d="M9 16 C 9 18 10.5 19.5 12 19.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
    </svg>
  ),
  endocrine: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M9 3h6v2l2 3v8l-2 3H9l-2-3V8l2-3V3z" fill="currentColor" opacity="0.85"/>
      <path d="M12 9v6M9.5 12h5" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
      <circle cx="12" cy="12" r="2" fill="white" opacity="0.25"/>
    </svg>
  ),
  immune: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
      <path d="M12 3 L20 7 V 13 C 20 17 16.5 20.5 12 22 C 7.5 20.5 4 17 4 13 V 7 L 12 3 Z" fill="currentColor" opacity="0.85"/>
      <path d="M9 12 L11 14 L15 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    </svg>
  ),
}

const R = 28
const CIRC = 2 * Math.PI * R

function OrganCard({ organ, isSelected, onClick }: {
  organ: OrganScore
  isSelected: boolean
  onClick: () => void
}) {
  const filled = (organ.score / 100) * CIRC
  const gap = CIRC - filled
  const statusLabel =
    organ.score >= 85 ? 'Stable' :
    organ.score >= 65 ? 'Watch' :
    organ.score >= 45 ? 'At Risk' : 'Critical'
  const statusText = organ.signals.length > 0
    ? organ.signals[0].split(' ').slice(0, 2).join(' ')
    : statusLabel

  return (
    <div
      onClick={onClick}
      style={{
        flex: 1,
        minWidth: 80,
        background: isSelected ? organ.color + '18' : C.cardAlt,
        border: `1px solid ${isSelected ? organ.color + '80' : C.border}`,
        borderRadius: 10, padding: '10px 6px 8px',
        textAlign: 'center', cursor: 'pointer',
        transition: 'all 0.15s',
        boxShadow: isSelected ? `0 0 20px ${organ.color}20` : 'none',
      }}
      onMouseEnter={e => {
        if (!isSelected) {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = organ.color + '55'
          el.style.background = organ.color + '0d'
        }
      }}
      onMouseLeave={e => {
        if (!isSelected) {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = C.border
          el.style.background = C.cardAlt
        }
      }}
    >
      {/* SVG Ring with organ icon in center */}
      <div style={{ position: 'relative', width: 62, height: 62, margin: '0 auto 6px' }}>
        <svg width="62" height="62" viewBox="0 0 62 62" style={{ position: 'absolute', inset: 0 }}>
          {/* Track ring */}
          <circle cx="31" cy="31" r={R} fill="none" stroke={C.border} strokeWidth="3" />
          {/* Score arc */}
          <circle
            cx="31" cy="31" r={R}
            fill="none"
            stroke={organ.color}
            strokeWidth="3"
            strokeDasharray={`${filled.toFixed(1)} ${gap.toFixed(1)}`}
            strokeDashoffset={CIRC / 4}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
        </svg>
        {/* Organ icon centered */}
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: organ.color,
        }}>
          {ORGAN_SVG[organ.key]}
        </div>
      </div>

      {/* Organ name */}
      <div style={{ fontSize: 10, fontWeight: 700, color: isSelected ? organ.color : C.textMid, marginBottom: 1, lineHeight: 1.2 }}>
        {organ.label}
      </div>

      {/* Score */}
      <div style={{
        fontSize: 11, fontWeight: 700, color: organ.color, lineHeight: 1.2,
        fontFamily: "'JetBrains Mono','Courier New',monospace",
      }}>
        {organ.score}
        <span style={{ fontSize: 8, fontWeight: 400, color: C.textDim }}>/100</span>
      </div>

      {/* Status */}
      <div style={{
        fontSize: 8, fontWeight: 600, marginTop: 3,
        color: organ.color, lineHeight: 1.2,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        maxWidth: 72, margin: '3px auto 0',
      }}>
        {statusText}
      </div>
    </div>
  )
}

export default function OrganRings({ organs, selected, onSelect }: Props) {
  return (
    <div style={{
      background: C.card, borderRadius: 12, border: `1px solid ${C.border}`,
      padding: '12px 14px',
    }}>
      <div style={{
        fontSize: 9, fontWeight: 700, color: C.textDim, marginBottom: 10,
        letterSpacing: '1px', textTransform: 'uppercase',
      }}>
        Organ System Status — Click any organ for 7-dimension deep dive
      </div>
      <div style={{
        display: 'flex', gap: 6, alignItems: 'stretch',
      }}>
        {organs.map(organ => (
          <OrganCard
            key={organ.key}
            organ={organ}
            isSelected={selected === organ.key}
            onClick={() => onSelect(organ.key)}
          />
        ))}
      </div>
    </div>
  )
}
