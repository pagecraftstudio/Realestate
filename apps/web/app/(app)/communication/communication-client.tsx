'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Send } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { CommsList } from '@/components/modules/communication/comms-list'
import { FollowUps } from '@/components/modules/communication/follow-ups'
import { WhatsAppDialog } from '@/components/modules/communication/whatsapp-dialog'
import { useCan } from '@/lib/hooks/use-can'

export function CommunicationClient() {
  const t = useTranslations('communication')
  const { can } = useCan()
  const canCreate = can('communications', 'create')
  const [waOpen, setWaOpen] = useState(false)
  const [replyPhone, setReplyPhone] = useState('')

  function openComposer(phone = '') {
    setReplyPhone(phone)
    setWaOpen(true)
  }

  return (
    <div>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canCreate ? (
            <Button onClick={() => openComposer()}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {t('sendWhatsapp')}
            </Button>
          ) : undefined
        }
      />

      <FollowUps />
      <CommsList onReply={canCreate ? (phone) => openComposer(phone) : undefined} />
      {canCreate && (
        <WhatsAppDialog
          open={waOpen}
          onOpenChange={setWaOpen}
          defaultPhone={replyPhone}
        />
      )}
    </div>
  )
}
