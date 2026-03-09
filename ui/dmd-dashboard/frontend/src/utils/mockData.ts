/**
 * Mock data generator — ported from dmd_clinical_dashboard.jsx
 * Used when VITE_USE_MOCK=true or as fallback when API is unavailable.
 */
import { C } from './colors'
import type { PatientSummary, PatientDetail, TileData, MotorSummary, TrendPoint, Alert, Appointment } from '../types'

const MONTHS = ["Jan'25","Feb'25","Mar'25","Apr'25","May'25","Jun'25","Jul'25","Aug'25","Sep'25","Oct'25"]

export interface MockPatient extends PatientDetail {
  // Additional mock-only fields for display
  ck: number
  pCk: number
  ast: number
  alt: number
  ggt: number
  lac: number
  trop: number
  bnp: number
  chol: number
  ldl: number
  hdl: number
  tg: number
  vitd: number
  ca: number
  phos: number
  pth: number
  alp: number
  ctx: number
  hba1c: number
  ins: number
  glu: number
  testo: number
  fsh: number
  bili: number
  alb: number
  cysC: number
  cr: number
  bun: number
  wbc: number
  hgb: number
  plt: number
  pt: number
  inr: number
  ptt: number
  tsh: number
  b12: number
  mg: number
  nsaa: number
  pNsaa: number
  sixmwt: number
  gowers: number | null
  comp: number
  pComp: number
  isGT: boolean
  rc: string
  chart: ChartPoint[]
  ckChart: ChartPoint[]
  ai: string
}

export interface ChartPoint {
  date: string
  cohort: number
  predicted: number
  baseline: number
  medicine: number | null
  alert: number | null
  biomarker: number | null
}

function genChart(base: number, dir: 'up' | 'down', n: number): ChartPoint[] {
  const pts: ChartPoint[] = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const d = dir === 'down' ? -t * base * 0.35 : t * base * 0.3
    const noise = (Math.random() - 0.5) * base * 0.12
    const v = Math.max(1, base + d + noise)
    pts.push({
      date: MONTHS[i],
      cohort: Math.round(v),
      predicted: Math.round(base * (1 + (dir === 'down' ? -t * 0.2 : t * 0.15))),
      baseline: Math.round(base),
      medicine: i === 1 || i === 4 || i === 7 ? Math.round(v) + 4 : null,
      alert: i === 5 ? Math.round(v) - 3 : null,
      biomarker: i === 3 || i === 8 ? Math.round(v) + 2 : null,
    })
  }
  return pts
}

// Appointment helpers — relative to today so "Today" / "Tomorrow" always works
const APPT_OFFSETS = [0, 0, 1, 2, 3, 5, 7, 8, 10, 14, 14, 21, 28, 35, 42, 60, 90, null, null, null]
const APPT_TYPES   = ['Routine Visit', 'Gene Therapy Follow-up', 'Lab Draw', 'Cardiology Consult', 'Physical Therapy', 'Pulmonology', 'Urgent Follow-up', 'Neurology']
const APPT_TIMES   = ['09:00', '10:30', '11:00', '14:00', '15:30', '08:30', '13:00']
const APPT_LOCS    = ['Main Campus — Neurology', 'Gene Therapy Center', 'Lab Services', 'Cardiology Suite', 'Rehabilitation Gym']

function addDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

const FIRST_NAMES = ["Liam","Noah","Oliver","James","Elijah","Henry","Lucas","Ben","Theodore","Jack","Levi","Alex","Mason","Ethan","Daniel","Jacob","Logan","Sebastian","Aiden","Owen","Samuel","Ryan","Nathan","Caleb","Christian","Hunter","Andrew","Joshua","Isaiah","Thomas","David","Carter","Luke","Dylan","Jayden","Gabriel","Anthony","Isaac","Lincoln","Julian","Chris","Maverick","Josiah","Ezra","Adrian","Miles","Leo","Mateo","Diego","Rafael"]
const LAST_NAMES = ["Smith","Johnson","Williams","Brown","Garcia","Miller","Davis","Rodriguez","Martinez","Anderson","Taylor","Thomas","Moore","Jackson","Martin","Lee","Perez","White","Harris","Clark","Lewis","Robinson","Walker","Young","Allen"]

