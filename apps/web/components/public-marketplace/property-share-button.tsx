'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Share2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PropertyShareButton() {
  const t = useTranslations('marketplace.actions')
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked in some embedded contexts
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleShare}>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
      ) : (
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{copied ? t('copied') : t('share')}</span>
    </Button>
  )
}
