import 'server-only'
import { cache } from 'react'
import { getAdmin } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/env'
import { createClient, createPublicClient } from '@/lib/supabase/server'
import { getPageDef, type ImageValue, type LinkValue, type ListItem } from './schema'

export type SectionRow = {
  section_key: string
  position: number
  visible: boolean
  content: Record<string, unknown>
}

export type ResolvedSection = {
  key: string
  position: number
  visible: boolean
  content: Record<string, unknown>
}

/** Merge stored rows over the schema defaults so every field always has a value. */
export function resolveSections(page: string, rows: SectionRow[]): ResolvedSection[] {
  const def = getPageDef(page)
  if (!def) return []
  const byKey = new Map(rows.map((r) => [r.section_key, r]))
  return def.sections
    .map((section, index) => {
      const row = byKey.get(section.key)
      return {
        key: section.key,
        position: row?.position ?? index,
        visible: row?.visible ?? true,
        content: { ...section.defaults, ...(row?.content ?? {}) },
      }
    })
    .sort((a, b) => a.position - b.position)
}

async function loadRows(page: string, draft: boolean): Promise<SectionRow[]> {
  if (!isSupabaseConfigured) return []
  try {
    if (draft) {
      const supabase = await createClient()
      const { data } = await supabase
        .from('page_section_drafts')
        .select('section_key, position, visible, content')
        .eq('page', page)
      if (data && data.length > 0) return data as SectionRow[]
    }
    const supabase = createPublicClient()
    const { data, error } = await supabase
      .from('page_sections')
      .select('section_key, position, visible, content')
      .eq('page', page)
    if (error) {
      console.error('[content] published read failed', error.message)
      return []
    }
    return (data ?? []) as SectionRow[]
  } catch (err) {
    console.error('[content] load failed', err)
    return []
  }
}

/** Draft preview is honoured only for signed-in admins. */
export const getPage = cache(async (page: string, preview = false) => {
  const draft = preview ? Boolean(await getAdmin()) : false
  const sections = resolveSections(page, await loadRows(page, draft))
  return new PageContent(sections, draft)
})

export class PageContent {
  constructor(
    readonly sections: ResolvedSection[],
    readonly isDraft: boolean,
  ) {}

  /** Content of a visible section, or null when it is hidden. */
  section(key: string): Section | null {
    const s = this.sections.find((x) => x.key === key)
    return s && s.visible ? new Section(s.content) : null
  }

  order(): string[] {
    return this.sections.filter((s) => s.visible).map((s) => s.key)
  }
}

export class Section {
  constructor(readonly content: Record<string, unknown>) {}

  text(key: string): string {
    const v = this.content[key]
    return typeof v === 'string' ? v : ''
  }

  paragraphs(key: string): string[] {
    return this.text(key)
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
  }

  image(key: string): ImageValue | null {
    const v = this.content[key] as ImageValue | undefined
    return v && typeof v === 'object' && typeof v.url === 'string' && v.url ? v : null
  }

  link(key: string): LinkValue | null {
    const v = this.content[key] as LinkValue | undefined
    return v && typeof v === 'object' && v.label && v.href ? v : null
  }

  list(key: string): ListItem[] {
    const v = this.content[key]
    return Array.isArray(v) ? (v as ListItem[]) : []
  }

  toggle(key: string): boolean {
    const v = this.content[key]
    return v === true || v === 'true'
  }
}

export const getGlobal = cache(async (preview = false) => getPage('global', preview))
