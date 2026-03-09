import type { TileData } from '../types'
import { labVal } from './organScores'
import type { OrganKey } from './organScores'

export interface BiomarkerHistoryRow {
  name: string
  unit: string
  uln: number | null    // upper limit of normal (null = lower-is-bad like VitD)
  lln: number | null    // lower limit of normal
  current: number | null
  baseline: number | null       // pre-treatment baseline value
  history: (number | null)[]   // 12 monthly values oldest→newest
  trend: 'up' | 'down' | 'stable'
  ulnRatio: number | null
  status: 'RED' | 'YELLOW' | 'GREEN'
}

// 12 months ending Feb'26
const MONTHS_12 = [
  "Mar'25","Apr'25","May'25","Jun'25","Jul'25","Aug'25",
  "Sep'25","Oct'25","Nov'25","Dec'25","Jan'26","Feb'26"
]
export const HISTORY_MONTHS = MONTHS_12

/** Generate a 12-point monthly history for a single lab value */
function genHistory(
  current: number | null,
  isGT: boolean,
  isImproving: boolean,
): { history: (number | null)[]; baseline: number | null } {
  if (current == null) return { history: Array(12).fill(null), baseline: null }

  const points: number[] = []

  // Baseline (pre-treatment): GT improving biomarkers had very high starting values
  const baselineMult = isGT && isImproving ? 3.8 : isImproving ? 1.6 : 1.05
  const baselineVal = +(current * baselineMult).toFixed(2)

  for (let i = 0; i < 12; i++) {
    const t = i / 11   // 0 = oldest (1yr ago), 1 = most recent
    let v: number

    if (isImproving) {
      if (isGT) {
        // GT: rapid decline in first 3 months post-infusion, then gradual
        // Month 0-2: still high (pre-infusion or early post)
        // Month 3-6: steep decline (gene expression kicking in)
        // Month 7-12: gradual decline to current
        if (t < 0.25) {
          v = baselineVal * (1 - t * 0.4)
        } else if (t < 0.55) {
          const tAdj = (t - 0.25) / 0.30
          v = baselineVal * 0.9 - (baselineVal * 0.9 - current * 1.8) * tAdj
        } else {
          const tAdj = (t - 0.55) / 0.45
          v = current * 1.8 - (current * 1.8 - current) * tAdj
        }
      } else {
        // Non-GT improving: gentle decline
        v = baselineVal - (baselineVal - current) * t
      }
    } else {
      // Stable or slowly worsening
      const start = current * (isGT ? 0.88 : 0.93)
      v = start + (current - start) * t
    }

    // Realistic noise ±7%
    v = v * (1 + (Math.random() - 0.5) * 0.14)
    points.push(Math.max(0, +v.toFixed(2)))
  }

  return { history: points, baseline: baselineVal }
}

function statusOf(val: number | null, uln: number | null, lln: number | null): 'RED' | 'YELLOW' | 'GREEN' {
  if (val == null) return 'GREEN'
  if (uln != null) {
    if (val > uln * 1.5) return 'RED'
    if (val > uln) return 'YELLOW'
  }
  if (lln != null) {
    if (val < lln * 0.7) return 'RED'
    if (val < lln) return 'YELLOW'
  }
  return 'GREEN'
}

function trendOf(history: (number | null)[]): 'up' | 'down' | 'stable' {
  const vals = history.filter(v => v != null) as number[]
  if (vals.length < 2) return 'stable'
  const delta = (vals[vals.length - 1] - vals[0]) / vals[0]
  if (delta > 0.08) return 'up'
  if (delta < -0.08) return 'down'
  return 'stable'
}

