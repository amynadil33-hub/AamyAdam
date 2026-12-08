import { requireAdmin } from "@/lib/auth"
import { notFound } from 'next/navigation'
import { ProductEditor, type ProductForm } from '@/components/admin/product-editor'
import { EMPTY_IMAGE, mediaByIds } from '@/lib/data/admin'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Edit product' }

const UUID_RE = /^[0-9a-f-]{36}$/i

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const supabase = await createClient()
  const { data: categories } = await supabase.from('product_categories').select('id, name').order('position')

  if (id === 'new') {
    const blank: ProductForm = {
      name: '', slug: '', summary: '', description: '', category_id: null, price_mvr: 0, stock: 1,
      is_physical: true, featured: false, status: 'draft', cover: EMPTY_IMAGE, gallery: [],
    }
    return <ProductEditor initial={blank} categories={categories ?? []} />
  }
  if (!UUID_RE.test(id)) notFound()

  const [{ data: p }, { data: images }] = await Promise.all([
    supabase.from('products').select('*').eq('id', id).maybeSingle(),
    supabase.from('product_images').select('media_id, position').eq('product_id', id).order('position'),
  ])
  if (!p) notFound()
  const galleryIds = (images ?? []).map((i) => i.media_id as string)
  const media = await mediaByIds([p.cover_image_id, ...galleryIds])

  const form: ProductForm = {
    id: p.id, name: p.name, slug: p.slug, summary: p.summary ?? '', description: p.description ?? '',
    category_id: p.category_id, price_mvr: Number(p.price_mvr), stock: p.stock, is_physical: p.is_physical,
    featured: p.featured, status: p.status,
    cover: (p.cover_image_id && media.get(p.cover_image_id)) || EMPTY_IMAGE,
    gallery: galleryIds.map((g) => media.get(g)).filter((m) => m !== undefined),
  }
  return <ProductEditor initial={form} categories={categories ?? []} />
}
