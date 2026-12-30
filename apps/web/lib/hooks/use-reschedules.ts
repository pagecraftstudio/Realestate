'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface RescheduleRequest {
  id: string
  dealId: string
  reason: string
  requestedById: string
  changes: { installmentId: string; oldDueDate: string; oldAmount: string; dueDate: string; amount: string }[]
  deal: { dealNumber: string; customer: { fullName: string } }
}

export function useReschedules(dealId?: string, enabled = true) {
  return useQuery({
    queryKey: ['reschedules', dealId ?? 'all'],
    queryFn: async () => (await api.get<{ data: RescheduleRequest[] }>('/api/v1/reschedules', { params: { dealId } })).data.data,
    enabled,
  })
}

function useRescheduleMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    // Also after a failure: the usual cause is that the data moved underneath.
    onSettled: () => {
      for (const key of ['reschedules', 'deals', 'installments']) qc.invalidateQueries({ queryKey: [key] })
    },
  })
}

export const useRequestReschedule = () =>
  useRescheduleMutation((input: Record<string, unknown>) => api.post('/api/v1/reschedules', input))

export const useDecideReschedule = () =>
  useRescheduleMutation(({ id, approve }: { id: string; approve: boolean }) => approve ? api.post(`/api/v1/reschedules/${id}/approve`) : api.post(`/api/v1/reschedules/${id}/reject`))