function mkPatient(i: number): MockPatient {
  const isGT = i < 25
  const age = 4 + Math.floor(Math.random() * 16)
  const fn = FIRST_NAMES[i]
  const ln = LAST_NAMES[i % 25]
  const ck = isGT ? 800 + Math.round(Math.random() * 2500) : 8000 + Math.round(Math.random() * 18000)
  const nsaa = age > 14 && !isGT ? Math.floor(Math.random() * 8) : isGT ? 18 + Math.floor(Math.random() * 16) : 4 + Math.floor(Math.random() * 20)
  const pNsaa = nsaa + Math.floor(Math.random() * 10) - 3
  const trop = isGT ? 8 + Math.round(Math.random() * 22) : 35 + Math.round(Math.random() * 110)
  const bnp = isGT ? 20 + Math.round(Math.random() * 50) : 80 + Math.round(Math.random() * 180)
  const vitd = isGT ? 30 + Math.round(Math.random() * 20) : 10 + Math.round(Math.random() * 16)
  const hba1c = +(5.0 + Math.random() * (isGT ? 0.5 : 1.2)).toFixed(1)
  const ggt = isGT ? 10 + Math.round(Math.random() * 20) : 12 + Math.round(Math.random() * 22)
  const sixmwt = nsaa === 0 ? 0 : Math.round(nsaa * 13 + Math.random() * 40)
  const pCk = Math.round(isGT ? ck * (1.1 + Math.random() * 0.3) : ck * (0.82 + Math.random() * 0.12))
  const comp = Math.min(100, Math.max(8, Math.round((nsaa / 34) * 40 + (sixmwt / 500) * 30 + (1 - Math.min(ck, 20000) / 20000) * 30)))
  const pComp = comp + Math.floor(Math.random() * 14) - 4
  const dob = new Date(2026 - age, Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28))
  const risk = trop > 100 || ck > 25000 || (sixmwt < 300 && sixmwt > 0) ? 'High Risk' : ck > 15000 || vitd < 18 ? 'Moderate' : 'Stable'
  const rc = risk === 'High Risk' ? C.red : risk === 'Moderate' ? C.orange : C.green

  return {
    id: i + 1,
    chart_id: `DMD-${1001 + i}`,
    first_name: fn,
    last_name: ln,
    middle_name: null,
    nick_name: null,
    date_of_birth: `${dob.getFullYear()}-${String(dob.getMonth()+1).padStart(2,'0')}-${String(dob.getDate()).padStart(2,'0')}`,
    age,
    gender: 'Male',
    race: 'Unknown',
    city: 'Boston',
    state: 'MA',
    cohort: isGT ? 'Gene Therapy' : 'Non-Gene Therapy',
    gene_therapy_start_date: isGT ? '2024-01-15' : null,
    gene_therapy_product: isGT ? (i % 2 ? 'Elevidys' : 'SRP-9001') : null,
    gene_therapy_week: isGT ? Math.floor(Math.random() * 52) + 1 : null,
    steroid_regimen: i % 2 ? 'Deflazacort' : 'Prednisone',
    ambulatory_status: nsaa > 10 ? 'Ambulatory' : nsaa > 0 ? 'Transitioning' : 'Non-Ambulatory',
    patient_status: 'Active',
    doctor: 1,
    notes: null,
    latest_ck: ck,
    latest_nsaa: nsaa,
    latest_6mwt: sixmwt > 0 ? sixmwt : null,
    risk_level: risk,
    ck, pCk, ast: Math.round(ck * 0.024), alt: Math.round(ck * 0.017), ggt,
    lac: +(1 + Math.random() * 1.5).toFixed(1), trop, bnp,
    chol: 150 + Math.round(Math.random() * 65), ldl: 80 + Math.round(Math.random() * 55),
    hdl: 35 + Math.round(Math.random() * 28), tg: 90 + Math.round(Math.random() * 75),
    vitd, ca: +(8.5 + Math.random() * 1.8).toFixed(1) as unknown as number,
    phos: +(3 + Math.random() * 1.1).toFixed(1) as unknown as number,
    pth: 20 + Math.round(Math.random() * 38), alp: 80 + Math.round(Math.random() * 110),
    ctx: +(0.15 + Math.random() * 0.38).toFixed(2) as unknown as number, hba1c,
    ins: +(5 + Math.random() * 16).toFixed(1) as unknown as number, glu: 75 + Math.round(Math.random() * 32),
    testo: age < 10 ? 5 + Math.round(Math.random() * 12) : 50 + Math.round(Math.random() * 280),
    fsh: +(0.5 + Math.random() * 6.5).toFixed(1) as unknown as number,
    bili: +(0.2 + Math.random() * 0.75).toFixed(1) as unknown as number,
    alb: +(3.5 + Math.random() * 1.3).toFixed(1) as unknown as number,
    cysC: +(0.55 + Math.random() * 0.33).toFixed(2) as unknown as number,
    cr: +(0.15 + Math.random() * 0.18).toFixed(2) as unknown as number,
    bun: 8 + Math.round(Math.random() * 9),
    wbc: +(5 + Math.random() * 4.5).toFixed(1) as unknown as number,
    hgb: +(12 + Math.random() * 3.5).toFixed(1) as unknown as number,
    plt: 160 + Math.round(Math.random() * 180),
    pt: +(10 + Math.random() * 2.8).toFixed(1) as unknown as number,
    inr: +(0.9 + Math.random() * 0.18).toFixed(2) as unknown as number,
    ptt: +(26 + Math.random() * 7).toFixed(1) as unknown as number,
    tsh: +(0.8 + Math.random() * 2.2).toFixed(1) as unknown as number,
    b12: 300 + Math.round(Math.random() * 380),
    mg: +(1.7 + Math.random() * 0.35).toFixed(1) as unknown as number,
    nsaa, pNsaa, sixmwt, gowers: nsaa > 5 ? +(3 + Math.random() * 9).toFixed(1) as unknown as number : null,
    comp, pComp, isGT, rc,
    next_appointment_date: (() => {
      const offset = APPT_OFFSETS[i % APPT_OFFSETS.length]
      return offset !== null ? addDays(offset) : null
    })(),
    next_appointment_time: APPT_OFFSETS[i % APPT_OFFSETS.length] !== null ? APPT_TIMES[i % APPT_TIMES.length] : null,
    next_appointment_type: APPT_OFFSETS[i % APPT_OFFSETS.length] !== null ? APPT_TYPES[i % APPT_TYPES.length] : null,
    chart: genChart(50, isGT ? 'up' : 'down', 10),
    ckChart: genChart(isGT ? ck * 2 : ck * 0.6, isGT ? 'down' : 'up', 10),
    ai: isGT
      ? `Patient shows ${ck < 2500 ? 'positive' : 'moderate'} response to gene therapy with ${ck < 2500 ? 'significant CK reduction' : 'CK trending down'}. ${trop < 30 ? 'Cardiac markers stable.' : 'Troponin requires monitoring.'} ${hba1c > 5.7 ? 'Steroid-related side effects emerging. Monitoring and dosage adjustment recommended.' : 'Metabolic profile within acceptable range.'}`
      : `Patient shows ${ck > 18000 ? 'moderate but accelerating' : 'gradual'} disease progression with declining functional scores${vitd < 20 ? ' and pulmonary deterioration' : ''}. ${trop > 80 ? 'Cardiac involvement detected.' : ''} Monitoring and dosage adjustment recommended.`,
  }
}

