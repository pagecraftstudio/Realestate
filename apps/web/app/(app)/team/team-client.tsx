'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { TeamMembersTable } from '@/components/modules/team/team-members-table'
import { InviteMemberDialog } from '@/components/modules/team/invite-member-dialog'
import { useCan } from '@/lib/hooks/use-can'

export function TeamClient() {
  const t = useTranslations('team')
  const { can } = useCan()
  const canCreate = can('users', 'create')
  const [inviteOpen, setInviteOpen] = useState(false)

  return (
    <div>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canCreate ? (
            <Button onClick={() => setInviteOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('invite')}
            </Button>
          ) : undefined
        }
      />

      <TeamMembersTable />
      {canCreate && <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} />}
    </div>
  )
}
