'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginatedResponse, Deal, DealStatus } from '@/lib/types'
import type { DealDetail } from '@/lib/types-20c'
import type { PipelineStage } from '@/lib/contracts/pipeline-stages'

export interface DealsFilter {
  page?: number
  limit?: number
  status?: DealStatus
  pipelineStage?: PipelineStage
  agentId?: string
  customerId?: string
  search?: string
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}

export function useDeals(filter: DealsFilter = {}) {
  return useQuery({
    queryKey: ['deals', filter],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<Deal>>('/api/v1/deals', { params: filter })
      return res.data
    },
  })
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deals', id],
    queryFn: async () => {
      const res = await api.get<DealDetail>(`/api/v1/deals/${id}`)
      return res.data
    },
    enabled: !!id,
  })
}

export function useCreateDeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => (await api.post<Deal>('/api/v1/deals', data)).data,
    onSuccess: () => {
      for (const key of ['deals', 'pipeline', 'reservations', 'units', 'commissions']) qc.invalidateQueries({ queryKey: [key] })
    },
  })
}

export function useUpdateDealStage(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (pipelineStage: PipelineStage) => {
      const res = await api.patch<Deal>(`/api/v1/deals/${id}`, { pipelineStage })
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals', id] })
      qc.invalidateQueries({ queryKey: ['deals'] })
    },
  })
}

export function useUpdateDealStatus(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: DealStatus | { status: DealStatus; reason?: string }) => {
      const body = typeof payload === 'string' ? { status: payload } : payload
      const res = await api.patch<Deal>(`/api/v1/deals/${id}/status`, body)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals', id] })
      qc.invalidateQueries({ queryKey: ['deals'] })
      qc.invalidateQueries({ queryKey: ['pipeline'] })
    },
  })
}
