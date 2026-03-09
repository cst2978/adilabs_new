import { useState } from 'react'
import { C } from '../utils/colors'
import { labShortName } from '../utils/tileConfig'
import type { TileData, TileLabValue } from '../types'

interface Props {
  tile: TileData
  onExpand: (tile: TileData) => void
}

function statusHex(status: string): string {
  if (status === 'RED') return C.red
  if (status === 'YELLOW') return C.orange
  return C.green
}

function TrendArrow({ dir }: { dir: string | null }) {
  if (!dir) return null
  return (
    <span style={{ fontSize: 10, color: dir === 'up' ? C.red : dir === 'down' ? C.green : C.textDim }}>
      {dir === 'up' ? '↑' : dir === 'down' ? '↓' : '→'}
    </span>
  )
}

function fmtLabDate(ts: string | null): string | null {
  if (!ts) return null
  const d = new Date(ts + 'T00:00:00')
  if (isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function LabRow({ lab }: { lab: TileLabValue }) {
  const vc = statusHex(lab.alert_color)
  const displayName = labShortName(lab.observation_description)
  const dateStr = fmtLabDate(lab.timestamp)
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', alignItems: 'center' }}>
      <span style={{ fontSize: 11, color: C.textDim }}>
        {displayName}
        {dateStr && <span style={{ fontSize: 10, color: C.textDim, opacity: 0.6, marginLeft: 4 }}>· {dateStr}</span>}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: lab.alert_color !== 'GREEN' ? vc : C.text }}>
          {lab.value != null ? (Number.isInteger(lab.value) ? lab.value.toLocaleString() : lab.value.toFixed(1)) : '—'}
        </span>
        {lab.unit && <span style={{ fontSize: 9, color: C.textDim }}>{lab.unit}</span>}
        <TrendArrow dir={lab.trend_direction} />
      </div>
    </div>
  )
}

export default function ClinicalTile({ tile, onExpand }: Props) {
  const [hovered, setHovered] = useState(false)
  const sc = statusHex(tile.overall_status)
  const glowColor = tile.overall_status === 'GREEN' ? C.green : tile.overall_status === 'YELLOW' ? C.orange : C.red

  // Key labs to show (top 3)
  const keyLabs = tile.labs.filter(l => l.value != null).slice(0, 3)

  return (
    <div
      onClick={() => onExpand(tile)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: C.card,
        borderRadius: 10,
        border: `1px solid ${hovered ? tile.color + '50' : C.border}`,
        borderLeft: `3px solid ${sc}`,
        padding: '14px 16px',
        cursor: 'pointer',
        transition: 'all 0.15s',
        boxShadow: hovered ? `0 0 12px ${glowColor}15` : 'none',
        position: 'relative',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 16 }}>{tile.icon}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: tile.color }}>{tile.title}</span>
        </div>
        <div style={{
          width: 8, height: 8, borderRadius: '50%', background: sc,
          boxShadow: `0 0 6px ${sc}80`,
        }} />
      </div>

      {/* Key values */}
      <div style={{ marginBottom: 8 }}>
        {keyLabs.map(lab => <LabRow key={lab.observation_description} lab={lab} />)}
        {keyLabs.length === 0 && (
          <div style={{ fontSize: 11, color: C.textDim, fontStyle: 'italic' }}>No data in range</div>
        )}
      </div>

      {/* Alert text */}
      <div style={{
        fontSize: 11,
        color: tile.overall_status === 'GREEN' ? C.green : tile.overall_status === 'YELLOW' ? C.orange : '#ff9090',
        lineHeight: 1.4,
        borderTop: `1px solid ${C.border}`,
        paddingTop: 7,
        marginTop: 4,
      }}>
        {tile.alert_text}
      </div>

      {/* Expand hint */}
      <div style={{
        position: 'absolute', top: 10, right: 10,
        fontSize: 10, color: C.textDim, opacity: hovered ? 1 : 0,
        transition: 'opacity 0.15s',
      }}>
        ↗ expand
      </div>
    </div>
  )
}
