'use client'

import { usePathname } from 'next/navigation'
import { PreviewOnly } from '@/components/shared/preview-only'

/** Screens connected to the API. The rest stay disabled in production. */
const LIVE = ['/admin/moderation', '/admin/trusted-organizations']

export function AdminPreviewGate({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return LIVE.includes(path) ? <>{children}</> : <PreviewOnly>{children}</PreviewOnly>
}
