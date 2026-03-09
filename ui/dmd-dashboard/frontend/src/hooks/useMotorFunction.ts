import { useQuery } from '@tanstack/react-query'
import { fetchMotor } from '../api/client'

export function useMotorFunction(patientId: number | null) {
  return useQuery({
    queryKey: ['motor', patientId],
    queryFn: () => fetchMotor(patientId!),
    enabled: patientId !== null,
  })
}
