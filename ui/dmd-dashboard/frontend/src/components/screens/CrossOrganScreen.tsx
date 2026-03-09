import { C } from '../../utils/colors'
import type { TileData } from '../../types'
import { labVal } from '../../utils/organScores'
import type { OrganScore } from '../../utils/organScores'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

interface Props {
  tiles: TileData[]
  organs: OrganScore[]
  isGT: boolean
}

// Biomarker × Organ × Dimension heatmap data
const HEATMAP_ROWS = [
  { lab: 'CK',            organ: 'Muscle',    dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'CK') },
  { lab: 'AST',           organ: 'Muscle',    dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'AST') },
  { lab: 'ALT',           organ: 'Liver',     dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'ALT') },
  { lab: 'GGT',           organ: 'Liver',     dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'GGT') },
  { lab: 'Troponin',      organ: 'Heart',     dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'Troponin') },
  { lab: 'BNP',           organ: 'Heart',     dim: 'Risk',        getValue: (tiles: TileData[]) => labVal(tiles, 'BNP') },
  { lab: 'Vit D',         organ: 'Bone',      dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'Vit D') },
  { lab: 'CTX',           organ: 'Bone',      dim: 'Risk',        getValue: (tiles: TileData[]) => labVal(tiles, 'CTX') },
  { lab: 'HbA1c',         organ: 'Endocrine', dim: 'Meds',        getValue: (tiles: TileData[]) => labVal(tiles, 'HbA1c') },
  { lab: 'Cystatin C',    organ: 'Kidney',    dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'Cystatin C') },
  { lab: 'Hgb',           organ: 'Blood',     dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'Hgb') },
  { lab: 'WBC',           organ: 'Blood',     dim: 'Safety',      getValue: (tiles: TileData[]) => labVal(tiles, 'WBC') },
]

const NORMALS: Record<string, { high?: number; low?: number }> = {
  'CK': { high: 200 }, 'AST': { high: 40 }, 'ALT': { high: 56 }, 'GGT': { high: 61 },
  'Troponin': { high: 34 }, 'BNP': { high: 100 },
  'Vit D': { low: 30 }, 'CTX': { high: 0.5 },
  'HbA1c': { high: 5.7 }, 'Cystatin C': { high: 0.95 },
  'Hgb': { low: 11.5 }, 'WBC': { high: 11, low: 4.5 },
}

function getAbnormalLevel(lab: string, value: number | null): 'RED' | 'YELLOW' | 'GREEN' {
  if (value == null) return 'GREEN'
  const n = NORMALS[lab]
  if (!n) return 'GREEN'
  if (n.high && value > n.high * 1.5) return 'RED'
  if (n.high && value > n.high) return 'YELLOW'
  if (n.low && value < n.low * 0.7) return 'RED'
  if (n.low && value < n.low) return 'YELLOW'
  return 'GREEN'
}

// Mock cohort comparison data (GT vs non-GT ALT trend)
const COHORT_MONTHS = ["Sep'25","Oct'25","Nov'25","Dec'25","Jan'26","Feb'26"]
const GT_ALT    = [95, 85, 72, 65, 55, 48]
const NONGT_ALT = [42, 44, 46, 45, 47, 48]

export default function CrossOrganScreen({ tiles, organs, isGT }: Props) {
  const radarData = organs.map(o => ({
    organ: o.label,
    score: o.score,
  }))

  const cohortData = COHORT_MONTHS.map((m, i) => ({
    month: m,
    'GT Cohort (ALT)': GT_ALT[i],
    'Non-GT Cohort (ALT)': NONGT_ALT[i],
  }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Cross-Organ Analytics</div>

      {/* Two charts side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Radar */}
        <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: '16px 20px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 8 }}>Organ Health Radar</div>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <PolarGrid stroke={C.border} />
              <PolarAngleAxis dataKey="organ" tick={{ fontSize: 11, fill: C.textMid }} />
              <Radar name="Score" dataKey="score" stroke={isGT ? C.purple : C.blue} fill={isGT ? C.purple : C.blue} fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Cohort ALT comparison */}
        <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: '16px 20px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 4 }}>ALT — GT vs Non-GT Cohort</div>
          <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>Cohort-level liver enzyme comparison (ALT U/L)</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={cohortData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: C.textDim }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 11 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="GT Cohort (ALT)" stroke={C.green} strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Non-GT Cohort (ALT)" stroke={C.orange} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Biomarker Heatmap */}
      <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, padding: '16px 20px' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 14 }}>
          Biomarker × Organ × Dimension Map
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Biomarker', 'Value', 'Organ', 'Dimension', 'Status'].map(h => (
                  <th key={h} style={{
                    padding: '8px 12px', textAlign: 'left', fontSize: 11,
                    fontWeight: 700, color: C.textDim, textTransform: 'uppercase',
                    letterSpacing: '0.5px', borderBottom: `1px solid ${C.border}`,
                    background: C.cardAlt,
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HEATMAP_ROWS.map((row, i) => {
                const val = row.getValue(tiles)
                const level = getAbnormalLevel(row.lab, val)
                const col = level === 'RED' ? C.red : level === 'YELLOW' ? C.orange : C.green
                const organColor = organs.find(o => o.label === row.organ)?.color ?? C.textMid
                return (
                  <tr key={i} style={{ background: level === 'RED' ? C.red + '08' : 'transparent' }}>
                    <td style={{ padding: '9px 12px', borderBottom: `1px solid ${C.border}`, fontWeight: 600, color: C.text }}>{row.lab}</td>
                    <td style={{ padding: '9px 12px', borderBottom: `1px solid ${C.border}`, color: col, fontWeight: 700 }}>
                      {val != null ? val.toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '9px 12px', borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: organColor + '20', color: organColor, fontWeight: 600 }}>{row.organ}</span>
                    </td>
                    <td style={{ padding: '9px 12px', borderBottom: `1px solid ${C.border}`, color: C.textDim }}>{row.dim}</td>
                    <td style={{ padding: '9px 12px', borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: col + '20', color: col, fontWeight: 600 }}>
                        {level === 'GREEN' ? 'Normal' : level === 'YELLOW' ? 'Elevated' : 'Critical'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
