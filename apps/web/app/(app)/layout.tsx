import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Sidebar } from '@/components/shared/sidebar'
import { Topbar } from '@/components/shared/topbar'
import { AuthGuard } from '@/components/shared/auth-guard'
import { ShellProvider } from '@/components/shared/shell-provider'
import { PageContainer } from '@/components/shared/page-header'

export const metadata: Metadata = {
  robots: {
    index:  false,
    follow: false,
  },
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('shell')

  return (
    <AuthGuard>
      <TooltipProvider delayDuration={180}>
        <ShellProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {t('skipToContent')}
          </a>

          <div className="flex h-screen overflow-hidden bg-background">
            <Sidebar />

            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <Topbar />
              <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
                <PageContainer className="animate-fade-in">
                  {children}
                </PageContainer>
              </main>
            </div>
          </div>
        </ShellProvider>
      </TooltipProvider>
    </AuthGuard>
  )
}
