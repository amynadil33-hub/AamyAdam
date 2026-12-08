import 'server-only'
import type { UploadedImage } from '@/components/admin/image-upload'
import { createClient } from '@/lib/supabase/server'

export async function mediaByIds(ids: (string | null | undefined)[]): Promise<Map<string, UploadedImage>> {
  const clean = [...new Set(ids.filter((v): v is string => Boolean(v)))]
  if (!clean.length) return new Map()
  const supabase = await createClient()
  const { data } = await supabase.from('media').select('id, url, alt').in('id', clean)
  return new Map((data ?? []).map((m) => [m.id as string, { url: m.url as string, alt: (m.alt as string) ?? '', media_id: m.id as string }]))
}

export const EMPTY_IMAGE: UploadedImage = { url: '', alt: '', media_id: null }
