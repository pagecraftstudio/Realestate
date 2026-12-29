'use client'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Phone, ChevronRight } from 'lucide-react'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Customer } from '@/lib/types'

interface Props { customers: Customer[] }

export function CustomersTable({ customers }: Props) {
  const t = useTranslations('customers')
  const tCommon = useTranslations('common')
  const { formatRelative } = useFormatters()

  if (customers.length === 0) return null

  return (
    <div className="relative overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-4 py-3 text-start font-medium">{t('cols.name')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.contact')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.location')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.agent')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.since')}</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {customers.map((c) => (
            <tr key={c.id} className="hover:bg-muted/30 transition-colors">
              <td className="px-4 py-3">
                <div className="font-medium text-foreground">{c.fullName}</div>
                {c.nationality && <div className="text-xs text-muted-foreground">{c.nationality}</div>}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                <div className="flex flex-col gap-0.5">
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="flex items-center gap-1 hover:text-foreground">
                      <Phone className="h-3 w-3" />
                      <span dir="ltr">{c.phone}</span>
                    </a>
                  )}
                  {c.email && <span dir="ltr" className="text-xs">{c.email}</span>}
                </div>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {[c.city, c.country].filter(Boolean).join(', ') || '—'}
              </td>
              <td className="px-4 py-3">
                <AgentAvatar agent={c.assignedAgent} showName size="sm" />
              </td>
              <td className="px-4 py-3 text-muted-foreground text-xs">
                {formatRelative(c.createdAt)}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/customers/${c.id}`}
                  aria-label={tCommon('viewDetails')}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
