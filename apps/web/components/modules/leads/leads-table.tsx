'use client'
import { waLink } from '@/lib/whatsapp'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Phone, MessageCircle, ChevronRight } from 'lucide-react'
import { StatusBadge } from '@/components/shared/status-badge'
import { AgentAvatar } from '@/components/shared/agent-avatar'
import { ScoreBadge } from '@/components/shared/score-badge'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { Lead } from '@/lib/types'

const KNOWN_SOURCES = new Set([
  'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'WHATSAPP', 'GOOGLE_ADS',
  'PROPERTY_PORTAL', 'REFERRAL', 'PHONE', 'WALK_IN', 'MANUAL', 'IMPORT', 'OTHER',
])

interface Props {
  leads: Lead[]
  loading?: boolean
}

export function LeadsTable({ leads, loading }: Props) {
  const t = useTranslations('leads')
  const tCommon = useTranslations('common')
  const { formatRelative } = useFormatters()

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-14 rounded-md bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  if (leads.length === 0) return null

  return (
    <div className="relative overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-4 py-3 text-start font-medium">{t('cols.name')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.status')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.temp')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.score')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.source')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.agent')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.followup')}</th>
            <th className="px-4 py-3 text-start font-medium">{t('cols.created')}</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {leads.map((lead) => {
            const overdue =
              lead.nextFollowupAt && new Date(lead.nextFollowupAt) < new Date()
            const sourceLabel = KNOWN_SOURCES.has(lead.source)
              ? t(`sources.${lead.source}`)
              : lead.source.replace(/_/g, ' ')

            return (
              <tr key={lead.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{lead.fullName}</div>
                  <div className="flex items-center gap-2 mt-0.5 text-muted-foreground">
                    {lead.phone && (
                      <a
                        href={`tel:${lead.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-0.5 hover:text-foreground"
                      >
                        <Phone className="h-3 w-3" />
                        <span dir="ltr" className="text-xs">{lead.phone}</span>
                      </a>
                    )}
                    {lead.whatsapp && (
                      <a
                        href={waLink(lead.whatsapp)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-0.5 text-success hover:underline"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span className="text-xs">{t('whatsappShort')}</span>
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={lead.status} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={lead.temperature} variant="temperature" />
                </td>
                <td className="px-4 py-3">
                  <ScoreBadge score={lead.leadScore} />
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {sourceLabel}
                </td>
                <td className="px-4 py-3">
                  <AgentAvatar agent={lead.assignedAgent} showName size="sm" />
                </td>
                <td className="px-4 py-3">
                  {lead.nextFollowupAt ? (
                    <span className={overdue ? 'text-destructive font-medium tabular-nums' : 'text-muted-foreground tabular-nums'}>
                      {formatRelative(lead.nextFollowupAt)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground text-xs">
                  {formatRelative(lead.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/leads/${lead.id}`}
                    aria-label={tCommon('viewDetails')}
                    className="flex items-center text-muted-foreground hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
