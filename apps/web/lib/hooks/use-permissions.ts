'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface RolePermissions {
  rights: string[]
  grantable: string[]
  roles: { role: string; rights: string[]; custom: boolean; editable: boolean }[]
}

export function usePermissions() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: async () => (await api.get<RolePermissions>('/api/v1/permissions')).data,
  })
}

/** `rights: null` puts the role back on its defaults. */
export function useSetRolePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ role, rights }: { role: string; rights: string[] | null }) =>
      (await api.put<RolePermissions>(`/api/v1/permissions/${role}`, { rights })).data,
    onSuccess: (data) => qc.setQueryData(['permissions'], data),
  })
}
