import { PreviewBanner } from '@/components/site/preview-banner'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { getGlobal } from '@/lib/content/get'
import { isSupabaseConfigured } from '@/lib/env'
import { isPreviewRequested } from '@/lib/preview'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const global = await getGlobal(await isPreviewRequested())
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-gold px-4 py-2 text-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <PreviewBanner draft={global.isDraft} sample={!isSupabaseConfigured} />
      <SiteHeader global={global} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter global={global} />
    </div>
  )
}
