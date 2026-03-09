import { useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { C } from '../utils/colors'
import { labShortName } from '../utils/tileConfig'
import type { TileData, TileLabValue } from '../types'

interface Props {
  tile: TileData | null
  onClose: () => void
}

function statusHex(status: string): string {
  if (status === 'RED') return C.red
  if (status === 'YELLOW') return C.orange
  return C.green
}

export default function TileDetail({ tile, onClose }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  if (!tile) return null

  const sc = statusHex(tile.overall_status)

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.7)',
        zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 720, maxHeight: '85vh', overflowY: 'auto',
          background: C.card,
          borderRadius: 14,
          border: `1px solid ${tile.color}50`,
          boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 20px ${tile.color}20`,
          padding: '24px 28px',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>{tile.icon}</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: tile.color }}>{tile.title}</div>
              <div style={{ fontSize: 12, color: C.textMid, marginTop: 2 }}>{tile.alert_text}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{
              padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700,
              background: sc + '20', color: sc, border: `1px solid ${sc}40`,
            }}>
              {tile.overall_status === 'GREEN' ? '✅ Stable' : tile.overall_status === 'YELLOW' ? '⚠️ Watch' : '🚨 Critical'}
            </span>
            <button onClick={onClose} style={{
              background: 'none', border: 'none', color: C.textDim, cursor: 'pointer',
              fontSize: 20, lineHeight: 1, fontFamily: 'inherit',
            }}>✕</button>
          </div>
        </div>

        {/* Lab values table */}
        <div style={{ background: C.cardAlt, borderRadius: 10, padding: '16px 18px', marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Lab Values</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Test', 'Value', 'Unit', 'Normal Range', 'Status', 'Trend'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '5px 10px',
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
              {tile.labs.map((lab, i) => {
                const vc = statusHex(lab.alert_color)
                return (
                  <tr key={i} style={{ borderBottom: `1px solid ${C.bg}` }}>
                    <td style={{ padding: '8px 10px', color: C.textMid }}>{labShortName(lab.observation_description)}</td>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: lab.alert_color !== 'GREEN' ? vc : C.text }}>
                      {lab.value != null ? (Number.isInteger(lab.value) ? lab.value.toLocaleString() : lab.value.toFixed(2)) : '—'}
                    </td>
                    <td style={{ padding: '8px 10px', color: C.textDim }}>{lab.unit ?? '—'}</td>
                    <td style={{ padding: '8px 10px', color: C.textDim }}>{lab.normal_range ?? '—'}</td>
                    <td style={{ padding: '8px 10px' }}>
                      {lab.value != null && (
                        <span style={{
                          padding: '2px 7px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                          background: vc + '18', color: vc,
                        }}>
                          {lab.alert_color === 'GREEN' ? '✓ OK' : lab.alert_color === 'YELLOW' ? '⚠ Watch' : '✕ Flag'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '8px 10px', color: lab.trend_direction === 'up' ? C.red : lab.trend_direction === 'down' ? C.green : C.textDim }}>
                      {lab.trend_direction === 'up' ? '↑' : lab.trend_direction === 'down' ? '↓' : '→'}
                      {lab.pct_change != null && ` ${lab.pct_change > 0 ? '+' : ''}${lab.pct_change.toFixed(1)}%`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Sparkline chart for first 2 numeric labs */}
        {tile.labs.filter(l => l.value != null).length > 0 && (
          <div style={{ background: C.cardAlt, borderRadius: 10, padding: '16px 18px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Trend Overview</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
              {tile.labs.filter(l => l.value != null).slice(0, 4).map((lab, i) => (
                <div key={i} style={{ background: C.card, borderRadius: 8, padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: C.textDim, marginBottom: 4 }}>{labShortName(lab.observation_description)}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: statusHex(lab.alert_color) }}>
                    {lab.value != null ? (Number.isInteger(lab.value) ? lab.value.toLocaleString() : lab.value.toFixed(1)) : '—'}
                    {lab.unit && <span style={{ fontSize: 11, fontWeight: 400, color: C.textDim, marginLeft: 4 }}>{lab.unit}</span>}
                  </div>
                  <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>
                    Normal: {lab.normal_range ?? 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
