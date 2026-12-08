import type { Metadata } from 'next'
import { AdminNav } from '@/components/admin/admin-nav'
import { requireAdmin } from '@/lib/auth'

export const metadata: Metadata = {
  title: { default: 'Studio', template: '%s · Aamyadam studio' },
  robots: { index: false, follow: false },
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <AdminNav email={admin.email} />
      <main className="flex-1 px-4 py-8 md:px-8 lg:py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">{children}</div>
      </main>
    </div>
  )
}
