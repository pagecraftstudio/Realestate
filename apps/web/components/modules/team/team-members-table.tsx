'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { UserX } from 'lucide-react'
import {
  useTeamMembers,
  useDeactivateMember,
  type UserRole,
  type UserStatus,
} from '@/lib/hooks/use-team'
import { useCan } from '@/lib/hooks/use-can'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
  DataTableSkeleton,
  LoadErrorBanner,
} from '@/components/shared/data-table'
import { Badge } from '@/components/ui/badge'
import { useFormatters } from '@/lib/hooks/use-formatters'

const ROLE_TONE: Record<UserRole, 'destructive' | 'accent' | 'champagne' | 'info' | 'warning' | 'success' | 'neutral'> = {
  SUPER_ADMIN:       'destructive',
  COMPANY_ADMIN:     'accent',
  SALES_MANAGER:     'champagne',
  SALES_AGENT:       'info',
  MARKETING_MANAGER: 'accent',
  ACCOUNTANT:        'warning',
  PROPERTY_MANAGER:  'success',
  VIEWER:            'neutral',
}

const FILTER_ROLES: UserRole[] = [
  'SALES_AGENT', 'SALES_MANAGER', 'COMPANY_ADMIN',
  'ACCOUNTANT', 'PROPERTY_MANAGER', 'MARKETING_MANAGER', 'VIEWER',
]

function DeactivateBtn({ userId, status }: { userId: string; status: UserStatus }) {
  const t = useTranslations('team')
  const [open, setOpen] = useState(false)
  const deactivate = useDeactivateMember(userId)
  if (status !== 'ACTIVE') return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        title={t('deactivate')}
        aria-label={t('deactivate')}
      >
        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('deactivateConfirm')}
        description={t('deactivateDesc')}
        confirmLabel={t('deactivate')}
        danger
        loading={deactivate.isPending}
        onConfirm={async () => {
          await deactivate.mutateAsync()
          setOpen(false)
        }}
      />
    </>
  )
}

export function TeamMembersTable() {
  const t = useTranslations('team')
  const tCommon = useTranslations('common')
  const { formatNumber } = useFormatters()
  const { can } = useCan()
  const canUpdate = can('users', 'update')
  const [filter, setFilter] = useState({ page: 1, limit: 20, role: '' })
  const { data, isLoading, isError, refetch } = useTeamMembers({
    page: filter.page,
    limit: filter.limit,
    role: filter.role || undefined,
  })

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <select
          aria-label={t('allRoles')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={filter.role}
          onChange={(e) => setFilter((f) => ({ ...f, role: e.target.value, page: 1 }))}
        >
          <option value="">{t('allRoles')}</option>
          {FILTER_ROLES.map((r) => (
            <option key={r} value={r}>{t(`roles.${r}`)}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <DataTableSkeleton rows={6} />
      ) : isError ? (
        <LoadErrorBanner onRetry={() => void refetch()} />
      ) : !data?.data.length ? (
        <EmptyState title={t('noMembers')} description={t('noMembersDesc')} />
      ) : (
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('memberCol')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('email')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('role')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('status')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('leads')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('teamCol')}</DataTableHeaderCell>
              {canUpdate && (
                <DataTableHeaderCell align="end">
                  <span className="sr-only">{tCommon('actions')}</span>
                </DataTableHeaderCell>
              )}
            </tr>
          </DataTableHead>
          <DataTableBody>
            {data.data.map((m) => (
              <tr key={m.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3 whitespace-nowrap">
                  <AgentAvatar
                    agent={{ id: m.id, profile: m.profile ? { ...m.profile } : null }}
                    size="sm"
                  />
                </td>
                <td dir="ltr" className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                  {m.email}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <Badge tone={ROLE_TONE[m.role] ?? 'neutral'}>
                    {t(`roles.${m.role}`)}
                  </Badge>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge value={m.status} />
                </td>
                <td className="px-4 py-3 text-end text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatNumber(m._count.assignedLeads)}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                  {m.team?.name ?? '—'}
                </td>
                {canUpdate && (
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    <DeactivateBtn userId={m.id} status={m.status} />
                  </td>
                )}
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      )}

      {data && (
        <Pagination
          page={filter.page}
          pages={data.meta.pages}
          total={data.meta.total}
          onChange={(p) => setFilter((f) => ({ ...f, page: p }))}
        />
      )}
    </div>
  )
}
