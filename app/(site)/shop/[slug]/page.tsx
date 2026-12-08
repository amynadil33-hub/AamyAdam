import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { AddToCart } from '@/components/site/cart/add-to-cart'
import { CmsImage, Paragraphs, SampleBadge } from '@/components/site/cms'
import { getPaymentSettings, getProduct } from '@/lib/data/catalog'
import { formatMVR } from '@/lib/format'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  if (!product) return { title: 'Piece not found' }
  return { title: product.name, description: product.summary || undefined }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const [product, payments] = await Promise.all([getProduct(slug), getPaymentSettings()])
  if (!product) notFound()

  const gallery = [product.cover, ...product.images.filter((i) => i.id !== product.cover?.id)].filter(
    (i): i is NonNullable<typeof i> => Boolean(i?.url),
  )
  const disabledReason = product.isSample
    ? 'This is a sample piece shown until the studio catalogue is connected.'
    : !payments.configured
      ? 'Online ordering opens soon. Message the studio to reserve this piece.'
      : product.stock <= 0
        ? 'Sold out for now.'
        : null

  return (
    <article className="mx-auto max-w-7xl px-4 py-10 md:px-6 lg:py-16">
      <Link href="/shop" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the shop
      </Link>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <div className="relative">
            <CmsImage
              image={gallery[0] ?? null}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-square w-full rounded-3xl bg-muted"
            />
            {product.isSample ? <SampleBadge className="absolute top-4 left-4 bg-background/90" /> : null}
          </div>
          {gallery.length > 1 ? (
            <ul className="grid grid-cols-4 gap-3">
              {gallery.slice(1, 5).map((img) => (
                <li key={img.id}>
                  <CmsImage image={img} sizes="25vw" className="aspect-square w-full rounded-xl" />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-col gap-6">
          {product.category ? (
            <p className="text-sm font-semibold tracking-[0.18em] text-gold uppercase">{product.category.name}</p>
          ) : null}
          <h1 className="text-5xl leading-tight text-balance text-primary">{product.name}</h1>
          <p className="font-serif text-3xl text-primary tabular-nums">{formatMVR(product.price_mvr)}</p>
          {product.summary ? <p className="text-lg leading-relaxed text-foreground/85">{product.summary}</p> : null}
          <AddToCart
            disabledReason={disabledReason}
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price_mvr,
              image: product.cover?.url ?? null,
              isPhysical: product.is_physical,
              stock: product.stock,
            }}
          />
          {product.description ? (
            <div className="border-t border-border pt-6">
              <h2 className="mb-3 font-serif text-2xl text-primary">About this piece</h2>
              <Paragraphs items={product.description.split(/\n\s*\n/).filter(Boolean)} />
            </div>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {product.is_physical ? 'Delivered within the Maldives.' : 'Digital download, sent by email after payment is confirmed.'}
          </p>
        </div>
      </div>
    </article>
  )
}
