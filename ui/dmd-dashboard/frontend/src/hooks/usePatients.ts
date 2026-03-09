import { useQuery } from '@tanstack/react-query'
import { fetchPatients, fetchPatient, fetchAlerts, fetchAppointments } from '../api/client'
import type { TimeRange } from '../types'

export function usePatients() {
  return useQuery({
    queryKey: ['patients'],
    queryFn: fetchPatients,
  })
}

export function usePatient(id: number | null) {
  return useQuery({
    queryKey: ['patient', id],
    queryFn: () => fetchPatient(id!),
    enabled: id !== null,
  })
}

export function usePatientAlerts(id: number | null) {
  return useQuery({
    queryKey: ['alerts', id],
    queryFn: () => fetchAlerts(id!),
    enabled: id !== null,
    staleTime: 2 * 60 * 1000,
  })
}

export function useAppointments(id: number | null) {
  return useQuery({
    queryKey: ['appointments', id],
    queryFn: () => fetchAppointments(id!),
    enabled: id !== null,
    staleTime: 5 * 60 * 1000,
  })
}
