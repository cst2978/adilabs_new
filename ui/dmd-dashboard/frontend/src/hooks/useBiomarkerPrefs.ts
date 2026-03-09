import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchBiomarkerCatalog, fetchBiomarkerPrefs, saveBiomarkerPrefs } from '../api/client'

export function useBiomarkerCatalog() {
  return useQuery({
    queryKey: ['biomarker_catalog'],
    queryFn: fetchBiomarkerCatalog,
    staleTime: 60 * 60 * 1000, // catalog rarely changes
  })
}

export function useBiomarkerPrefs() {
  return useQuery({
    queryKey: ['biomarker_prefs'],
    queryFn: fetchBiomarkerPrefs,
  })
}

export function useSaveBiomarkerPrefs() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (selected: string[]) => saveBiomarkerPrefs(selected),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['biomarker_prefs'] }),
  })
}
