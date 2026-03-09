import type { TileData } from '../types'

export interface OrganScore {
  key: OrganKey
  label: string
  score: number       // 0–100 (100 = healthy)
  color: string       // hex
  icon: string
  signals: string[]   // short alert strings
}

export type OrganKey = 'muscle' | 'liver' | 'heart' | 'bone' | 'kidney' | 'blood' | 'endocrine' | 'immune'

/** Pull a numeric value from TileData by lab name */
export function labVal(tiles: TileData[], name: string): number | null {
  for (const tile of tiles) {
    for (const lab of tile.labs) {
      if (lab.name === name) return lab.value
    }
  }
  return null
}

/** Convert a RED/YELLOW/GREEN tile status to a 0–100 score */
function tileScore(status: 'RED' | 'YELLOW' | 'GREEN'): number {
  return status === 'GREEN' ? 90 : status === 'YELLOW' ? 60 : 30
}

export function getOrganScores(tiles: TileData[], nsaa: number | null, isGT: boolean): OrganScore[] {
  const t = (id: string) => tiles.find(t => t.tile_id === id)

  const ck = labVal(tiles, 'CK') ?? 5000
  const alt = labVal(tiles, 'ALT') ?? 30
  const ggt = labVal(tiles, 'GGT') ?? 20
  const trop = labVal(tiles, 'Troponin') ?? 20
  const bnp = labVal(tiles, 'BNP') ?? 50
  const vitd = labVal(tiles, 'Vit D') ?? 25
  const cysC = labVal(tiles, 'Cystatin C') ?? 0.7
  const hgb = labVal(tiles, 'Hgb') ?? 13
  const wbc = labVal(tiles, 'WBC') ?? 7
  const hba1c = labVal(tiles, 'HbA1c') ?? 5.2

  // Muscle: CK-driven
  const muscleTile = t('muscle')
  const muscleScore = muscleTile
    ? (muscleTile.overall_status === 'GREEN' ? 88 : muscleTile.overall_status === 'YELLOW' ? 58 : 28)
    : 60
  const muscleSignals: string[] = []
  if (ck > 25000) muscleSignals.push('CK critically elevated')
  else if (ck > 15000) muscleSignals.push('CK elevated')
  if (nsaa != null && nsaa < 5) muscleSignals.push('NSAA < 5 — severe weakness')
  else if (nsaa != null && nsaa < 12) muscleSignals.push('NSAA low')

  // Liver: GGT (true liver injury) + ALT confounder note
  const liverScore = ggt > 60 ? 30 : alt > 120 ? 55 : ggt > 40 ? 65 : 88
  const liverSignals: string[] = []
  if (ggt > 60) liverSignals.push('GGT elevated — true liver injury')
  else if (alt > 120) liverSignals.push('ALT elevated (muscle vs liver?)')
  if (alt > 50 && ggt <= 40) liverSignals.push('ALT likely muscle-origin')

  // Heart: Troponin + BNP
  const heartTile = t('cardiac')
  const heartScore = heartTile
    ? tileScore(heartTile.overall_status)
    : 75
  const heartSignals: string[] = []
  if (trop > 100) heartSignals.push('Troponin critical')
  else if (trop > 34) heartSignals.push('Troponin borderline')
  if (bnp > 200) heartSignals.push('BNP elevated — HF risk')

  // Bone: VitD + CTX
  const boneTile = t('bone')
  const boneScore = boneTile
    ? tileScore(boneTile.overall_status)
    : 70
  const boneSignals: string[] = []
  if (vitd < 20) boneSignals.push('Vit D critically low')
  else if (vitd < 30) boneSignals.push('Vit D suboptimal')
  const ctx = labVal(tiles, 'CTX') ?? 0
  if (ctx > 0.5) boneSignals.push('CTX elevated — bone turnover')

  // Kidney: Cystatin C
  const kidneyScore = cysC > 0.95 ? 65 : cysC > 1.15 ? 35 : 90
  const kidneySignals: string[] = []
  if (cysC > 1.15) kidneySignals.push('Cystatin C elevated')
  else if (cysC > 0.95) kidneySignals.push('Cystatin C borderline')

  // Blood: Hgb + WBC
  const bloodScore = hgb < 11.5 ? 55 : hgb < 10 ? 30 : 88
  const bloodSignals: string[] = []
  if (hgb < 10) bloodSignals.push('Anemia — Hgb low')
  else if (hgb < 11.5) bloodSignals.push('Hgb borderline low')
  if (wbc > 11 || wbc < 4.5) bloodSignals.push('WBC out of range')

  // Endocrine: HbA1c (steroid metabolic effect)
  const endoScore = hba1c > 6.5 ? 30 : hba1c > 5.7 ? 60 : 88
  const endoSignals: string[] = []
  if (hba1c > 6.5) endoSignals.push('HbA1c in diabetic range')
  else if (hba1c > 5.7) endoSignals.push('Pre-diabetic — steroid effect')

  // Immune: GT-specific T-cell / AAV, else WBC
  const immuneScore = isGT ? 75 : wbc < 4.5 ? 55 : 85
  const immuneSignals: string[] = []
  if (isGT) immuneSignals.push('T-cell monitoring active')
  if (wbc < 4.5) immuneSignals.push('Leukopenia')

  const scoreToColor = (s: number) =>
    s >= 80 ? '#2ecc71' : s >= 55 ? '#ff9f43' : '#ff4d4d'

  return [
    { key: 'muscle',   label: 'Muscle',    score: muscleScore,  color: scoreToColor(muscleScore),  icon: '💪', signals: muscleSignals },
    { key: 'liver',    label: 'Liver',     score: liverScore,   color: scoreToColor(liverScore),   icon: '🫀', signals: liverSignals },
    { key: 'heart',    label: 'Heart',     score: heartScore,   color: scoreToColor(heartScore),   icon: '❤️', signals: heartSignals },
    { key: 'bone',     label: 'Bone',      score: boneScore,    color: scoreToColor(boneScore),    icon: '🦴', signals: boneSignals },
    { key: 'kidney',   label: 'Kidney',    score: kidneyScore,  color: scoreToColor(kidneyScore),  icon: '🫘', signals: kidneySignals },
    { key: 'blood',    label: 'Blood',     score: bloodScore,   color: scoreToColor(bloodScore),   icon: '🩸', signals: bloodSignals },
    { key: 'endocrine',label: 'Endocrine', score: endoScore,    color: scoreToColor(endoScore),    icon: '🧪', signals: endoSignals },
    { key: 'immune',   label: 'Immune',    score: immuneScore,  color: scoreToColor(immuneScore),  icon: '🛡️', signals: immuneSignals },
  ]
}
