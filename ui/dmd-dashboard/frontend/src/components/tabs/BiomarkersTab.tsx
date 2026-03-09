import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { C } from '../../utils/colors'
import { labShortName } from '../../utils/tileConfig'
import TimeFilter from '../TimeFilter'
import type { TileData, TrendPoint, TimeRange } from '../../types'

interface Props {
  tiles: TileData[]
  trends: TrendPoint[]
  timeRange: TimeRange
  onTimeRangeChange: (r: TimeRange) => void
  selectedBiomarkers: string[]
  activeMenu: string
}

const MENU_COLORS: Record<string, string[]> = {
  disease_progression: [C.red, C.orange, '#f43f5e', C.blue],
  therapy_response: [C.blue, C.green, C.orange, C.red],
  safety: [C.red, C.orange, C.cyan, C.purple, C.green, '#f43f5e'],
}

const MENU_QUESTIONS: Record<string, string> = {
  disease_progression: 'Is degeneration accelerating?',
  therapy_response: 'Is treatment working?',
  safety: 'Are treatments causing harm?',
}

export default function BiomarkersTab({ tiles, trends, timeRange, onTimeRangeChange, selectedBiomarkers, activeMenu }: Props) {
  // Group trend data by test name for multi-line chart
  const testNames = [...new Set(trends.map(t => t.test_name))].slice(0, 6)
  const dateMap: Record<string, Record<string, number | null>> = {}
  for (const pt of trends) {
    if (!dateMap[pt.test_date]) dateMap[pt.test_date] = {}
    dateMap[pt.test_date][pt.test_name] = pt.numeric_value
  }
  const chartData = Object.entries(dateMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({ date, ...vals }))

  const colors = MENU_COLORS[activeMenu] ?? MENU_COLORS.disease_progression

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Biomarker Panels</span>
          <span style={{ fontSize: 12, color: C.textDim, marginLeft: 10 }}>{MENU_QUESTIONS[activeMenu]}</span>
        </div>
        <TimeFilter value={timeRange} onChange={onTimeRangeChange} />
      </div>

      {/* Multi-line trend chart */}
      {chartData.length > 0 && (
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 20px', marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Trend Chart</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: C.textDim }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.text }} />
              <Legend wrapperStyle={{ fontSize: 11, color: C.textDim }} />
              {testNames.map((name, i) => (
                <Line key={name} type="monotone" dataKey={name} stroke={colors[i % colors.length]}
                  strokeWidth={2} dot={false} name={labShortName(name)} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 6 tile cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
        {tiles.map(tile => (
          <div key={tile.tile_id} style={{
            background: C.card, borderRadius: 10,
            border: `1px solid ${C.border}`,
            borderLeft: `3px solid ${tile.color}`,
            padding: '16px 18px',
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: tile.color, marginBottom: 3 }}>
              {tile.icon} {tile.title}
            </div>
            <div style={{ fontSize: 11, color: C.textDim, marginBottom: 10, fontStyle: 'italic' }}>
              {tile.alert_text}
            </div>
            {tile.labs.map((lab, li) => (
              <div key={li} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '5px 0',
                borderBottom: li < tile.labs.length - 1 ? `1px solid ${C.bg}` : 'none',
              }}>
                <span style={{ fontSize: 12, color: C.textDim }}>{labShortName(lab.observation_description)}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: lab.alert_color !== 'GREEN' ? (lab.alert_color === 'RED' ? C.red : C.orange) : C.text }}>
                    {lab.value != null ? (Number.isInteger(lab.value) ? lab.value.toLocaleString() : lab.value.toFixed(1)) : '—'}
                  </span>
                  {lab.unit && <span style={{ fontSize: 10, color: C.textDim, marginLeft: 2 }}>{lab.unit}</span>}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
