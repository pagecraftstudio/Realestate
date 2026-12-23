'use client'

import { useTranslations } from 'next-intl'
import { cn, initials as getInitials } from '@/lib/utils'
import type { AgentRef } from '@/lib/types'

interface Props {
  agent:     AgentRef | null | undefined
  size?:     'sm' | 'md'
  showName?: boolean
  className?: string
}

export function AgentAvatar({ agent, size = 'sm', showName = false, className }: Props) {
  const tCommon = useTranslations('common')
  const fullName = agent?.profile
    ? `${agent.profile.firstName ?? ''} ${agent.profile.lastName ?? ''}`.trim()
    : ''
  const displayName = fullName || tCommon('unassigned')

  const initials = agent?.profile
    ? getInitials(agent.profile.firstName, agent.profile.lastName)
    : ''

  const sz = size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm'

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      {agent?.profile?.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={agent.profile.avatarUrl}
          alt={displayName}
          className={cn('rounded-full object-cover', sz)}
        />
      ) : (
        <span
          aria-hidden={showName ? 'true' : undefined}
          aria-label={showName ? undefined : displayName}
          className={cn(
            'flex items-center justify-center rounded-full bg-accent/15 font-semibold text-foreground',
            sz,
          )}
        >
          {initials && initials !== '?' ? initials : '—'}
        </span>
      )}
      {showName && (
        <span className="text-sm text-foreground">{displayName}</span>
      )}
    </span>
  )
}
