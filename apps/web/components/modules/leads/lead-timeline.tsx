'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Phone, MessageCircle, Mail, FileText, UserCheck, Calendar, Plus } from 'lucide-react'
import { useLogActivity } from '@/lib/hooks/use-leads'
import { useFormatters } from '@/lib/hooks/use-formatters'
import type { LeadActivity } from '@/lib/types'

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  CALL_LOGGED:       <Phone className="h-3.5 w-3.5" />,
  WHATSAPP_SENT:     <MessageCircle className="h-3.5 w-3.5 text-success" />,
  EMAIL_SENT:        <Mail className="h-3.5 w-3.5" />,
  NOTE_ADDED:        <FileText className="h-3.5 w-3.5" />,
  ASSIGNED:          <UserCheck className="h-3.5 w-3.5" />,
  VIEWING_SCHEDULED: <Calendar className="h-3.5 w-3.5" />,
  STATUS_CHANGED:    <span className="text-xs">↔</span>,
  CREATED:           <Plus className="h-3.5 w-3.5" />,
}

const KNOWN_ACTIVITY_TYPES = new Set([
  'CALL_LOGGED',
  'WHATSAPP_SENT',
  'EMAIL_SENT',
  'NOTE_ADDED',
  'ASSIGNED',
  'VIEWING_SCHEDULED',
  'STATUS_CHANGED',
  'CREATED',
  'MEETING_LOGGED',
  'OFFER_CREATED',
  'ARCHIVED',
  'UNIT_SAVED',
  'CUSTOM',
])

const KNOWN_LEAD_STATUSES = new Set([
  'NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED', 'NEGOTIATION', 'RESERVED', 'WON', 'LOST',
])

const LOG_TYPES = [
  { value: 'CALL_LOGGED', labelKey: 'activities.logCall' },
  { value: 'WHATSAPP_SENT', labelKey: 'activities.logWhatsapp' },
  { value: 'EMAIL_SENT', labelKey: 'activities.logEmail' },
  { value: 'MEETING_LOGGED', labelKey: 'activities.logMeeting' },
  { value: 'NOTE_ADDED', labelKey: 'activities.addNote' },
]

interface Props {
  leadId: string
  activities: LeadActivity[]
}

export function LeadTimeline({ leadId, activities }: Props) {
  const t = useTranslations('leads')
  const tCommon = useTranslations('common')
  const tSettings = useTranslations('settings')
  const { formatRelative } = useFormatters()

  const [type, setType] = useState('NOTE_ADDED')
  const [note, setNote] = useState('')
  const log = useLogActivity(leadId)

  const submit = async () => {
    if (!note.trim()) return
    await log.mutateAsync({ type, payload: { note } })
    setNote('')
  }

  const formatStatus = (status?: string) => {
    if (!status) return '—'
    return KNOWN_LEAD_STATUSES.has(status) ? t(`statuses.${status}`) : status.replace(/_/g, ' ')
  }

  return (
    <div className="space-y-4">
      {/* Log activity */}
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-sm font-medium text-foreground mb-3">{t('logActivity')}</p>
        <div className="flex gap-2 mb-2 flex-wrap">
          {LOG_TYPES.map((lt) => (
            <button
              type="button"
              key={lt.value}
              onClick={() => setType(lt.value)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                type === lt.value
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background text-foreground hover:bg-muted'
              }`}
            >
              {t(lt.labelKey)}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('activities.notePlaceholder')}
          rows={2}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={submit}
            disabled={log.isPending || !note.trim()}
            className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {log.isPending ? tSettings('saving') : tCommon('save')}
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-1">
        {activities.map((activity, i) => {
          const agentName = activity.actor?.profile
            ? `${activity.actor.profile.firstName ?? ''} ${activity.actor.profile.lastName ?? ''}`.trim()
            : t('activities.system')
          const payload = activity.payload as Record<string, string>
          const activityLabel = KNOWN_ACTIVITY_TYPES.has(activity.type)
            ? t(`activities.${activity.type}`)
            : activity.type.replace(/_/g, ' ')

          return (
            <div key={activity.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  {ACTIVITY_ICONS[activity.type] ?? <span className="text-xs">•</span>}
                </div>
                {i < activities.length - 1 && (
                  <div className="flex-1 w-px bg-border mt-1" />
                )}
              </div>
              <div className="pb-4 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {activityLabel}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {formatRelative(activity.createdAt)}
                  </span>
                </div>
                {payload?.note && (
                  <p className="mt-1 text-sm text-muted-foreground">{payload.note}</p>
                )}
                {activity.type === 'STATUS_CHANGED' && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatStatus(payload?.from)}{' '}
                    <span className="inline-block rtl:rotate-180">→</span>{' '}
                    {formatStatus(payload?.to)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-0.5">{agentName}</p>
              </div>
            </div>
          )
        })}
        {activities.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">{t('activities.noActivities')}</p>
        )}
      </div>
    </div>
  )
}
