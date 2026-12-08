'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getAdmin } from '@/lib/auth'
import { getPageDef, getSectionDef, type FieldDef } from '@/lib/content/schema'
import { supabaseUrl } from '@/lib/env'
import { parseYouTubeId, slugify } from '@/lib/format'
import { PREVIEW_COOKIE } from '@/lib/preview'
import { createClient } from '@/lib/supabase/server'

export type AdminResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })
const UUID = z.string().uuid()

async function guard() {
  const admin = await getAdmin()
  if (!admin) return null
  return { admin, supabase: await createClient() }
}

function refreshSite() {
  revalidatePath('/', 'layout')
}

function dbError(error: { message: string; code?: string } | null, fallback = 'Something went wrong. Please try again.') {
  if (!error) return null
  if (error.code === '23505') return 'That web address (slug) is already in use. Choose another.'
  if (error.code === '42501') return 'You do not have permission to do that.'
  console.error('[admin] database error', error.code, error.message)
  return fallback
}

/* ------------------------------------------------------------------ auth */

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  ;(await cookies()).delete(PREVIEW_COOKIE)
  redirect('/admin/login')
}

export async function setPreview(on: boolean, returnTo?: string) {
  if (!(await getAdmin())) redirect('/admin/login')
  const jar = await cookies()
  if (on) jar.set(PREVIEW_COOKIE, '1', { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 60 * 60 * 4 })
  else jar.delete(PREVIEW_COOKIE)
  const target = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/'
  redirect(target)
}

/* --------------------------------------------------------------- content */

const MAX_TEXT = 6000
const str = (v: unknown, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : '')

function cleanHref(v: unknown) {
  const href = str(v, 500).trim()
  if (!href) return ''
  if (href.startsWith('/') && !href.startsWith('//')) return href
  if (/^(https:|mailto:|tel:)/i.test(href)) return href
  if (/^#[\w-]*$/.test(href)) return href
  return ''
}

function cleanImageUrl(v: unknown) {
  const url = str(v, 1000).trim()
  if (!url) return ''
  if (url.startsWith('/images/')) return url
  if (supabaseUrl && url.startsWith(`${supabaseUrl}/storage/v1/object/public/media/`)) return url
  return ''
}

/** Only fields declared in the schema are stored, each coerced to its declared shape. */
function sanitiseContent(fields: FieldDef[], input: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const f of fields) {
    const v = input[f.key]
    switch (f.type) {
      case 'text':
        out[f.key] = str(v, 400)
        break
      case 'textarea':
        out[f.key] = str(v)
        break
      case 'toggle':
        out[f.key] = v === true
        break
      case 'link': {
        const o = (v ?? {}) as Record<string, unknown>
        out[f.key] = { label: str(o.label, 80), href: cleanHref(o.href) }
        break
      }
      case 'image': {
        const o = (v ?? {}) as Record<string, unknown>
        const mediaId = UUID.safeParse(o.media_id)
        out[f.key] = { url: cleanImageUrl(o.url), alt: str(o.alt, 300), media_id: mediaId.success ? mediaId.data : null }
        break
      }
      case 'list': {
        const items = Array.isArray(v) ? v.slice(0, 30) : []
        out[f.key] = items.map((item) => {
          const row: Record<string, string> = {}
          for (const sub of f.itemFields ?? []) row[sub.key] = str((item as Record<string, unknown>)?.[sub.key], sub.type === 'textarea' ? 2000 : 300)
          return row
        })
        break
      }
    }
  }
  return out
}

type Ctx = NonNullable<Awaited<ReturnType<typeof guard>>>

/** Copy published content (or schema defaults) into drafts for any section that has no draft yet. */
async function ensureDrafts(ctx: Ctx, page: NonNullable<ReturnType<typeof getPageDef>>) {
  const { data: drafts } = await ctx.supabase.from('page_section_drafts').select('section_key').eq('page', page.key)
  const have = new Set((drafts ?? []).map((d) => d.section_key as string))
  const missingDefs = page.sections.filter((s) => !have.has(s.key))
  if (!missingDefs.length) return null
  const { data: published } = await ctx.supabase.from('page_sections').select('section_key, position, visible, content').eq('page', page.key)
  const pub = new Map((published ?? []).map((r) => [r.section_key as string, r]))
  const rows = missingDefs.map((s) => {
    const p = pub.get(s.key)
    return {
      page: page.key,
      section_key: s.key,
      position: p ? (p.position as number) : page.sections.indexOf(s),
      visible: p ? (p.visible as boolean) : true,
      content: p ? p.content : s.defaults,
      updated_by: ctx.admin.userId,
    }
  })
  const { error } = await ctx.supabase.from('page_section_drafts').upsert(rows, { ignoreDuplicates: true })
  return dbError(error)
}

