'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginatedResponse } from '@/lib/types'

export type ChequeStatus = 'RECEIVED' | 'DEPOSITED' | 'CLEARED' | 'BOUNCED' | 'REPLACED' | 'CANCELLED'

export interface Cheque {
  id: string
  dealId: string
  chequeNumber: string
  bankName: string
  amount: number
  dueDate: string
  status: ChequeStatus
  bounceReason: string | null
  deal: { dealNumber: string; customer: { fullName: string } }
}

export interface ChequesFilter {
  page?: number
  limit?: number
  status?: string
  dueToDeposit?: 'true'
}

export function useCheques(filter: ChequesFilter = {}) {
  return useQuery({
    queryKey: ['cheques', filter],
    queryFn: async () => (await api.get<PaginatedResponse<Cheque>>('/api/v1/cheques', { params: filter })).data,
  })
}

/** One cheque action. A cleared cheque is a payment, so money screens refresh too. */
function useChequeMutation<V>(send: (v: V) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSuccess: () => {
      for (const key of ['cheques', 'payments', 'installments', 'deals']) void qc.invalidateQueries({ queryKey: [key] })
    },
  })
}

export const useCreateCheque = () =>
  useChequeMutation((data: Record<string, unknown>) => api.post('/api/v1/cheques', data))

export const useReplaceCheque = () =>
  useChequeMutation(({ id, data }: { id: string; data: Record<string, unknown> }) => api.post(`/api/v1/cheques/${id}/replace`, data))

export const useChequeStatus = () =>
  useChequeMutation(({ id, data }: { id: string; data: Record<string, unknown> }) => api.post(`/api/v1/cheques/${id}/status`, data))
