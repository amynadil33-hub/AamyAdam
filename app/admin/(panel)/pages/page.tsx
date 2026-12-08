import { requireAdmin } from "@/lib/auth"
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { AdminHeader } from '@/components/admin/controls'
import { PAGES } from '@/lib/content/schema'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Pages' }

export default async function PagesIndex() {
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: drafts }, { data: log }] = await Promise.all([
    supabase.from('page_section_drafts').select('page, updated_at'),
    supabase.from('page_publish_log').select('page, published_at').order('published_at', { ascending: false }).limit(200),
  ])

  const lastEdit = new Map<string, string>()
  for (const d of drafts ?? []) if (!lastEdit.has(d.page) || d.updated_at > lastEdit.get(d.page)!) lastEdit.set(d.page, d.updated_at)
  const lastPublish = new Map<string, string>()
  for (const l of log ?? []) if (!lastPublish.has(l.page)) lastPublish.set(l.page, l.published_at)

  return (
    <>
      <AdminHeader title="Pages" description="Change words, photos and buttons on any page. Save drafts as you go, preview, then publish when you are happy." />
      <ul className="grid gap-3 md:grid-cols-2">
        {PAGES.map((p) => {
          const edited = lastEdit.get(p.key)
          const published = lastPublish.get(p.key)
          const unpublished = edited && (!published || edited > published)
          return (
            <li key={p.key}>
              <Link href={`/admin/pages/${p.key}`} className="flex items-center justify-between gap-4 rounded-2xl bg-card p-5 ring-1 ring-border transition-colors hover:bg-muted">
                <div className="flex flex-col gap-1">
                  <span className="font-serif text-2xl text-primary">{p.label}</span>
                  <span className="text-sm text-muted-foreground">
                    {p.sections.length} sections · {published ? `Published ${formatDate(published, true)}` : 'Using starter content'}
                  </span>
                  {unpublished ? <span className="text-sm font-semibold text-primary">Unpublished changes</span> : null}
                </div>
                <ChevronRight className="size-5 text-primary" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
