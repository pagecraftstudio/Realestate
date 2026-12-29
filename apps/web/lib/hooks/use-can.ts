'use client'

import { useCallback } from 'react'
import { useAuthStore } from '@/stores/auth.store'
import { can, canAny, type Action, type PermissionRequirement, type Resource } from '@/lib/rbac'

/**
 * Frontend UX gating hook mirroring the backend RBAC matrix (`apps/api/src/lib/rbac.ts`).
 * Use strictly for progressive UI disclosure — security is always enforced server-side.
 */
export function useCan() {
  const role = useAuthStore((s) => s.user?.role)
  const permissions = useAuthStore((s) => s.user?.permissions)

  const check = useCallback(
    (resource: Resource, action: Action) => can(role, resource, action, permissions),
    [role, permissions],
  )

  const checkAny = useCallback(
    (requirements: PermissionRequirement[]) => canAny(role, requirements, permissions),
    [role, permissions],
  )

  return {
    role,
    can: check,
    canAny: checkAny,
  }
}