// Generate 50 mock patients deterministically
let _mockPatients: MockPatient[] | null = null
export function getMockPatients(): MockPatient[] {
  if (!_mockPatients) {
    // Seed random for determinism
    _mockPatients = Array.from({ length: 50 }, (_, i) => mkPatient(i))
  }
  return _mockPatients
}

export function getMockPatient(id: number): MockPatient | undefined {
  return getMockPatients().find(p => p.id === id)
}

export function getMockTiles(patient: MockPatient): TileData[] {
  const p = patient
  const s = (v: number | null, h: number, l?: number): 'RED' | 'YELLOW' | 'GREEN' =>
    v === null ? 'GREEN' : v > h * 1.5 ? 'RED' : v > h ? 'YELLOW' : (l && v < l) ? 'YELLOW' : 'GREEN'

  // Realistic lab draw dates — different panels drawn at different clinic visits
  const ts = {
    muscle:  '2026-02-12',  // most recent comprehensive metabolic
    cardiac: '2026-02-12',
    bone:    '2025-12-18',  // quarterly bone panel
    steroid: '2026-01-07',  // monthly steroid monitoring
    organ:   '2026-02-12',
    general: '2026-01-07',
  }

  return [
    {
      tile_id: 'muscle',
      title: 'MUSCLE',
      icon: '💪',
      color: C.red,
      overall_status: p.ck > 15000 ? (p.ck > 25000 ? 'RED' : 'YELLOW') : 'GREEN',
      alert_text: p.ck > 25000 ? '🚨 CK critically elevated' : p.ck > 15000 ? '⚠️ CK elevated — muscle breakdown' : '✅ Stable — no concerns',
      labs: [
        { name: 'CK', observation_description: 'CK SerPl-cCnc', value: p.ck, unit: 'U/L', normal_range: '0-200', abnormal_status: p.ck > 200 ? 'H' : null, is_abnormal: p.ck > 200, timestamp: ts.muscle, alert_color: p.ck > 25000 ? 'RED' : p.ck > 15000 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: p.ck > p.pCk ? 'up' : 'down', pct_change: ((p.ck - p.pCk) / p.pCk) * 100 },
        { name: 'AST', observation_description: 'AST SerPl-cCnc', value: p.ast, unit: 'U/L', normal_range: '10-40', abnormal_status: p.ast > 40 ? 'H' : null, is_abnormal: p.ast > 40, timestamp: ts.muscle, alert_color: s(p.ast, 40), alert_label: '', trend_direction: null, pct_change: null },
        { name: 'ALT', observation_description: 'ALT SerPl-cCnc', value: p.alt, unit: 'U/L', normal_range: '7-56', abnormal_status: p.alt > 56 ? 'H' : null, is_abnormal: p.alt > 56, timestamp: ts.muscle, alert_color: s(p.alt, 56), alert_label: '', trend_direction: null, pct_change: null },
        { name: 'GGT', observation_description: 'GGT SerPl-cCnc', value: p.ggt, unit: 'U/L', normal_range: '8-61', abnormal_status: p.ggt > 61 ? 'H' : null, is_abnormal: p.ggt > 61, timestamp: ts.muscle, alert_color: p.ggt > 60 ? 'RED' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Lactic Acid', observation_description: 'Lactic Acid Bld-sCnc', value: p.lac, unit: 'mmol/L', normal_range: '0.5-2.2', abnormal_status: null, is_abnormal: false, timestamp: ts.muscle, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
    {
      tile_id: 'cardiac',
      title: 'CARDIAC',
      icon: '❤️',
      color: '#f43f5e',
      overall_status: p.trop > 100 ? 'RED' : p.trop > 34 ? 'YELLOW' : 'GREEN',
      alert_text: p.trop > 100 ? '🚨 Troponin elevated — cardiac evaluation needed' : p.bnp > 200 ? '🚨 BNP elevated — cardiac failure risk' : '✅ Cardiac markers stable',
      labs: [
        { name: 'Troponin', observation_description: 'Troponin I SerPl-mCnc', value: p.trop, unit: 'ng/L', normal_range: '0-34', abnormal_status: p.trop > 34 ? 'H' : null, is_abnormal: p.trop > 34, timestamp: ts.cardiac, alert_color: p.trop > 100 ? 'RED' : p.trop > 34 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'BNP', observation_description: 'Natriuretic peptide B SerPl', value: p.bnp, unit: 'pg/mL', normal_range: '0-100', abnormal_status: p.bnp > 100 ? 'H' : null, is_abnormal: p.bnp > 100, timestamp: ts.cardiac, alert_color: p.bnp > 200 ? 'RED' : p.bnp > 100 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'LDL', observation_description: 'LDL SerPl-mCnc', value: p.ldl, unit: 'mg/dL', normal_range: '0-130', abnormal_status: null, is_abnormal: false, timestamp: ts.cardiac, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'HDL', observation_description: 'HDL SerPl-mCnc', value: p.hdl, unit: 'mg/dL', normal_range: '40-60', abnormal_status: null, is_abnormal: false, timestamp: ts.cardiac, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
    {
      tile_id: 'bone',
      title: 'BONE',
      icon: '🦴',
      color: C.orange,
      overall_status: p.vitd < 20 ? 'RED' : p.vitd < 30 ? 'YELLOW' : 'GREEN',
      alert_text: p.vitd < 20 ? '⚠️ Vitamin D critically low — fracture risk HIGH' : p.vitd < 30 ? '⚠️ Vitamin D suboptimal' : '✅ Bone markers within range',
      labs: [
        { name: 'Vit D', observation_description: '25-hydroxyvitamin D3 SerPl-mCnc', value: p.vitd, unit: 'ng/mL', normal_range: '30-100', abnormal_status: p.vitd < 30 ? 'L' : null, is_abnormal: p.vitd < 30, timestamp: ts.bone, alert_color: p.vitd < 20 ? 'RED' : p.vitd < 30 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Calcium', observation_description: 'Calcium SerPl-mCnc', value: p.ca, unit: 'mg/dL', normal_range: '8.5-10.5', abnormal_status: null, is_abnormal: false, timestamp: ts.bone, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'PTH', observation_description: 'Parathyrin SerPl-mCnc', value: p.pth, unit: 'pg/mL', normal_range: '15-65', abnormal_status: null, is_abnormal: false, timestamp: ts.bone, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'CTX', observation_description: 'b-CrossLaps Ser', value: p.ctx, unit: 'ng/mL', normal_range: '0-0.5', abnormal_status: p.ctx > 0.5 ? 'H' : null, is_abnormal: p.ctx > 0.5, timestamp: ts.bone, alert_color: p.ctx > 0.5 ? 'RED' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
    {
      tile_id: 'steroid',
      title: 'STEROID FX',
      icon: '💊',
      color: C.purple,
      overall_status: p.hba1c > 6.5 ? 'RED' : p.hba1c > 5.7 ? 'YELLOW' : 'GREEN',
      alert_text: p.hba1c > 6.5 ? '🚨 HbA1c in diabetic range' : p.hba1c > 5.7 ? '⚠️ Pre-diabetic range — steroid metabolic effect' : '✅ Metabolic profile acceptable',
      labs: [
        { name: 'HbA1c', observation_description: 'Hemoglobin A1c/Hemoglobin.total Bld', value: p.hba1c, unit: '%', normal_range: '4.0-5.7', abnormal_status: p.hba1c > 5.7 ? 'H' : null, is_abnormal: p.hba1c > 5.7, timestamp: ts.steroid, alert_color: p.hba1c > 6.5 ? 'RED' : p.hba1c > 5.7 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Glucose', observation_description: 'Glucose SerPl-mCnc', value: p.glu, unit: 'mg/dL', normal_range: '70-100', abnormal_status: p.glu > 100 ? 'H' : null, is_abnormal: p.glu > 100, timestamp: ts.steroid, alert_color: s(p.glu, 100), alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Insulin', observation_description: 'Insulin SerPl-mCnc', value: p.ins, unit: 'uIU/mL', normal_range: '2-20', abnormal_status: null, is_abnormal: false, timestamp: ts.steroid, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Testosterone', observation_description: 'Testosterone SerPl-mCnc', value: p.testo, unit: 'ng/dL', normal_range: '300-1000', abnormal_status: null, is_abnormal: false, timestamp: ts.steroid, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
    {
      tile_id: 'organ',
      title: 'ORGAN SAFETY',
      icon: '🧪',
      color: C.cyan,
      overall_status: p.ggt > 60 ? 'RED' : p.cysC > 0.95 ? 'YELLOW' : 'GREEN',
      alert_text: p.ggt > 60 ? '🚨 GGT elevated — true liver injury suspected' : p.cysC > 0.95 ? '⚠️ Cystatin C elevated — kidney function monitor' : '✅ Organ safety normal',
      labs: [
        { name: 'GGT', observation_description: 'GGT SerPl-cCnc', value: p.ggt, unit: 'U/L', normal_range: '8-61', abnormal_status: p.ggt > 61 ? 'H' : null, is_abnormal: p.ggt > 61, timestamp: ts.organ, alert_color: p.ggt > 60 ? 'RED' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Bilirubin', observation_description: 'Bilirubin SerPl-mCnc', value: p.bili, unit: 'mg/dL', normal_range: '0.1-1.2', abnormal_status: null, is_abnormal: false, timestamp: ts.organ, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Albumin', observation_description: 'Albumin SerPl-mCnc', value: p.alb, unit: 'g/dL', normal_range: '3.5-5.0', abnormal_status: null, is_abnormal: false, timestamp: ts.organ, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Cystatin C', observation_description: 'Cystatin C SerPl-mCnc', value: p.cysC, unit: 'mg/L', normal_range: '0.62-1.15', abnormal_status: p.cysC > 0.95 ? 'H' : null, is_abnormal: p.cysC > 0.95, timestamp: ts.organ, alert_color: p.cysC > 0.95 ? 'YELLOW' : 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'BUN', observation_description: 'Urea nitrogen SerPl-mCnc', value: p.bun, unit: 'mg/dL', normal_range: '7-20', abnormal_status: null, is_abnormal: false, timestamp: ts.organ, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
    {
      tile_id: 'general',
      title: 'GENERAL',
      icon: '📊',
      color: C.green,
      overall_status: 'GREEN',
      alert_text: '✅ Stable — no concerns',
      labs: [
        { name: 'Hgb', observation_description: 'Hemoglobin Bld-mCnc', value: p.hgb, unit: 'g/dL', normal_range: '11.5-16.5', abnormal_status: null, is_abnormal: false, timestamp: ts.general, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'Platelets', observation_description: 'Platelets # Bld', value: p.plt, unit: 'K/uL', normal_range: '150-400', abnormal_status: null, is_abnormal: false, timestamp: ts.general, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'WBC', observation_description: 'Leukocytes # Bld', value: p.wbc, unit: 'K/uL', normal_range: '4.5-11.0', abnormal_status: null, is_abnormal: false, timestamp: ts.general, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'TSH', observation_description: 'Thyrotropin SerPl-mCnc', value: p.tsh, unit: 'mIU/L', normal_range: '0.5-4.5', abnormal_status: null, is_abnormal: false, timestamp: ts.general, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
        { name: 'B12', observation_description: 'Vitamin B12 SerPl-mCnc', value: p.b12, unit: 'pg/mL', normal_range: '200-900', abnormal_status: null, is_abnormal: false, timestamp: ts.general, alert_color: 'GREEN', alert_label: '', trend_direction: null, pct_change: null },
      ],
    },
  ]
}

export function getMockMotorSummary(p: MockPatient): MotorSummary {
  return {
    latest_nsaa: p.nsaa,
    latest_6mwt: p.sixmwt > 0 ? p.sixmwt : null,
    latest_gowers: p.gowers,
    nsaa_change: p.nsaa - p.pNsaa,
    sixmwt_change: null,
    history: [],
  }
}

export function getMockTrends(p: MockPatient): TrendPoint[] {
  return p.ckChart.map((pt, i) => ({
    test_date: `2025-0${i + 1}-15`,
    test_name: 'CK SerPl-cCnc',
    numeric_value: pt.cohort,
    unit: 'U/L',
    normal_range: '0-200',
    abnormal_status: pt.cohort > 200 ? 'H' : null,
  }))
}

export function getMockAlerts(p: MockPatient): Alert[] {
  const alerts: Alert[] = []
  if (p.ck > 25000) alerts.push({ severity: 'critical', category: 'muscle', message: `🚨 CK critically elevated: ${p.ck.toLocaleString()} U/L`, lab: 'CK', value: p.ck, unit: 'U/L' })
  if (p.trop > 100) alerts.push({ severity: 'critical', category: 'cardiac', message: `🚨 Troponin elevated: ${p.trop} ng/L`, lab: 'Troponin', value: p.trop, unit: 'ng/L' })
  if (p.vitd < 20) alerts.push({ severity: 'critical', category: 'bone', message: `⚠️ Vitamin D critically low: ${p.vitd} ng/mL`, lab: 'Vit D', value: p.vitd, unit: 'ng/mL' })
  if (p.sixmwt > 0 && p.sixmwt < 300) alerts.push({ severity: 'critical', category: 'motor', message: `⚠️ 6MWT = ${p.sixmwt}m — HIGH RISK: ambulation at risk`, lab: '6MWT', value: p.sixmwt, unit: 'm' })
  if (p.ggt > 60) alerts.push({ severity: 'critical', category: 'organ', message: `🚨 GGT elevated: ${p.ggt} U/L`, lab: 'GGT', value: p.ggt, unit: 'U/L' })
  if (p.hba1c > 5.7) alerts.push({ severity: p.hba1c > 6.5 ? 'critical' : 'warning', category: 'steroid', message: `⚠️ HbA1c: ${p.hba1c}%`, lab: 'HbA1c', value: p.hba1c, unit: '%' })
  return alerts
}

function subDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().split('T')[0]
}

export function getMockAppointments(patientId: number): Appointment[] {
  const i = patientId - 1  // patients are 1-indexed
  const appts: Appointment[] = []
  let idSeq = patientId * 100

  // Past appointments (completed)
  const pastOffsets = [60, 45, 30, 14, 7]
  pastOffsets.forEach((offset, j) => {
    appts.push({
      id: idSeq++,
      patient: patientId,
      doctor: 1,
      appointment_date: subDays(offset),
      appointment_time: APPT_TIMES[(i + j) % APPT_TIMES.length],
      appointment_type: APPT_TYPES[(i + j) % APPT_TYPES.length],
      status: 'Completed',
      location: APPT_LOCS[(i + j) % APPT_LOCS.length],
      notes: null,
    })
  })

  // Next upcoming appointment (if patient has one)
  const nextOffset = APPT_OFFSETS[i % APPT_OFFSETS.length]
  if (nextOffset !== null) {
    appts.push({
      id: idSeq++,
      patient: patientId,
      doctor: 1,
      appointment_date: addDays(nextOffset),
      appointment_time: APPT_TIMES[i % APPT_TIMES.length],
      appointment_type: APPT_TYPES[i % APPT_TYPES.length],
      status: 'Scheduled',
      location: APPT_LOCS[i % APPT_LOCS.length],
      notes: null,
    })
  }

  return appts.sort((a, b) => a.appointment_date.localeCompare(b.appointment_date))
}