export async function saveSection(input: {
  page: string
  section: string
  visible: boolean
  content: Record<string, unknown>
}): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const pageDef = getPageDef(input.page)
  const def = getSectionDef(input.page, input.section)
  if (!pageDef || !def) return fail('Unknown section.')
  const seedError = await ensureDrafts(ctx, pageDef)
  if (seedError) return fail(seedError)

  const { error } = await ctx.supabase
    .from('page_section_drafts')
    .update({
      visible: input.visible === true,
      content: sanitiseContent(def.fields, input.content ?? {}),
      updated_by: ctx.admin.userId,
    })
    .eq('page', pageDef.key)
    .eq('section_key', def.key)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath(`/admin/pages/${pageDef.key}`)
  return { ok: true, data: undefined }
}

export async function reorderSections(page: string, keys: string[]): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const def = getPageDef(page)
  if (!def) return fail('Unknown page.')
  const valid = def.sections.map((s) => s.key)
  if (keys.length !== valid.length || new Set(keys).size !== keys.length || !keys.every((k) => valid.includes(k))) {
    return fail('Section order is not valid.')
  }
  const seedError = await ensureDrafts(ctx, def)
  if (seedError) return fail(seedError)

  for (const [position, key] of keys.entries()) {
    const { error } = await ctx.supabase.from('page_section_drafts').update({ position }).eq('page', def.key).eq('section_key', key)
    const msg = dbError(error)
    if (msg) return fail(msg)
  }
  revalidatePath(`/admin/pages/${def.key}`)
  return { ok: true, data: undefined }
}

export async function publishPage(page: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const def = getPageDef(page)
  if (!def) return fail('Unknown page.')

  const seedError = await ensureDrafts(ctx, def)
  if (seedError) return fail(seedError)

  const { error } = await ctx.supabase.rpc('publish_page', { p_page: def.key })
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function registerMedia(input: { path: string; alt: string; fileName: string; mime: string; size: number }): Promise<AdminResult<{ id: string; url: string }>> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  if (!/^uploads\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|avif|gif)$/i.test(input.path)) return fail('Upload path is not valid.')
  const url = `${supabaseUrl}/storage/v1/object/public/media/${input.path}`
  const { data, error } = await ctx.supabase
    .from('media')
    .insert({
      storage_path: input.path,
      url,
      alt: str(input.alt, 300),
      file_name: str(input.fileName, 200),
      mime_type: str(input.mime, 60),
      size_bytes: Number.isFinite(input.size) ? Math.max(0, Math.floor(input.size)) : null,
      created_by: ctx.admin.userId,
    })
    .select('id, url')
    .single()
  const msg = dbError(error)
  if (msg || !data) return fail(msg ?? 'Could not save image.')
  return { ok: true, data }
}

/* -------------------------------------------------------------- products */

const money = z.coerce.number().min(0).max(1_000_000)
const status = z.enum(['draft', 'published', 'archived'])

const productSchema = z.object({
  id: UUID.optional(),
  name: z.string().trim().min(1, 'Name is required').max(160),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(400).default(''),
  description: z.string().trim().max(8000).default(''),
  category_id: UUID.nullable().optional(),
  price_mvr: money,
  stock: z.coerce.number().int().min(0).max(100_000),
  is_physical: z.boolean(),
  featured: z.boolean(),
  status,
  cover_image_id: UUID.nullable().optional(),
  gallery: z.array(UUID).max(12).default([]),
})

export async function saveProduct(raw: unknown): Promise<AdminResult<{ id: string }>> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = productSchema.safeParse(raw)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Please check the form.')
  const { id, gallery, ...p } = parsed.data
  const row = { ...p, slug: slugify(p.slug || p.name) || `piece-${Date.now()}`, category_id: p.category_id ?? null, cover_image_id: p.cover_image_id ?? null }

  const res = id
    ? await ctx.supabase.from('products').update(row).eq('id', id).select('id').single()
    : await ctx.supabase.from('products').insert(row).select('id').single()
  const msg = dbError(res.error)
  if (msg || !res.data) return fail(msg ?? 'Could not save.')

  const productId = res.data.id as string
  await ctx.supabase.from('product_images').delete().eq('product_id', productId)
  if (gallery.length) {
    const { error } = await ctx.supabase
      .from('product_images')
      .insert([...new Set(gallery)].map((media_id, position) => ({ product_id: productId, media_id, position })))
    if (error) return fail(dbError(error)!)
  }
  refreshSite()
  return { ok: true, data: { id: productId } }
}

