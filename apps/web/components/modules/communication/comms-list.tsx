'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  AlertCircle,
  MessageCircle,
  Phone,
  Mail,
  FileText,
  UserCheck,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react'
import { useCommunications, type CommChannel } from '@/lib/hooks/use-comms'
import { useFormatters } from '@/lib/hooks/use-formatters'
import { EmptyState } from '@/components/shared/empty-state'
import { Pagination } from '@/components/shared/pagination'
import { cn } from '@/lib/utils'

const CHANNEL_ICON: Record<string, React.ReactNode> = {
  WHATSAPP:  <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />,
  EMAIL:     <Mail className="h-3.5 w-3.5 text-blue-500" />,
  CALL:      <Phone className="h-3.5 w-3.5 text-violet-500" />,
  PHONE:     <Phone className="h-3.5 w-3.5 text-violet-500" />,
  IN_PERSON: <UserCheck className="h-3.5 w-3.5 text-indigo-500" />,
  SMS:       <MessageCircle className="h-3.5 w-3.5 text-zinc-400" />,
  NOTE:      <FileText className="h-3.5 w-3.5 text-amber-500" />,
  OTHER:     <FileText className="h-3.5 w-3.5 text-zinc-400" />,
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

export function CommsList() {
  const t = useTranslations('communication')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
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
          className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm"
          value={filter.channel}
          onChange={(e) => setFilter((f) => ({ ...f, channel: e.target.value, page: 1 }))}
        >
          <option value="">{t('allChannels')}</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>{t(`channels.${c}`)}</option>
          ))}
        </select>
      </div>

      {isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {tErrors('loadFailed')}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-destructive/30 px-3 py-1 text-xs font-medium hover:bg-destructive/10 transition-colors"
          >
            {tCommon('retry')}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="h-48 flex items-center justify-center text-zinc-400 text-sm">{tCommon('loading')}</div>
      ) : !isError && !data?.data.length ? (
        <EmptyState icon={<MessageCircle className="h-8 w-8" />} title={t('empty')} description={t('emptyDesc')} />
      ) : (
        <div className="space-y-2">
          {(data?.data ?? []).map((comm) => {
            const channelKey = String(comm.channel)
            const directionKey = String(comm.direction)
            const channelLabel = KNOWN_CHANNELS.has(channelKey)
              ? t(`channels.${channelKey}`)
              : channelKey.replace(/_/g, ' ')
            const directionLabel = KNOWN_DIRECTIONS.has(directionKey)
              ? t(`directions.${directionKey}`)
              : directionKey

            return (
              <div key={comm.id} className="flex gap-3 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-card p-4">
                {/* Channel icon */}
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                  {CHANNEL_ICON[channelKey] ?? <MessageCircle className="h-3.5 w-3.5 text-zinc-400" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{channelLabel}</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 text-[10px] font-medium rounded-full px-1.5 py-0.5',
                        comm.direction === 'OUTBOUND'
                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                          : 'bg-zinc-100 text-zinc-500',
                      )}
                    >
                      {comm.direction === 'OUTBOUND'
                        ? <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" />
                        : <ArrowDownLeft className="h-3 w-3 rtl:-scale-x-100" />}
                      {directionLabel}
                    </span>
                    {(comm.lead || comm.customer) && (
                      <span className="text-xs text-zinc-500">
                        <span className="inline-block rtl:rotate-180">→</span>{' '}
                        {comm.lead?.fullName ?? comm.customer?.fullName}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-foreground line-clamp-2">{comm.content}</p>
                  <p className="mt-1 text-[10px] text-zinc-400 tabular-nums">{formatDateTime(comm.sentAt)}</p>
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
