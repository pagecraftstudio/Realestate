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

/** Every unpaid installment of a deal, oldest first. A plan can be longer than one page. */
export function useOpenInstallments(dealId: string) {
  return useQuery({
    queryKey: ['installments', 'open', dealId],
    enabled: !!dealId,
    queryFn: async () => {
      const all: Installment[] = []
      for (let page = 1, pages = 1; page <= pages; page++) {
        const { data } = await api.get<PaginatedResponse<Installment>>('/api/v1/installments', { params: { dealId, page, limit: 100 } })
        all.push(...data.data)
        pages = data.meta.pages
      }
      return all.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED')
    },
  })
}

export interface CollectionsSummary {
  overdue: { amount: number; count: number }
  next30: { amount: number; count: number }
  lateFees: number
  cheques: { amount: number; count: number }
  aging: Record<'d30' | 'd60' | 'd90' | 'older', { amount: number; count: number }>
  months: { month: string; amount: number; count: number }[]
  projects: { name: string; overdue: number; next30: number }[]
}

// Under the 'installments' key, so recording a payment refreshes it.
export function useCollectionsSummary() {
  return useQuery({
    queryKey: ['installments', 'summary'],
    queryFn: async () => (await api.get<CollectionsSummary>('/api/v1/installments/summary')).data,
  })
}
