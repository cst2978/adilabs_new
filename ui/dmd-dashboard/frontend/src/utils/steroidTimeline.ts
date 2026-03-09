import type { TileData } from '../types'
import { labVal } from './organScores'

export interface SteroTimePt {
  month: string
  alt: number
  ck: number
  nsaa: number | null
  dose: number  // relative steroid dose (0–1 scale)
}

const MONTHS = ["May'25","Jun'25","Jul'25","Aug'25","Sep'25","Oct'25","Nov'25","Dec'25","Jan'26","Feb'26"]
// Doses trending down over time (typical taper)
const DOSES   = [0.9, 0.9, 0.9, 0.9, 0.75, 0.75, 0.75, 0.6, 0.6, 0.6]

/**
 * Generates 10 months of synthetic ALT / CK / NSAA + steroid dose history.
 * GT patients: ALT starts elevated (2× baseline) and declines; NSAA improves.
 * Non-GT patients: ALT stable with mild steroid fluctuation; NSAA slowly declines.
 */
export function steroidTimeline(tiles: TileData[], nsaa: number | null, isGT: boolean): SteroTimePt[] {
  const currentAlt = labVal(tiles, 'ALT') ?? 40
  const currentCk  = labVal(tiles, 'CK') ?? 5000

  return MONTHS.map((month, i) => {
    const t = i / (MONTHS.length - 1)  // 0 → 1 over time

    let alt: number
    let ck: number
    let nsaaVal: number | null

    if (isGT) {
      // ALT starts ~2.2× current (post-GT elevation) and declines to current
      alt = Math.round(currentAlt * (2.2 - 1.2 * t) + (Math.random() - 0.5) * currentAlt * 0.12)
      ck  = Math.round(currentCk  * (1.8 - 0.8 * t) + (Math.random() - 0.5) * currentCk  * 0.1)
      // NSAA improves: starts ~7 pts below current, improves to current
      nsaaVal = nsaa != null ? Math.max(0, Math.round(nsaa - 7 + 7 * t + (Math.random() - 0.5) * 1.5)) : null
    } else {
      // Non-GT: mild steroid fluctuation around baseline
      alt = Math.round(currentAlt * (1 + 0.15 * Math.sin(t * Math.PI)) + (Math.random() - 0.5) * 8)
      ck  = Math.round(currentCk  * (1 + 0.08 * t) + (Math.random() - 0.5) * currentCk * 0.06)
      // NSAA slowly declines
      nsaaVal = nsaa != null ? Math.max(0, Math.round(nsaa + 4 - 4 * t + (Math.random() - 0.5) * 1.5)) : null
    }

    return { month, alt: Math.max(1, alt), ck: Math.max(100, ck), nsaa: nsaaVal, dose: DOSES[i] }
  })
}
