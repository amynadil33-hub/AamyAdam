import 'server-only'
import { cache } from 'react'
import { isSupabaseConfigured } from '@/lib/env'
import { createPublicClient } from '@/lib/supabase/server'
import type { Category, Course, CourseSession, MediaRef, Product, SocialPlatform, SocialPost, Tutorial } from '@/lib/types'
import { SAMPLE_CATEGORIES, SAMPLE_COURSES, SAMPLE_PRODUCTS, SAMPLE_TUTORIALS } from './samples'

export const PRODUCT_SELECT =
  '*, cover:media!products_cover_image_id_fkey(id, url, alt), product_images(position, media(id, url, alt)), category:product_categories(id, slug, name, position)'

export const COURSE_SELECT =
  '*, cover:media!courses_cover_image_id_fkey(id, url, alt), course_sessions(*)'

type ProductRow = Omit<Product, 'images' | 'cover'> & {
  cover: MediaRef | null
  product_images: { position: number; media: MediaRef | null }[] | null
}

export function mapProduct(row: ProductRow): Product {
  const images = (row.product_images ?? [])
    .sort((a, b) => a.position - b.position)
    .map((pi) => pi.media)
    .filter((m): m is MediaRef => Boolean(m))
  const cover = row.cover ?? images[0] ?? null
  const ordered = cover ? [cover, ...images.filter((m) => m.id !== cover.id)] : images
  const { product_images: _ignored, ...rest } = row
  return { ...rest, price_mvr: Number(row.price_mvr), cover, images: ordered }
}

type CourseRow = Omit<Course, 'sessions'> & { course_sessions: CourseSession[] | null }

export function mapCourse(row: CourseRow): Course {
  const { course_sessions, ...rest } = row
  return {
    ...rest,
    fee_mvr: Number(row.fee_mvr),
    syllabus: Array.isArray(row.syllabus) ? row.syllabus : [],
    sessions: (course_sessions ?? []).sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
  }
}

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured) return SAMPLE_CATEGORIES
  const { data, error } = await createPublicClient().from('product_categories').select('*').order('position')
  if (error) console.error('[catalog] categories', error.message)
  return data ?? []
})

export const getProducts = cache(async (opts: { featured?: boolean } = {}): Promise<Product[]> => {
  if (!isSupabaseConfigured) {
    return opts.featured ? SAMPLE_PRODUCTS.filter((p) => p.featured) : SAMPLE_PRODUCTS
  }
  let query = createPublicClient()
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
  if (opts.featured) query = query.eq('featured', true).limit(6)
  const { data, error } = await query
  if (error) {
    console.error('[catalog] products', error.message)
    return []
  }
  return (data as ProductRow[]).map(mapProduct)
})

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (!isSupabaseConfigured) return SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null
  const { data, error } = await createPublicClient()
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  if (error) console.error('[catalog] product', error.message)
  return data ? mapProduct(data as ProductRow) : null
})

export const getCourses = cache(async (): Promise<Course[]> => {
  if (!isSupabaseConfigured) return SAMPLE_COURSES
  const { data, error } = await createPublicClient()
    .from('courses')
    .select(COURSE_SELECT)
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) {
    console.error('[catalog] courses', error.message)
    return []
  }
  return (data as CourseRow[]).map(mapCourse)
})

export type Availability = { session_id: string | null; seat_limit: number | null; seats_taken: number }

export const getCourse = cache(async (slug: string): Promise<{ course: Course; availability: Availability[] } | null> => {
  if (!isSupabaseConfigured) {
    const course = SAMPLE_COURSES.find((c) => c.slug === slug)
    return course ? { course, availability: [] } : null
  }
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('courses')
    .select(COURSE_SELECT)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  if (error) console.error('[catalog] course', error.message)
  if (!data) return null
  const course = mapCourse(data as CourseRow)
  const { data: availability } = await supabase.rpc('course_availability', { p_course_id: course.id })
  return { course, availability: (availability ?? []) as Availability[] }
})

export const getTutorials = cache(async (): Promise<Tutorial[]> => {
  if (!isSupabaseConfigured) return SAMPLE_TUTORIALS
  const { data, error } = await createPublicClient()
    .from('tutorials')
    .select('*')
    .eq('published', true)
    .order('position')
  if (error) {
    console.error('[catalog] tutorials', error.message)
    return []
  }
  return data ?? []
})

/** Feed is read from Supabase only; nothing here calls an external API. */
export const getSocialPosts = cache(
  async (opts: { platform?: SocialPlatform; homepage?: boolean; limit?: number } = {}): Promise<SocialPost[]> => {
    if (!isSupabaseConfigured) return []
    let query = createPublicClient()
      .from('social_posts')
      .select('id, platform, external_id, caption, media_type, thumbnail_url, permalink, published_at, pinned, hidden, show_on_home')
      .eq('hidden', false)
      .order('pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(opts.limit ?? 60)
    if (opts.platform) query = query.eq('platform', opts.platform)
    if (opts.homepage) query = query.eq('show_on_home', true)
    const { data, error } = await query
    if (error) {
      console.error('[catalog] social', error.message)
      return []
    }
    return data ?? []
  },
)

export const getPaymentSettings = cache(async () => {
  if (!isSupabaseConfigured) return { configured: false }
  const { data } = await createPublicClient().rpc('payments_configured')
  return { configured: data === true }
})
