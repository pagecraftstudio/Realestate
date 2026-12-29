'use client'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginatedResponse } from '@/lib/types'
import type { Installment } from '@/lib/types-20c'

export interface InstallmentsFilter {
  page?: number
  limit?: number
  dealId?: string
  status?: string
  overdueOnly?: boolean
  from?: string
  to?: string
}

export function useInstallments(filter: InstallmentsFilter = {}) {
  return useQuery({
    queryKey: ['installments', filter],
    queryFn: async () => {
      const { overdueOnly, ...params } = filter
      if (overdueOnly) params.status = 'OVERDUE'
      const res = await api.get<PaginatedResponse<Installment>>('/api/v1/installments', { params })
      return res.data
    },
  })
}
