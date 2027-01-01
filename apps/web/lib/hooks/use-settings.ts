'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface SalesRules {
  agentSeesAll:        boolean
  maxAgentDiscountPct: number | null
  leadAssignment:      'OFF' | 'ROUND_ROBIN' | 'LEAST_BUSY'
}

export interface ReservationRules {
  holdDays:           number | null
  minDeposit:         number | null
  agentNeedsApproval: boolean
  formTerms?:         string
}

export interface CollectionRules {
  graceDays:        number
  lateFeeType:      'NONE' | 'FIXED' | 'PERCENT_PER_MONTH'
  lateFeeValue:     number
  redepositBounced: boolean
  rescheduleApproverRoles?: string[]
}

export interface CommissionSettings {
  agentRate:     number
  managerRate:   number
  approverRoles: string[]
  payerRoles:    string[]
}

export interface FollowUpRule {
  id:        string
  name:      string
  kind:      'late' | 'due' | 'viewings' | 'leads'
  days:      number
  minAmount: number | null
  message:   string
}

export interface OrgSettings {
  id:       string
  name:     string
  slug:     string
  plan:     string
  status:   string
  settings: {
    currency?:             string
    timezone?:             string
    defaultLeadStatus?:    string
    notificationEmail?:    boolean
    notificationWhatsApp?: boolean
    sales?:                SalesRules
    reservations?:         ReservationRules
    collections?:          CollectionRules
    commissions?:          CommissionSettings
    followUpRules?:        FollowUpRule[]
  } | null
}

export interface LeadScoringRule {
  id:     string
  signal: string
  points: number
}

export interface UpdateOrgInput {
  name?:     string
  settings?: OrgSettings['settings']
}

export function useOrgSettings() {
  return useQuery({
    queryKey: ['settings', 'org'],
    queryFn:  async () => {
      const res = await api.get<OrgSettings>('/api/v1/settings/org')
      return res.data
    },
  })
}

export function useUpdateOrgSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateOrgInput) => {
      const res = await api.patch<OrgSettings>('/api/v1/settings/org', input)
      return res.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  })
}

export function useLeadScoringRules() {
  return useQuery({
    queryKey: ['settings', 'scoring-rules'],
    queryFn:  async () => {
      const res = await api.get<LeadScoringRule[]>('/api/v1/settings/lead-scoring-rules')
      return res.data
    },
  })
}

export function useUpsertScoringRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rule: Omit<LeadScoringRule, 'id'> & { id?: string }) => {
      const res = rule.id
        ? await api.patch<LeadScoringRule>(`/api/v1/settings/lead-scoring-rules/${rule.id}`, rule)
        : await api.post<LeadScoringRule>('/api/v1/settings/lead-scoring-rules', rule)
      return res.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'scoring-rules'] }),
  })
}
