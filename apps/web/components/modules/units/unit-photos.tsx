'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, X } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

const MAX = 20

/** Redraws the picture: small enough to upload, and without the location a phone stores inside it. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.85))
}

export function UnitPhotos({ unitId, urls, canEdit }: { unitId: string; urls: string[]; canEdit: boolean }) {
  const t = useTranslations('units.photos')
  const qc = useQueryClient()
  const [confirming, setConfirming] = useState('')
  const url = `/api/v1/units/${unitId}/photos`
  const onSettled = () => qc.invalidateQueries()

  const add = useMutation({
    mutationFn: async (files: File[]) => {
      // One at a time, so a failure keeps the ones already sent.
      for (const file of files) {
        const blob = await shrink(file).catch(() => { throw new Error('unreadable') })
        const body = new FormData()
        body.append('file', blob, 'photo.jpg')
        await api.post(url, body, { headers: { 'Content-Type': 'multipart/form-data' } })
      }
    },
    onSettled,
  })
  const remove = useMutation({ mutationFn: (photo: string) => api.delete(url, { params: { url: photo } }), onSettled })
  const problem = (add.error as Error | null)?.message === 'unreadable' ? t('unreadable') : add.isError || remove.isError ? t('failed') : ''

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">{t('title')}</h2>
        {canEdit && urls.length < MAX && (
          <Button type="button" variant="outline" size="sm" loading={add.isPending} onClick={(e) => (e.currentTarget.nextElementSibling as HTMLInputElement).click()}>
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {add.isPending ? t('adding') : t('add')}
          </Button>
        )}
        <input
          type="file" accept="image/*" multiple className="hidden" aria-label={t('add')}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, MAX - urls.length)
            e.target.value = ''
            if (files.length) add.mutate(files)
          }}
        />
      </div>
      {problem && <Alert tone="destructive">{problem}</Alert>}
      {urls.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {urls.map((photo, i) => (
            <li key={photo} className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
              <img src={photo} alt={t('alt', { number: i + 1 })} loading="lazy" className="h-full w-full object-cover" />
              {canEdit && (
                <button
                  type="button"
                  disabled={remove.isPending}
                  aria-label={t('remove', { number: i + 1 })}
                  // Second tap confirms: the file is deleted for good.
                  onClick={() => (confirming === photo ? (setConfirming(''), remove.mutate(photo)) : setConfirming(photo))}
                  onBlur={() => setConfirming('')}
                  className="absolute end-1 top-1 inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-black/65 px-2 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {confirming === photo ? t('confirm') : <X className="h-4 w-4" aria-hidden="true" />}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t('hint', { max: MAX })}</p>
    </section>
  )
}
