'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Deal, DealStatus, PaginatedResponse } from '@/lib/types'
import type { PipelineStage } from '@/lib/contracts/pipeline-stages'

export interface PipelineFilter {
  page?: number
  limit?: number
  status?: DealStatus
  agentId?: string
}

export function usePipeline(filter: PipelineFilter = {}) {
  return useQuery({
    queryKey: ['pipeline', filter],
    queryFn: async () => {
      const limit = Math.min(filter.limit ?? 100, 100)
      const res = await api.get<PaginatedResponse<Deal>>('/api/v1/deals', {
        params: { ...filter, limit },
      })
      return res.data
    },
  })
}

export function useMoveDeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, pipelineStage }: { id: string; pipelineStage: PipelineStage }) => {
      const res = await api.patch<Deal>(`/api/v1/deals/${id}`, { pipelineStage })
      return res.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline'] }),
  })
}
