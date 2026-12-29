'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginatedResponse } from '@/lib/types'
import type { Commission, CommissionStatus } from '@/lib/types-20c'

export interface CommissionsFilter {
  page?: number
  limit?: number
  status?: string
  agentId?: string
  dealId?: string
}

export function useCommissions(filter: CommissionsFilter = {}) {
  return useQuery({
    queryKey: ['commissions', filter],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Commission>>('/api/v1/commissions', { params: filter })
      return res.data
    },
  })
}

const setStatus = (id: string, status: CommissionStatus) =>
  api.patch<Commission>(`/api/v1/commissions/${id}/status`, { status })

function useCommissionMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    // Also after a failure: some of several changes may have gone through.
    onSettled: () => qc.invalidateQueries({ queryKey: ['commissions'] }),
  })
}

export function useApproveCommission(id: string) {
  return useCommissionMutation<void>(() => setStatus(id, 'APPROVED'))
}

/** The server allows APPROVED -> PAYABLE -> PAID, one step at a time. */
export function useMarkCommissionPaid(id: string) {
  return useCommissionMutation<CommissionStatus>(async (from) => {
    if (from === 'APPROVED') await setStatus(id, 'PAYABLE')
    await setStatus(id, 'PAID')
  })
}

export function useBulkApproveCommissions() {
  return useCommissionMutation<string[]>((ids) => Promise.all(ids.map((id) => setStatus(id, 'APPROVED'))))
}
