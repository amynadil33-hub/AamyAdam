import { requireAdmin } from "@/lib/auth"
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { CategoryManager } from '@/components/admin/category-manager'
import { AdminHeader, EmptyState, Panel, StatusBadge } from '@/components/admin/controls'
import { buttonVariants } from '@/components/ui/button'
import { mediaByIds } from '@/lib/data/admin'
import { formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Products' }

export default async function ProductsAdmin() {
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from('products').select('id, name, price_mvr, stock, status, featured, category_id, cover_image_id').order('created_at', { ascending: false }),
    supabase.from('product_categories').select('id, name').order('position'),
  ])
  const media = await mediaByIds((products ?? []).map((p) => p.cover_image_id))
  const catName = new Map((categories ?? []).map((c) => [c.id, c.name]))

  return (
    <>
      <AdminHeader title="Products" description="Handmade pieces for the shop. Only published pieces are shown to visitors.">
        <Link href="/admin/products/new" className={cn(buttonVariants(), 'h-11 rounded-full px-5')}>
          <Plus aria-hidden="true" />
          New product
        </Link>
      </AdminHeader>
      {products?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => {
            const img = p.cover_image_id ? media.get(p.cover_image_id) : undefined
            return (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex gap-4 rounded-2xl bg-card p-3 ring-1 ring-border transition-colors hover:bg-muted">
                  <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {img ? <img src={img.url} alt="" className="size-full object-cover" /> : null}
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-semibold text-primary">{p.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatMVR(p.price_mvr)} · {p.stock} in stock{p.category_id ? ` · ${catName.get(p.category_id) ?? ''}` : ''}
                    </span>
                    <span className="flex gap-1.5">
                      <StatusBadge value={p.status} />
                      {p.featured ? <StatusBadge value="featured" /> : null}
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState>No products yet. Add your first handmade piece.</EmptyState>
      )}
      <Panel title="Categories">
        <CategoryManager categories={categories ?? []} />
      </Panel>
    </>
  )
}
