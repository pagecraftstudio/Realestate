import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type ChargeType = { id: string; name: string; method: 'FIXED' | 'PER_METER' | 'PERCENT'; value: string; frequency: 'ONCE' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' }

export const useChargeTypes = (enabled: boolean) =>
  useQuery({ queryKey: ['charge-types'], queryFn: async () => (await api.get<ChargeType[]>('/api/v1/charges/types')).data, enabled })
