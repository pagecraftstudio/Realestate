'use client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

function useMoneyMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      for (const key of ['deals', 'pipeline', 'installments', 'payments', 'cheques', 'commissions', 'units', 'analytics', 'reschedules']) qc.invalidateQueries({ queryKey: [key] })
    },
  })
}

export const useCancelDeal = () =>
  useMoneyMutation(({ id, reason }: { id: string; reason: string }) => api.patch(`/api/v1/deals/${id}/status`, { status: 'CANCELLED', reason }))

export const useRecordRefund = () =>
  useMoneyMutation((input: Record<string, unknown>) => api.post('/api/v1/refunds', input))

export const useVoidRefund = () =>
  useMoneyMutation(({ id, reason }: { id: string; reason: string }) => api.post(`/api/v1/refunds/${id}/void`, { reason }))