/** Organ → biomarker definitions */
const ORGAN_BIOMARKERS: Record<OrganKey, Array<{
  name: string; unit: string; uln: number | null; lln: number | null; improving: boolean
}>> = {
  muscle: [
    { name: 'CK',          unit: 'U/L',    uln: 200,  lln: null, improving: true  },
    { name: 'AST',         unit: 'U/L',    uln: 40,   lln: null, improving: true  },
    { name: 'ALT',         unit: 'U/L',    uln: 56,   lln: null, improving: true  },
    { name: 'GGT',         unit: 'U/L',    uln: 61,   lln: null, improving: false },
    { name: 'Lactic Acid', unit: 'mmol/L', uln: 2.2,  lln: 0.5,  improving: false },
  ],
  liver: [
    { name: 'ALT',       unit: 'U/L',   uln: 56,  lln: null, improving: true  },
    { name: 'AST',       unit: 'U/L',   uln: 40,  lln: null, improving: true  },
    { name: 'GGT',       unit: 'U/L',   uln: 61,  lln: null, improving: false },
    { name: 'Bilirubin', unit: 'mg/dL', uln: 1.2, lln: null, improving: false },
    { name: 'Albumin',   unit: 'g/dL',  uln: null, lln: 3.5, improving: false },
  ],
  heart: [
    { name: 'Troponin', unit: 'ng/L',   uln: 34,  lln: null, improving: false },
    { name: 'BNP',      unit: 'pg/mL',  uln: 100, lln: null, improving: false },
    { name: 'LDL',      unit: 'mg/dL',  uln: 130, lln: null, improving: false },
    { name: 'HDL',      unit: 'mg/dL',  uln: null, lln: 40,  improving: false },
  ],
  bone: [
    { name: 'Vit D',   unit: 'ng/mL', uln: null, lln: 30,   improving: false },
    { name: 'Calcium', unit: 'mg/dL', uln: 10.5, lln: 8.5,  improving: false },
    { name: 'PTH',     unit: 'pg/mL', uln: 65,   lln: 15,   improving: false },
    { name: 'CTX',     unit: 'ng/mL', uln: 0.5,  lln: null, improving: false },
    { name: 'ALP',     unit: 'U/L',   uln: 200,  lln: null, improving: false },
  ],
  kidney: [
    { name: 'Cystatin C', unit: 'mg/L',  uln: 0.95, lln: null, improving: false },
    { name: 'BUN',        unit: 'mg/dL', uln: 20,   lln: 7,   improving: false },
    { name: 'Albumin',    unit: 'g/dL',  uln: null,  lln: 3.5, improving: false },
  ],
  blood: [
    { name: 'Hgb',       unit: 'g/dL',  uln: 16.5, lln: 11.5, improving: false },
    { name: 'Platelets', unit: 'K/uL',  uln: 400,  lln: 150,  improving: false },
    { name: 'WBC',       unit: 'K/uL',  uln: 11.0, lln: 4.5,  improving: false },
    { name: 'TSH',       unit: 'mIU/L', uln: 4.5,  lln: 0.5,  improving: false },
    { name: 'B12',       unit: 'pg/mL', uln: null,  lln: 200,  improving: false },
  ],
  endocrine: [
    { name: 'HbA1c',       unit: '%',      uln: 5.7,  lln: null, improving: false },
    { name: 'Glucose',     unit: 'mg/dL',  uln: 100,  lln: 70,   improving: false },
    { name: 'Insulin',     unit: 'uIU/mL', uln: 20,   lln: null, improving: false },
    { name: 'Testosterone', unit: 'ng/dL', uln: null,  lln: null, improving: false },
  ],
  immune: [
    { name: 'WBC',      unit: 'K/uL',  uln: 11.0, lln: 4.5, improving: false },
    { name: 'Hgb',      unit: 'g/dL',  uln: 16.5, lln: 11.5, improving: false },
  ],
}

export function getBiomarkerHistory(organ: OrganKey, tiles: TileData[], isGT: boolean): BiomarkerHistoryRow[] {
  const defs = ORGAN_BIOMARKERS[organ] ?? []
  return defs.map(def => {
    const current = labVal(tiles, def.name)
    const { history, baseline } = genHistory(current, isGT, def.improving && isGT)
    const trend = trendOf(history)
    const status = statusOf(current, def.uln, def.lln)
    const ulnRatio = def.uln != null && current != null
      ? +(current / def.uln).toFixed(2)
      : def.lln != null && current != null
        ? +(def.lln / current).toFixed(2)
        : null
    return { name: def.name, unit: def.unit, uln: def.uln, lln: def.lln, current, baseline, history, trend, ulnRatio, status }
  })
}

export function getCellStatus(val: number | null, uln: number | null, lln: number | null): 'RED' | 'YELLOW' | 'GREEN' {
  return statusOf(val, uln, lln)
}
