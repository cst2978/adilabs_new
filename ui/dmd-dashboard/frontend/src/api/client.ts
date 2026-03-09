import axios from 'axios'
import type {
  LoginResponse, PatientSummary, PatientDetail,
  TileData, MotorSummary, TrendPoint, LabResult,
  Alert, BiomarkerGroup, BiomarkerPreference,
  Appointment, TimeRange,
} from '../types'

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

export const http = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
})

// Attach Authorization header from localStorage token
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('dmd_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Auth ────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<LoginResponse> {
  if (USE_MOCK) {
    if (password !== 'demo') throw new Error('Invalid credentials. Use password: demo')
    return {
      token: 'mock-jwt-token',
      doctor_id: 1,
      name: 'Dr. Sarah Mitchell',
      job_title: 'Pediatric Neurologist',
    }
  }
  const { data } = await http.post<LoginResponse>('/auth/login', { email, password })
  return data
}

// ── Patients ────────────────────────────────────────────────────────────────

export async function fetchPatients(): Promise<PatientSummary[]> {
  if (USE_MOCK) {
    const { getMockPatients } = await import('../utils/mockData')
    return getMockPatients()
  }
  const { data } = await http.get<PatientSummary[]>('/patients')
  return data
}

export async function fetchPatient(id: number): Promise<PatientDetail> {
  if (USE_MOCK) {
    const { getMockPatient } = await import('../utils/mockData')
    const p = getMockPatient(id)
    if (!p) throw new Error('Patient not found')
    return p
  }
  const { data } = await http.get<PatientDetail>(`/patients/${id}`)
  return data
}

// ── Tiles ────────────────────────────────────────────────────────────────────

export async function fetchTiles(patientId: number, timeRange: TimeRange): Promise<TileData[]> {
  if (USE_MOCK) {
    const { getMockPatient, getMockTiles } = await import('../utils/mockData')
    const p = getMockPatient(patientId)
    if (!p) return []
    return getMockTiles(p)
  }
  const { data } = await http.get<TileData[]>(`/patients/${patientId}/tiles`, {
    params: { time_range: timeRange },
  })
  return data
}

// ── Labs ─────────────────────────────────────────────────────────────────────

export async function fetchLabs(
  patientId: number,
  timeRange: TimeRange,
  codes?: string[],
): Promise<LabResult[]> {
  if (USE_MOCK) return []
  const params: Record<string, string> = { time_range: timeRange }
  if (codes?.length) params.codes = codes.join(',')
  const { data } = await http.get<LabResult[]>(`/patients/${patientId}/labs`, { params })
  return data
}

export async function fetchTrends(
  patientId: number,
  timeRange: TimeRange,
  descriptions?: string[],
): Promise<TrendPoint[]> {
  if (USE_MOCK) {
    const { getMockPatient, getMockTrends } = await import('../utils/mockData')
    const p = getMockPatient(patientId)
    if (!p) return []
    return getMockTrends(p)
  }
  const params: Record<string, string> = { time_range: timeRange }
  if (descriptions?.length) params.descriptions = descriptions.join(',')
  const { data } = await http.get<TrendPoint[]>(`/patients/${patientId}/trends`, { params })
  return data
}

// ── Motor ────────────────────────────────────────────────────────────────────

export async function fetchMotor(patientId: number): Promise<MotorSummary> {
  if (USE_MOCK) {
    const { getMockPatient, getMockMotorSummary } = await import('../utils/mockData')
    const p = getMockPatient(patientId)
    if (!p) return { latest_nsaa: null, latest_6mwt: null, latest_gowers: null, nsaa_change: null, sixmwt_change: null, history: [] }
    return getMockMotorSummary(p)
  }
  const { data } = await http.get<MotorSummary>(`/patients/${patientId}/motor`)
  return data
}

// ── Alerts ───────────────────────────────────────────────────────────────────

export async function fetchAlerts(patientId: number): Promise<Alert[]> {
  if (USE_MOCK) {
    const { getMockPatient, getMockAlerts } = await import('../utils/mockData')
    const p = getMockPatient(patientId)
    if (!p) return []
    return getMockAlerts(p)
  }
  const { data } = await http.get<Alert[]>(`/patients/${patientId}/alerts`)
  return data
}

// ── Appointments ─────────────────────────────────────────────────────────────

export async function fetchAppointments(patientId: number): Promise<Appointment[]> {
  if (USE_MOCK) {
    const { getMockAppointments } = await import('../utils/mockData')
    return getMockAppointments(patientId)
  }
  const { data } = await http.get<Appointment[]>(`/patients/${patientId}/appointments`)
  return data
}

// ── Biomarker Catalog ────────────────────────────────────────────────────────

export async function fetchBiomarkerCatalog(): Promise<BiomarkerGroup[]> {
  if (USE_MOCK) {
    const { default: catalog } = await import('../utils/biomarkerCatalog')
    return catalog
  }
  const { data } = await http.get<BiomarkerGroup[]>('/biomarkers/catalog')
  return data
}

export async function fetchBiomarkerPrefs(): Promise<BiomarkerPreference> {
  if (USE_MOCK) {
    const saved = localStorage.getItem('dmd_biomarker_prefs')
    if (saved) return JSON.parse(saved)
    return { selected: [] }
  }
  const { data } = await http.get<BiomarkerPreference>('/preferences/biomarkers')
  return data
}

export async function saveBiomarkerPrefs(selected: string[]): Promise<BiomarkerPreference> {
  if (USE_MOCK) {
    const pref = { selected }
    localStorage.setItem('dmd_biomarker_prefs', JSON.stringify(pref))
    return pref
  }
  const { data } = await http.post<BiomarkerPreference>('/preferences/biomarkers', { selected })
  return data
}
