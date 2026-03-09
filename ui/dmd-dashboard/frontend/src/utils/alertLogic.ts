/**
 * Alert color logic — exact implementation from Architecture spec.
 * Also includes DMD-specific clinical rules.
 */
import { C } from './colors'

export type AlertStatus = 'GREEN' | 'YELLOW' | 'RED'

export interface AlertResult {
  color: AlertStatus
  label: string
  hex: string
}

function parseNormalRange(range: string | null | undefined): [number | null, number | null] {
  if (!range) return [null, null]
  const parts = range.split('-')
  if (parts.length < 2) return [null, null]
  try {
    return [parseFloat(parts[0].trim()), parseFloat(parts[parts.length - 1].trim())]
  } catch {
    return [null, null]
  }
}

/**
 * Generic alert color function from spec:
 *   get_alert_color(current_value, previous_value, normal_high, normal_low)
 */
export function getAlertColor(
  current: number | null,
  previous: number | null,
  normalHigh: number | null,
  normalLow: number | null,
): AlertResult {
  if (current === null) return { color: 'GREEN', label: '—', hex: C.green }

  const pctChange = previous ? ((current - previous) / previous) * 100 : 0

  // Critical out of range
  if (
    (normalHigh !== null && current > normalHigh * 1.5) ||
    (normalLow !== null && normalLow > 0 && current < normalLow * 0.7)
  ) {
    return { color: 'RED', label: '🚨 Critical', hex: C.red }
  }

  // Out of range
  if (
    (normalHigh !== null && current > normalHigh) ||
    (normalLow !== null && current < normalLow)
  ) {
    if (pctChange > 10) return { color: 'RED', label: '↑ Worsening', hex: C.red }
    if (pctChange < -10) return { color: 'GREEN', label: '↓ Improving', hex: C.green }
    return { color: 'YELLOW', label: '→ Abnormal, stable', hex: C.orange }
  }

  // Within range
  if (pctChange < -10) return { color: 'GREEN', label: '↓ Improving', hex: C.green }
  if (pctChange > 10) return { color: 'YELLOW', label: '↑ Trending up', hex: C.orange }
  return { color: 'GREEN', label: '✅ Stable', hex: C.green }
}

export function getAlertColorFromRange(
  current: number | null,
  previous: number | null,
  normalRange: string | null | undefined,
): AlertResult {
  const [low, high] = parseNormalRange(normalRange)
  return getAlertColor(current, previous, high, low)
}

// ── DMD-specific clinical alert text generators ─────────────────────────────

export function getMuscleAlertText(
  ck: number | null,
  prevCk: number | null,
  ggt: number | null,
  ast: number | null,
): string {
  if (ck !== null) {
    if (prevCk !== null && ck > prevCk * 1.2) return '⚠️ CK rising — muscle degeneration accelerating'
    if (prevCk !== null && ck < prevCk * 0.85) return '✅ CK declining — muscle stabilizing'
    if (ck > 25000) return '🚨 CK critically elevated — urgent evaluation'
    if (ck > 15000) {
      // Check GGT for liver source
      if (ggt !== null && ggt > 60 && ast !== null) return '🚨 GGT elevated — true liver injury suspected'
      return '⚠️ CK elevated — muscle breakdown ongoing'
    }
  }
  return '✅ Stable — no concerns'
}

export function getCardiacAlertText(troponin: number | null, bnp: number | null): string {
  if (troponin !== null && troponin > 100) return '🚨 Troponin elevated — cardiac evaluation needed'
  if (bnp !== null && bnp > 200) return '🚨 BNP elevated — cardiac failure risk'
  if (troponin !== null && troponin > 34) return '⚠️ Troponin borderline — monitor closely'
  return '✅ Cardiac markers stable'
}

export function getBoneAlertText(vitD: number | null, ctx: number | null): string {
  if (vitD !== null && vitD < 20) return '⚠️ Vitamin D critically low — fracture risk HIGH'
  if (ctx !== null && ctx > 0.5) return '⚠️ CTX elevated — bone resorption accelerating'
  if (vitD !== null && vitD < 30) return '⚠️ Vitamin D suboptimal — supplementation recommended'
  return '✅ Bone markers within range'
}

export function getSteroidAlertText(hba1c: number | null, glu: number | null): string {
  if (hba1c !== null && hba1c > 6.5) return '🚨 HbA1c in diabetic range — steroid metabolic effect'
  if (hba1c !== null && hba1c > 5.7) return '⚠️ Pre-diabetic range — steroid metabolic effect'
  if (glu !== null && glu > 125) return '⚠️ Fasting glucose elevated — monitor for steroid diabetes'
  return '✅ Metabolic profile acceptable'
}

export function getOrganAlertText(ggt: number | null, ast: number | null, cysC: number | null): string {
  if (ggt !== null && ggt > 60 && ast !== null && ast > 50) return '🚨 GGT + AST elevated — true liver injury'
  if (ggt !== null && ggt <= 40 && ast !== null && ast > 50) return '✅ GGT normal — elevated AST is muscle source'
  if (ggt !== null && ggt > 60) return '🚨 GGT elevated — true liver injury suspected'
  if (cysC !== null && cysC > 0.95) return '⚠️ Cystatin C elevated — kidney function monitor'
  return '✅ Organ safety normal'
}

export function getMotorAlertText(nsaa: number | null, sixmwt: number | null): string {
  if (sixmwt !== null && sixmwt > 0 && sixmwt < 300) {
    return '⚠️ HIGH RISK: 6MWT < 300m — ambulation loss within 1 year'
  }
  if (nsaa !== null && nsaa < 5) return '🚨 NSAA critically low — near non-ambulatory'
  if (nsaa !== null && nsaa < 10) return '⚠️ NSAA declining — ambulation at risk'
  return ''
}

export function statusToHex(status: string): string {
  if (status === 'RED') return C.red
  if (status === 'YELLOW') return C.orange
  return C.green
}
