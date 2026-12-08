import { requireAdmin } from "@/lib/auth"
import { notFound } from 'next/navigation'
import { PageEditor } from '@/components/admin/page-editor'
import { resolveSections, type SectionRow } from '@/lib/content/get'
import { getPageDef } from '@/lib/content/schema'
import { createClient } from '@/lib/supabase/server'

export default async function EditPage({ params }: { params: Promise<{ page: string }> }) {
  await requireAdmin()
  const { page } = await params
  const def = getPageDef(page)
  if (!def) notFound()

  const supabase = await createClient()
  const { data: drafts } = await supabase.from('page_section_drafts').select('section_key, position, visible, content').eq('page', def.key)
  let rows = (drafts ?? []) as SectionRow[]
  if (rows.length < def.sections.length) {
    const { data: published } = await supabase.from('page_sections').select('section_key, position, visible, content').eq('page', def.key)
    const have = new Set(rows.map((r) => r.section_key))
    rows = [...rows, ...((published ?? []) as SectionRow[]).filter((r) => !have.has(r.section_key))]
  }

  return <PageEditor pageKey={def.key} label={def.label} path={def.path} initial={resolveSections(def.key, rows)} />
}

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params
  return { title: `Edit ${getPageDef(page)?.label ?? 'page'}` }
}
