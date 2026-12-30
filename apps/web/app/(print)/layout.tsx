import type { Metadata } from 'next'
import { AuthGuard } from '@/components/shared/auth-guard'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>
}
