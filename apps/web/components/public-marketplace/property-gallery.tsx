'use client'

import { useState, useCallback, useEffect } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PropertyGalleryProps {
  images: string[]
  title: string
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const count = images.length
  const current = images[activeIndex] ?? images[0]

  const prev = useCallback(() => {
    setActiveIndex((idx) => (idx - 1 + count) % count)
  }, [count])

  const next = useCallback(() => {
    setActiveIndex((idx) => (idx + 1) % count)
  }, [count])

  useEffect(() => {
    if (!lightboxOpen || count < 2) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxOpen, count, next, prev])

  if (count === 0) {
    return (
      <div className="flex aspect-[16/9] w-full items-center justify-center rounded-xl border border-border bg-muted text-sm text-muted-foreground">
        {title}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Main Hero Frame */}
      <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-muted">
        <img
          src={current}
          alt={`${title} (${activeIndex + 1}/${count})`}
          className="h-full w-full object-cover transition-transform duration-500"
        />

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Expand gallery"
          className="absolute end-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 bg-brand-indigo/75 text-brand-ivory backdrop-blur-sm transition hover:bg-brand-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Expand className="h-4 w-4" aria-hidden="true" />
        </button>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous image"
              className="absolute start-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-brand-indigo/70 text-brand-ivory backdrop-blur-sm transition hover:bg-brand-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next image"
              className="absolute end-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-brand-indigo/70 text-brand-ivory backdrop-blur-sm transition hover:bg-brand-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 end-3 rounded-md bg-brand-indigo/75 px-2.5 py-1 text-xs font-medium text-brand-ivory tabular-nums backdrop-blur-sm">
              {activeIndex + 1} / {count}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {count > 1 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {images.map((src, idx) => (
            <button
              key={src + idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              className={cn(
                'relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                idx === activeIndex ? 'border-primary' : 'border-transparent opacity-75 hover:opacity-100',
              )}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Accessible Lightbox */}
      <RadixDialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm" />
          <RadixDialog.Content
            aria-describedby={undefined}
            className="fixed inset-4 z-50 flex flex-col items-center justify-center focus:outline-none"
          >
            <RadixDialog.Title className="sr-only">{title}</RadixDialog.Title>
            <RadixDialog.Close asChild>
              <button
                type="button"
                aria-label="Close gallery"
                className="fixed end-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </RadixDialog.Close>

            <img
              src={current}
              alt={`${title} (${activeIndex + 1}/${count})`}
              className="max-h-[82vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            />

            {count > 1 && (
              <div className="mt-4 flex items-center gap-4 text-sm text-white tabular-nums">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                >
                  <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                </button>
                <span>
                  {activeIndex + 1} / {count}
                </span>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                >
                  <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            )}
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    </div>
  )
}
