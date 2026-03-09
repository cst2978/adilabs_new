// ── Auth ────────────────────────────────────────────────────────────────────

export interface LoginResponse {
  token: string
  doctor_id: number
  name: string
  job_title: string
}

export interface AuthUser {
  doctor_id: number
  name: string
  job_title: string
  token: string
}

// ── Patients ────────────────────────────────────────────────────────────────

export interface PatientSummary {
  id: number
  chart_id: string | null
  first_name: string
  last_name: string
  date_of_birth: string | null
  age: number | null
  cohort: string | null
  gene_therapy_product: string | null
  steroid_regimen: string | null
  ambulatory_status: string | null
  patient_status: string | null
  latest_ck: number | null
  latest_nsaa: number | null
  latest_6mwt: number | null
  risk_level: string | null
  next_appointment_date: string | null
  next_appointment_time: string | null
  next_appointment_type: string | null
}

export interface PatientDetail extends PatientSummary {
  doctor: number | null
  gender: string | null
  race: string | null
  middle_name: string | null
  nick_name: string | null
  city: string | null
  state: string | null
  gene_therapy_start_date: string | null
  gene_therapy_week: number | null
  notes: string | null
}

// ── Appointments ─────────────────────────────────────────────────────────────

export interface Appointment {
  id: number
  patient: number
  doctor: number
  appointment_date: string
  appointment_time: string | null
  appointment_type: string | null
  status: string | null
  location: string | null
  notes: string | null
}

// ── Lab Results ─────────────────────────────────────────────────────────────

export interface LabResult {
  id: number
  lab_order: number
  observation_code: string | null
  observation_description: string | null
  value: string | null
  numeric_value: number | null
  unit: string | null
  normal_range: string | null
  abnormal_status: string | null
  is_abnormal: string | null
  timestamp: string | null
}

export interface TrendPoint {
  test_date: string
  test_name: string
  numeric_value: number | null
  unit: string | null
  normal_range: string | null
  abnormal_status: string | null
}

// ── Clinical Tiles ──────────────────────────────────────────────────────────

export interface TileLabValue {
  name: string
  observation_description: string
  value: number | null
  unit: string | null
  normal_range: string | null
  abnormal_status: string | null
  is_abnormal: boolean
  timestamp: string | null
  alert_color: 'GREEN' | 'YELLOW' | 'RED'
  alert_label: string
  trend_direction: 'up' | 'down' | 'stable' | null
  pct_change: number | null
}

export interface TileData {
  tile_id: string
  title: string
  icon: string
  color: string
  overall_status: 'GREEN' | 'YELLOW' | 'RED'
  alert_text: string
  labs: TileLabValue[]
}

// ── Motor Function ──────────────────────────────────────────────────────────

export interface MotorTest {
  observation_date: string
  attribute: string
  value: string | null
  value1_data: string | null
  value1_unit: string | null
  value2_data: string | null
  value2_unit: string | null
  numeric_value: number | null
}

export interface MotorSummary {
  latest_nsaa: number | null
  latest_6mwt: number | null
  latest_gowers: number | null
  nsaa_change: number | null
  sixmwt_change: number | null
  history: MotorTest[]
}

// ── Alerts ──────────────────────────────────────────────────────────────────

export interface Alert {
  severity: 'critical' | 'warning' | 'info'
  category: string
  message: string
  lab: string | null
  value: number | null
  unit: string | null
}

// ── Biomarker Catalog ───────────────────────────────────────────────────────

export interface BiomarkerEntry {
  observation_description: string
  observation_code: string | null
  category: string
  is_gt_specific: boolean
  default_selected: boolean
}

export interface BiomarkerGroup {
  category: string
  biomarkers: BiomarkerEntry[]
}

export interface BiomarkerPreference {
  selected: string[]
}

// ── UI State ────────────────────────────────────────────────────────────────

export type TimeRange = '1W' | '1M' | '3M' | '6M' | '1Y'
export type ClinicalMenu = 'disease_progression' | 'therapy_response' | 'safety'
export type ClinicalTab = 'overview' | 'functional' | 'biomarkers' | 'organ_systems' | 'video_analytics' | 'timeline'
