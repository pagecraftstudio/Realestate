'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useCan } from '@/lib/hooks/use-can'
import { useFormatters } from '@/lib/hooks/use-formatters'

export function PortalLinkCard({ customerId }: { customerId: string }) {
  const t = useTranslations('customerPortal.staff')
  const { formatDate } = useFormatters()
  const { can } = useCan()
  const qc = useQueryClient()
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const key = ['portal-link', customerId]
  const url = `/api/v1/portal/links/${customerId}`
  const status = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<{ expiresAt: string | null }>(`/api/v1/portal/links/${customerId}`)).data,
    enabled: can('customers', 'update') && can('deals', 'read'),
    retry: false,
  })
  const create = useMutation({
    mutationFn: async () => (await api.post<{ token: string }>(url, {})).data,
    onSuccess: ({ token }) => { setLink(`${window.location.origin}/portal#${token}`); setCopied(false); qc.invalidateQueries({ queryKey: key }) },
  })
  const revoke = useMutation({
    mutationFn: () => api.delete(url),
    onSuccess: () => { setLink(''); qc.invalidateQueries({ queryKey: key }) },
  })

  // Agents get "not found" for colleagues' clients, so the card stays away.
  if (!status.data) return null
  const error = (create.error as { response?: { data?: { error?: string } } } | null)?.response?.data?.error

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{t('title')}</h3>
      <p className="text-xs text-muted-foreground">{t('hint')}</p>
      {create.isError && <Alert tone="destructive">{error?.includes('national ID') ? t('needId') : error ?? t('failed')}</Alert>}
      {revoke.isError && <Alert tone="destructive">{t('failed')}</Alert>}
      <p className="text-sm text-foreground">{status.data.expiresAt ? t('active', { date: formatDate(status.data.expiresAt) }) : t('inactive')}</p>
      {link && (
        <div className="space-y-2">
          <input readOnly dir="ltr" value={link} onFocus={(e) => e.target.select()} aria-label={t('title')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground" />
          <div className="flex flex-wrap gap-4 text-sm font-medium text-primary">
            <button type="button" className="min-h-8 underline-offset-4 hover:underline" onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? t('copied') : t('copy')}</button>
            <a className="inline-flex min-h-8 items-center underline-offset-4 hover:underline" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(link)}`}>{t('whatsapp')}</a>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" loading={create.isPending} onClick={() => create.mutate()}>{status.data.expiresAt ? t('replace') : t('create')}</Button>
        {status.data.expiresAt && <Button type="button" size="sm" variant="outline" loading={revoke.isPending} onClick={() => revoke.mutate()}>{t('revoke')}</Button>}
      </div>
    </section>
  )
}
