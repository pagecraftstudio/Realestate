import { AdminPreviewGate } from '@/components/modules/superadmin/admin-preview-gate'
import type { Metadata } from 'next'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SuperadminGuard } from '@/components/modules/superadmin/superadmin-guard'
import { AdminShell } from '@/components/modules/superadmin/admin-shell'

export const metadata: Metadata = {
  title: {
    default: 'MALAKY Studio Control Plane',
    template: '%s | MALAKY Studio',
  },
  robots: {
    index: false,
    follow: false,
  },
}

export default function SuperadminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SuperadminGuard>
      <TooltipProvider delayDuration={180}>
        <AdminShell>
          <AdminPreviewGate>{children}</AdminPreviewGate>
        </AdminShell>
      </TooltipProvider>
    </SuperadminGuard>
  )
}
