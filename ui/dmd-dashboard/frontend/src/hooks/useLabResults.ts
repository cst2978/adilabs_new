import { useQuery } from '@tanstack/react-query'
import { fetchTiles, fetchTrends, fetchLabs } from '../api/client'
import type { TimeRange } from '../types'

export function useTiles(patientId: number | null, timeRange: TimeRange) {
  return useQuery({
    queryKey: ['tiles', patientId, timeRange],
    queryFn: () => fetchTiles(patientId!, timeRange),
    enabled: patientId !== null,
  })
}

export function useTrends(patientId: number | null, timeRange: TimeRange, descriptions?: string[]) {
  return useQuery({
    queryKey: ['trends', patientId, timeRange, descriptions],
    queryFn: () => fetchTrends(patientId!, timeRange, descriptions),
    enabled: patientId !== null,
  })
}

export function useLabs(patientId: number | null, timeRange: TimeRange, codes?: string[]) {
  return useQuery({
    queryKey: ['labs', patientId, timeRange, codes],
    queryFn: () => fetchLabs(patientId!, timeRange, codes),
    enabled: patientId !== null,
  })
}
