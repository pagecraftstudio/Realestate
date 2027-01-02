'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import { OwnerRequests } from '@/components/modules/deals/owner-requests'
import { PageHeader } from '@/components/shared/page-header'
import { Alert } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { useFormatters } from '@/lib/hooks/use-formatters'

type Row = {
  id: string; dealId: string; endDate: string; endedAt: string | null; noticeBy: string; overdue: string
  tenant: { fullName: string; phone: string | null }
  deal: { unit: { unitNumber: string; project: { name: string } } }
}

export function LeasesClient() {
  const t = useTranslations('deals.leaseList')
  const { formatDate, formatNumber } = useFormatters()
  const list = useQuery({ queryKey: ['leases', 'running'], queryFn: async () => (await api.get<Row[]>('/api/v1/leases')).data })
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-4">
      <PageHeader title={t('title')} />
      <OwnerRequests />
      {list.isError && <Alert tone="destructive">{t('loadFailed')}</Alert>}
      {list.isLoading && <p role="status" className="text-sm text-muted-foreground">{t('loading')}</p>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      {list.data?.map((l) => (
        <div key={l.id} className="rounded-lg border border-border bg-card p-4 text-sm text-foreground">
          <Link href={`/deals/${l.dealId}`} className="font-semibold text-primary" dir="auto">{l.deal.unit.unitNumber} · {l.deal.unit.project.name}</Link>
          <p><bdi>{l.tenant.fullName}</bdi> {l.tenant.phone && <a href={`tel:${l.tenant.phone}`} dir="ltr" className="text-primary">{l.tenant.phone}</a>}</p>
          <p className="text-muted-foreground">{t('ends', { date: formatDate(l.endDate) })}</p>
          {!l.endedAt && l.noticeBy.slice(0, 10) <= today && <p className="text-warning">{t('noticeDue')}</p>}
          {Number(l.overdue) > 0 && <p className="text-destructive">{t('overdue')} <bdi>{formatNumber(Number(l.overdue), { maximumFractionDigits: 2 })}</bdi></p>}
        </div>
      ))}
    </div>
  )
}
