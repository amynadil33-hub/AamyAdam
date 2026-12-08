import Link from 'next/link'
import type { Product } from '@/lib/types'
import { formatMVR } from '@/lib/format'
import { CmsImage, SampleBadge } from './cms'

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0
  return (
    <article className="group relative flex flex-col gap-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
        <CmsImage
          image={product.cover ?? product.images[0] ?? null}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="size-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3 flex gap-2">
          {product.isSample ? <SampleBadge className="bg-background/90" /> : null}
          {soldOut ? (
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">Sold out</span>
          ) : null}
        </div>
      </div>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          {product.category ? (
            <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">{product.category.name}</p>
          ) : null}
          <h3 className="font-serif text-2xl leading-tight text-primary">
            <Link href={`/shop/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {product.name}
            </Link>
          </h3>
          {product.summary ? <p className="line-clamp-2 text-muted-foreground">{product.summary}</p> : null}
        </div>
        <p className="shrink-0 pt-6 font-semibold text-primary tabular-nums">{formatMVR(product.price_mvr)}</p>
      </div>
    </article>
  )
}
