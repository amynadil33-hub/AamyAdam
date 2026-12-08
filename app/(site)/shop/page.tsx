import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/site/page-header'
import { ProductCard } from '@/components/site/product-card'
import { getPage } from '@/lib/content/get'
import { getCategories, getProducts } from '@/lib/data/catalog'
import { isPreviewRequested } from '@/lib/preview'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Handmade free-motion embroidery pieces, patterns and kits from Aamy’s studio in the Maldives.',
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams
  const [content, products, categories] = await Promise.all([
    isPreviewRequested().then((p) => getPage('shop', p)),
    getProducts(),
    getCategories(),
  ])
  const header = content.section('header')
  const active = categories.find((c) => c.slug === category)
  const shown = active ? products.filter((p) => p.category_id === active.id) : products

  return (
    <>
      <PageHeader title={header?.text('heading') ?? 'Shop'} intro={header?.text('intro')} />
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6 lg:py-16">
        {categories.length > 0 ? (
          <nav aria-label="Categories" className="mb-10 flex flex-wrap gap-2">
            {[{ slug: '', name: 'All pieces' }, ...categories].map((c) => {
              const isActive = (c.slug || undefined) === (active?.slug ?? undefined)
              return (
                <Link
                  key={c.slug || 'all'}
                  href={c.slug ? `/shop?category=${c.slug}` : '/shop'}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                    isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-primary hover:border-primary',
                  )}
                >
                  {c.name}
                </Link>
              )
            })}
          </nav>
        ) : null}
        {shown.length === 0 ? (
          <p className="rounded-3xl bg-muted px-6 py-12 text-center text-lg text-primary">
            {header?.text('empty') || 'New pieces are on the hoop. Check back soon.'}
          </p>
        ) : (
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
