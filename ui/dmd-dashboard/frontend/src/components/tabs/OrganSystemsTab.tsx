import { C } from '../../utils/colors'
import type { TileData } from '../../types'

interface Props {
  tiles: TileData[]
  activeMenu: string
}

const ORGAN_MAP = [
  {
    organ: 'Skeletal Muscle',
    icon: '💪',
    tileId: 'muscle',
    labKeys: ['CK SerPl-cCnc', 'AST SerPl-cCnc', 'ALT SerPl-cCnc'],
    good: (v: number | null) => v == null || v < 5000,
    statusLabel: (v: number | null) => v == null ? 'No data' : v < 5000 ? 'Stabilizing' : 'Active Breakdown',
  },
  {
    organ: 'Heart',
    icon: '❤️',
    tileId: 'cardiac',
    labKeys: ['Troponin I SerPl-mCnc', 'Natriuretic peptide B SerPl'],
    good: (v: number | null) => v == null || v < 34,
    statusLabel: (v: number | null) => v == null ? 'No data' : v < 34 ? 'Stable' : 'Monitor',
  },
  {
    organ: 'Liver',
    icon: '🫁',
    tileId: 'organ',
    labKeys: ['GGT SerPl-cCnc', 'Bilirubin SerPl-mCnc', 'Albumin SerPl-mCnc'],
    good: (v: number | null) => v == null || v <= 40,
    statusLabel: (v: number | null) => v == null ? 'No data' : v <= 40 ? 'Safe' : 'Stress',
  },
  {
    organ: 'Kidney',
    icon: '🫘',
    tileId: 'organ',
    labKeys: ['Cystatin C SerPl-mCnc', 'Creatinine SerPl-mCnc', 'Urea nitrogen SerPl-mCnc'],
    good: (v: number | null) => v == null || v <= 0.95,
    statusLabel: (v: number | null) => v == null ? 'No data' : v <= 0.95 ? 'Normal' : 'Monitor',
  },
  {
    organ: 'Bone',
    icon: '🦴',
    tileId: 'bone',
    labKeys: ['25-hydroxyvitamin D3 SerPl-mCnc', 'Calcium SerPl-mCnc', 'Parathyrin SerPl-mCnc'],
    good: (v: number | null) => v == null || v >= 30,
    statusLabel: (v: number | null) => v == null ? 'No data' : v >= 30 ? 'Adequate' : 'At Risk',
  },
  {
    organ: 'Blood / Marrow',
    icon: '🩸',
    tileId: 'general',
    labKeys: ['Hemoglobin Bld-mCnc', 'Platelets # Bld', 'Leukocytes # Bld'],
    good: (_v: number | null) => true,
    statusLabel: (_v: number | null) => 'Stable',
  },
]

function formatVal(v: number | null): string {
  if (v == null) return '—'
  if (Number.isInteger(v)) return v.toLocaleString()
  return v.toFixed(2)
}

export default function OrganSystemsTab({ tiles }: Props) {
  // Build quick lookup from tiles
  const labLookup: Record<string, { value: number | null; unit: string | null; alertColor: string }> = {}
  for (const tile of tiles) {
    for (const lab of tile.labs) {
      labLookup[lab.observation_description] = {
        value: lab.value,
        unit: lab.unit,
        alertColor: lab.alert_color,
      }
    }
  }

  const organs = ORGAN_MAP.map(o => {
    const tileData = tiles.find(t => t.tile_id === o.tileId)
    const keyLab = labLookup[o.labKeys[0]]
    const keyVal = keyLab?.value ?? null
    const isGood = o.good(keyVal)
    const statusText = o.statusLabel(keyVal)
    const statusColor = isGood ? C.green : C.red
    const tileOverall = tileData?.overall_status ?? 'GREEN'
    const borderColor = tileOverall === 'RED' ? C.red : tileOverall === 'YELLOW' ? C.orange : C.green

    return {
      ...o,
      keyVal,
      statusText,
      statusColor,
      borderColor,
      labs: o.labKeys.map(key => {
        const entry = labLookup[key]
        return {
          key,
          shortName: key.split(' ')[0],
          value: entry?.value ?? null,
          unit: entry?.unit ?? null,
          alertColor: entry?.alertColor ?? 'GREEN',
        }
      }),
    }
  })

  return (
    <div>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 16 }}>Organ Systems</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
        {organs.map((o, i) => (
          <div key={i} style={{
            background: C.card, borderRadius: 10,
            border: `1px solid ${C.border}`,
            borderTop: `3px solid ${o.borderColor}`,
            padding: '18px 20px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20 }}>{o.icon}</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{o.organ}</span>
              </div>
              <span style={{
                padding: '2px 9px', borderRadius: 5, fontSize: 11, fontWeight: 600,
                background: o.statusColor + '18', color: o.statusColor,
              }}>
                {o.statusText}
              </span>
            </div>
            {o.labs.map((lab, li) => (
              <div key={li} style={{
                fontSize: 12, color: C.textMid,
                padding: '5px 0',
                borderBottom: li < o.labs.length - 1 ? `1px solid ${C.bg}` : 'none',
                display: 'flex', justifyContent: 'space-between',
              }}>
                <span style={{ color: C.textDim }}>{lab.shortName}</span>
                <span style={{
                  fontWeight: 600,
                  color: lab.alertColor === 'RED' ? C.red : lab.alertColor === 'YELLOW' ? C.orange : C.textMid,
                }}>
                  {formatVal(lab.value)} {lab.unit ?? ''}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
