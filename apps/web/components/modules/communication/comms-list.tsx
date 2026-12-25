'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  MessageCircle,
  Phone,
  Mail,
  FileText,
  UserCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Reply,
} from 'lucide-react'
import { useCommunications, type CommChannel } from '@/lib/hooks/use-comms'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { DataTableSkeleton, LoadErrorBanner } from '@/components/shared/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const CHANNEL_ICON: Record<string, React.ReactNode> = {
  WHATSAPP:  <MessageCircle className="h-3.5 w-3.5 text-success" aria-hidden="true" />,
  EMAIL:     <Mail className="h-3.5 w-3.5 text-info" aria-hidden="true" />,
  CALL:      <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />,
  PHONE:     <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />,
  IN_PERSON: <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />,
  SMS:       <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
  NOTE:      <FileText className="h-3.5 w-3.5 text-warning" aria-hidden="true" />,
  OTHER:     <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
}

const KNOWN_CHANNELS = new Set([
  'WHATSAPP',
  'EMAIL',
  'CALL',
  'PHONE',
  'IN_PERSON',
  'SMS',
  'NOTE',
  'OTHER',
])

const KNOWN_DIRECTIONS = new Set(['INBOUND', 'OUTBOUND'])

const CHANNELS: CommChannel[] = ['WHATSAPP', 'EMAIL', 'CALL', 'SMS', 'NOTE']

export function CommsList({ onReply }: { onReply?: (phone: string) => void }) {
  const t = useTranslations('communication')
  const { formatDateTime } = useFormatters()

  const [filter, setFilter] = useState({ page: 1, limit: 25, channel: '' as string })
  const { data, isLoading, isError, refetch } = useCommunications({
    page:    filter.page,
    limit:   filter.limit,
    channel: filter.channel || undefined,
  } as Parameters<typeof useCommunications>[0])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t('allChannels')}
          className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={filter.channel}
          onChange={(e) => setFilter((f) => ({ ...f, channel: e.target.value, page: 1 }))}
        >
          <option value="">{t('allChannels')}</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>{t(`channels.${c}`)}</option>
          ))}
        </select>
      </div>

      {isError && <LoadErrorBanner onRetry={() => void refetch()} />}

      {isLoading ? (
        <DataTableSkeleton rows={5} />
      ) : !isError && !data?.data.length ? (
        <EmptyState
          icon={<MessageCircle className="h-8 w-8" aria-hidden="true" />}
          title={t('empty')}
          description={t('emptyDesc')}
        />
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {(data?.data ?? []).map((comm) => {
            const channelKey = String(comm.channel)
            const directionKey = String(comm.direction)
            const channelLabel = KNOWN_CHANNELS.has(channelKey)
              ? t(`channels.${channelKey}`)
              : channelKey.replace(/_/g, ' ')
            const directionLabel = KNOWN_DIRECTIONS.has(directionKey)
              ? t(`directions.${directionKey}`)
              : directionKey
            const recipientName = comm.lead?.fullName ?? comm.customer?.fullName

            return (
              <div
                key={comm.id}
                className="flex items-start gap-3 p-4 transition-colors hover:bg-muted/30"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
                  {CHANNEL_ICON[channelKey] ?? (
                    <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">{channelLabel}</span>
                      <Badge tone={comm.direction === 'OUTBOUND' ? 'info' : 'neutral'}>
                        {comm.direction === 'OUTBOUND' ? (
                          <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeft className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                        )}
                        {directionLabel}
                      </Badge>
                      {recipientName && (
                        <span className="text-xs text-muted-foreground">
                          <span className="inline-block rtl:rotate-180" aria-hidden="true">→</span>{' '}
                          <span className="font-medium text-foreground">{recipientName}</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatDateTime(comm.sentAt)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">{comm.content}</p>

                  {onReply && channelKey === 'WHATSAPP' && (
                    <div className="mt-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onReply('')}
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                      >
                        <Reply className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                        {t('sendWhatsapp')}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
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