export async function deleteProduct(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('products').delete().eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function saveCategory(name: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const clean = name.trim().slice(0, 80)
  if (!clean) return fail('Name is required.')
  const { error } = await ctx.supabase.from('product_categories').insert({ name: clean, slug: slugify(clean) })
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function deleteCategory(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('product_categories').delete().eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

/* --------------------------------------------------------------- courses */

const courseSchema = z.object({
  id: UUID.optional(),
  title: z.string().trim().min(1, 'Title is required').max(160),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(400).default(''),
  description: z.string().trim().max(8000).default(''),
  level: z.string().trim().max(60).default('Beginner'),
  language: z.string().trim().max(60).default('Dhivehi'),
  format: z.enum(['online', 'in_person']),
  pace: z.enum(['scheduled', 'self_paced']),
  location: z.string().trim().max(200).default(''),
  duration: z.string().trim().max(120).default(''),
  materials: z.string().trim().max(600).default(''),
  syllabus: z.array(z.object({ title: z.string().trim().max(160), detail: z.string().trim().max(600).default('') })).max(30).default([]),
  fee_mvr: money,
  seat_limit: z.coerce.number().int().min(1).max(10_000).nullable(),
  featured: z.boolean(),
  status,
  cover_image_id: UUID.nullable().optional(),
})

export async function saveCourse(raw: unknown): Promise<AdminResult<{ id: string }>> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = courseSchema.safeParse(raw)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Please check the form.')
  const { id, ...c } = parsed.data
  const row = {
    ...c,
    slug: slugify(c.slug || c.title) || `course-${Date.now()}`,
    syllabus: c.syllabus.filter((s) => s.title),
    cover_image_id: c.cover_image_id ?? null,
  }
  const res = id
    ? await ctx.supabase.from('courses').update(row).eq('id', id).select('id').single()
    : await ctx.supabase.from('courses').insert(row).select('id').single()
  const msg = dbError(res.error)
  if (msg || !res.data) return fail(msg ?? 'Could not save.')
  refreshSite()
  return { ok: true, data: { id: res.data.id as string } }
}

export async function deleteCourse(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('courses').delete().eq('id', id)
  if (error?.code === '23503') return fail('This course has enrolments. Archive it instead of deleting.')
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

const sessionSchema = z.object({
  id: UUID.optional(),
  course_id: UUID,
  starts_at: z.string().datetime({ offset: true }),
  ends_at: z.string().datetime({ offset: true }).nullable(),
  location: z.string().trim().max(200).default(''),
  seat_limit: z.coerce.number().int().min(1).max(10_000).nullable(),
  notes: z.string().trim().max(600).default(''),
  status: z.enum(['open', 'closed', 'cancelled']),
})

export async function saveSession(raw: unknown): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = sessionSchema.safeParse(raw)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Please check the session.')
  const { id, ...s } = parsed.data
  if (s.ends_at && new Date(s.ends_at) <= new Date(s.starts_at)) return fail('The end time must be after the start.')
  const { error } = id ? await ctx.supabase.from('course_sessions').update(s).eq('id', id) : await ctx.supabase.from('course_sessions').insert(s)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function deleteSession(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('course_sessions').delete().eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

/* ------------------------------------------------- orders and enrolments */

const paymentStatus = z.enum(['awaiting_payment', 'slip_submitted', 'paid', 'refunded', 'cancelled'])

export async function updateOrder(raw: unknown): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = z
    .object({
      id: UUID,
      payment_status: paymentStatus,
      fulfilment_status: z.enum(['unfulfilled', 'processing', 'ready', 'shipped', 'delivered', 'cancelled']),
      admin_notes: z.string().max(4000).default(''),
    })
    .safeParse(raw)
  if (!parsed.success) return fail('Please check the order fields.')
  const { id, ...o } = parsed.data
  const { data: current } = await ctx.supabase.from('orders').select('paid_at').eq('id', id).single()
  const paid_at = o.payment_status === 'paid' ? (current?.paid_at ?? new Date().toISOString()) : null
  const { error } = await ctx.supabase.from('orders').update({ ...o, paid_at }).eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath('/admin/orders')
  return { ok: true, data: undefined }
}

export async function updateEnrolment(raw: unknown): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = z
    .object({
      id: UUID,
      payment_status: paymentStatus,
      status: z.enum(['pending', 'confirmed', 'waitlisted', 'cancelled']),
      admin_notes: z.string().max(4000).default(''),
    })
    .safeParse(raw)
  if (!parsed.success) return fail('Please check the enrolment fields.')
  const { id, ...e } = parsed.data
  const { data: current } = await ctx.supabase.from('enrolments').select('confirmed_at').eq('id', id).single()
  const confirmed_at = e.status === 'confirmed' ? (current?.confirmed_at ?? new Date().toISOString()) : null
  const { error } = await ctx.supabase.from('enrolments').update({ ...e, confirmed_at }).eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath('/admin/enrolments')
  refreshSite()
  return { ok: true, data: undefined }
}

export async function getSlipUrl(kind: 'orders' | 'enrolments', id: string): Promise<AdminResult<{ url: string }>> {
  const ctx = await guard()
  if (!ctx || !['orders', 'enrolments'].includes(kind) || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { data } = await ctx.supabase.from(kind).select('payment_slip_path').eq('id', id).single()
  const path = data?.payment_slip_path as string | null
  if (!path) return fail('No slip uploaded.')
  const { data: signed, error } = await ctx.supabase.storage.from('payment-slips').createSignedUrl(path, 120)
  if (error || !signed) return fail('Could not open the slip.')
  return { ok: true, data: { url: signed.signedUrl } }
}

/* ------------------------------------------------------------- enquiries */

export async function updateEnquiry(id: string, next: 'new' | 'read' | 'archived'): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success || !['new', 'read', 'archived'].includes(next)) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('enquiries').update({ status: next }).eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath('/admin/messages')
  return { ok: true, data: undefined }
}

export async function deleteEnquiry(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('enquiries').delete().eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath('/admin/messages')
  return { ok: true, data: undefined }
}

/* ------------------------------------------------------------- tutorials */

export async function saveTutorial(raw: unknown): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = z
    .object({
      id: UUID.optional(),
      title: z.string().trim().min(1, 'Title is required').max(200),
      video: z.string().trim().min(1, 'Paste a YouTube link'),
      description: z.string().trim().max(2000).default(''),
      topic: z.string().trim().max(80).default(''),
      position: z.coerce.number().int().min(0).max(10_000).default(0),
      featured: z.boolean(),
      published: z.boolean(),
    })
    .safeParse(raw)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Please check the form.')
  const { id, video, ...t } = parsed.data
  const youtube_id = parseYouTubeId(video)
  if (!youtube_id) return fail('That does not look like a YouTube link.')
  const row = { ...t, youtube_id }
  const { error } = id ? await ctx.supabase.from('tutorials').update(row).eq('id', id) : await ctx.supabase.from('tutorials').insert(row)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function deleteTutorial(id: string): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const { error } = await ctx.supabase.from('tutorials').delete().eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

/* ---------------------------------------------------------------- social */

export async function updateSocialPost(id: string, patch: { hidden?: boolean; pinned?: boolean; show_on_home?: boolean }): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx || !UUID.safeParse(id).success) return fail('Not allowed.')
  const clean: Record<string, boolean> = {}
  for (const k of ['hidden', 'pinned', 'show_on_home'] as const) if (typeof patch[k] === 'boolean') clean[k] = patch[k]!
  if (!Object.keys(clean).length) return fail('Nothing to change.')
  const { error } = await ctx.supabase.from('social_posts').update(clean).eq('id', id)
  const msg = dbError(error)
  if (msg) return fail(msg)
  refreshSite()
  return { ok: true, data: undefined }
}

export async function updateSocialAccount(raw: unknown): Promise<AdminResult> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const parsed = z
    .object({
      platform: z.enum(['facebook', 'instagram', 'youtube']),
      enabled: z.boolean(),
      display_name: z.string().trim().max(120).default(''),
      profile_url: z.string().trim().max(300).default(''),
    })
    .safeParse(raw)
  if (!parsed.success) return fail('Please check the account fields.')
  const { platform, ...a } = parsed.data
  if (a.profile_url && !a.profile_url.startsWith('https://')) return fail('Profile links must start with https://')
  const { error } = await ctx.supabase.from('social_accounts').update(a).eq('platform', platform)
  const msg = dbError(error)
  if (msg) return fail(msg)
  revalidatePath('/admin/social')
  return { ok: true, data: undefined }
}

export async function runSocialSync(): Promise<AdminResult<{ status: string }>> {
  const ctx = await guard()
  if (!ctx) return fail('Please sign in again.')
  const { data, error } = await ctx.supabase.functions.invoke('social-sync', { body: { trigger: 'manual' } })
  if (error) return fail('The sync function is not reachable yet. Deploy it with the Supabase CLI first.')
  refreshSite()
  return { ok: true, data: { status: String((data as { status?: string })?.status ?? 'done') } }
}
