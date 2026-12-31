import type { Metadata } from 'next'
import { PortalClient } from '@/components/modules/portal/portal-client'

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function PortalPage() {
  return <PortalClient />
}
