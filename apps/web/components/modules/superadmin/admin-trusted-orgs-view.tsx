'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ShieldCheck, ShieldOff } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import {
  DataTableCard,
  DataTableHead,
  DataTableHeaderCell,
  DataTableBody,
} from '@/components/shared/data-table'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { AdminTrustBadge } from '@/components/modules/superadmin/admin-status-badges'
import { ReasonConfirmDialog } from '@/components/modules/superadmin/reason-confirm-dialog'
import { useSuperadminState } from '@/lib/hooks/use-superadmin'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { AdminOrganization } from '@/lib/types-superadmin'

export function AdminTrustedOrgsView() {
  const t = useTranslations('superadmin')
  const { formatDate, formatNumber } = useFormatters()
  const { organizations, updateOrgTrust, isMutating } = useSuperadminState()

  const [target, setTarget] = useState<{ org: AdminOrganization; action: 'grant' | 'revoke' } | null>(null)

  const trusted = organizations.filter((o) => o.isTrusted)
  const standard = organizations.filter((o) => !o.isTrusted)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('trusted.title')}
        description={t('trusted.subtitle')}
      />

      <Alert tone="info">{t('common.decoupledNotice')}</Alert>

      {/* Trusted Table */}
      <section className="space-y-3">
        <h2 className="typo-section-title">{t('trusted.trustedSection')}</h2>
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('organizations.cols.organization')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('organizations.trustCard.grantedBy')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('organizations.trustCard.grantedAt')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('organizations.trustCard.lastReason')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {trusted.map((org) => (
              <tr key={org.id} className="text-[13px] hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/admin/organizations/${org.id}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {org.name}
                  </Link>
                  <div className="mt-1"><AdminTrustBadge isTrusted /></div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-foreground">
                  {org.trustedGrantedBy ?? '—'}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                  {org.trustedGrantedAt ? formatDate(org.trustedGrantedAt) : '—'}
                </td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-sm">
                  {org.trustedReason ?? '—'}
                </td>
                <td className="px-4 py-2.5 text-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setTarget({ org, action: 'revoke' })}
                  >
                    <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('organizations.trustCard.revokeButton')}
                  </Button>
                </td>
              </tr>
            ))}
            {trusted.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted-foreground">
                  {t('trusted.emptyTrusted')}
                </td>
              </tr>
            )}
          </DataTableBody>
        </DataTableCard>
      </section>

      {/* Eligible Standard Organizations */}
      <section className="space-y-3">
        <h2 className="typo-section-title">{t('trusted.eligibleSection')}</h2>
        <DataTableCard>
          <DataTableHead>
            <tr>
              <DataTableHeaderCell>{t('organizations.cols.organization')}</DataTableHeaderCell>
              <DataTableHeaderCell>{t('organizations.cols.plan')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('moderation.totalApproved')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('moderation.activeStrikes')}</DataTableHeaderCell>
              <DataTableHeaderCell align="end">{t('common.actions')}</DataTableHeaderCell>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {standard.map((org) => (
              <tr key={org.id} className="text-[13px] hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/admin/organizations/${org.id}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {org.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{org.operatingCities.join(' · ')}</div>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground">
                  {t(`plans.${org.plan}`)}
                </td>
                <td className="px-4 py-2.5 text-end text-xs font-semibold tabular-nums text-success">
                  {formatNumber(org.approvedCount)}
                </td>
                <td className="px-4 py-2.5 text-end text-xs font-semibold tabular-nums text-foreground">
                  {formatNumber(org.policyStrikes)}
                </td>
                <td className="px-4 py-2.5 text-end">
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setTarget({ org, action: 'grant' })}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('organizations.trustCard.grantButton')}
                  </Button>
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTableCard>
      </section>

      {target && (
        <ReasonConfirmDialog
          open={!!target}
          onOpenChange={(o) => !o && setTarget(null)}
          title={
            target.action === 'grant'
              ? t('organizations.trustCard.grantConfirmTitle', { name: target.org.name })
              : t('organizations.trustCard.revokeConfirmTitle', { name: target.org.name })
          }
          description={
            target.action === 'grant'
              ? t('organizations.trustCard.grantConfirmDesc')
              : t('organizations.trustCard.revokeConfirmDesc')
          }
          confirmLabel={
            target.action === 'grant'
              ? t('organizations.trustCard.grantButton')
              : t('organizations.trustCard.revokeButton')
          }
          destructive={target.action === 'revoke'}
          loading={isMutating}
          onConfirm={(reason) =>
            updateOrgTrust({
              orgId: target.org.id,
              isTrusted: target.action === 'grant',
              reason,
            })
          }
        />
      )}
    </div>
  )
}
