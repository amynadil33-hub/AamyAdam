import type { Section } from '@/lib/content/get'
import type { Product, SocialPost, Tutorial } from '@/lib/types'
import { CmsButton, CmsImage, Paragraphs, SectionHeading } from '@/components/site/cms'
import { ProductCard } from '@/components/site/product-card'
import { SocialCard } from '@/components/site/social-card'
import { YouTubeEmbed } from '@/components/site/youtube-embed'

export function HomeHero({ s }: { s: Section }) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 md:px-6 lg:grid-cols-12 lg:py-20">
        <div className="flex flex-col gap-6 lg:col-span-6">
          {s.text('eyebrow') ? (
            <p className="text-sm font-semibold tracking-[0.22em] text-gold uppercase">{s.text('eyebrow')}</p>
          ) : null}
          <h1 className="text-5xl leading-[1.05] text-primary md:text-6xl xl:text-7xl">{s.text('heading')}</h1>
          <span className="gold-rule" aria-hidden="true" />
          {s.text('intro') ? (
            <p className="max-w-xl text-lg leading-relaxed text-pretty text-foreground/85 md:text-xl">{s.text('intro')}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <CmsButton link={s.link('primary')} />
            <CmsButton link={s.link('secondary')} variant="outline" />
          </div>
        </div>
        <figure className="relative lg:col-span-6">
          <div className="stitch-border rounded-[2rem] p-3">
            <CmsImage
              image={s.image('image')}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[4/3] w-full rounded-[1.5rem]"
            />
          </div>
          {s.text('caption') ? (
            <figcaption className="absolute -bottom-5 left-6 max-w-xs rounded-full bg-accent px-5 py-2 font-serif text-lg text-primary italic shadow-sm">
              {s.text('caption')}
            </figcaption>
          ) : null}
        </figure>
      </div>
    </section>
  )
}

export function HomeFeaturedTutorial({ s, tutorial }: { s: Section; tutorial: Tutorial | undefined }) {
  if (!tutorial) return null
  return (
    <section className="bg-secondary">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:px-6 lg:grid-cols-12 lg:py-20">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <SectionHeading title={s.text('heading')} intro={s.text('intro')} />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold tracking-[0.18em] text-gold uppercase">Now playing</p>
            <p className="font-serif text-2xl text-primary">{tutorial.title}</p>
          </div>
          <CmsButton link={s.link('link')} variant="text" />
        </div>
        <div className="lg:col-span-7">
          <YouTubeEmbed id={tutorial.youtube_id} title={tutorial.title} className="shadow-lg" />
        </div>
      </div>
    </section>
  )
}

export function HomeFeaturedProducts({ s, products }: { s: Section; products: Product[] }) {
  if (products.length === 0) return null
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading title={s.text('heading')} intro={s.text('intro')} />
        <CmsButton link={s.link('link')} variant="text" />
      </div>
      <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {products.slice(0, 3).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

export function HomeTeaching({ s }: { s: Section }) {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:px-6 lg:grid-cols-2 lg:py-20">
        <CmsImage image={s.image('image')} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-3xl" />
        <div className="flex flex-col gap-6">
          <h2 className="text-4xl text-primary-foreground md:text-5xl">{s.text('heading')}</h2>
          <span className="gold-rule" aria-hidden="true" />
          <Paragraphs items={s.paragraphs('body')} className="text-primary-foreground/85" />
          <CmsButton link={s.link('link')} className="self-start bg-gold text-primary hover:bg-gold/90" />
        </div>
      </div>
    </section>
  )
}

export function HomeMeetAamy({ s }: { s: Section }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rotate-[-2deg] rounded-sm bg-card p-3 pb-10 shadow-md ring-1 ring-border">
            <CmsImage image={s.image('image')} sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-[4/5] w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-6 lg:col-span-7">
          <h2 className="text-4xl text-primary md:text-5xl">{s.text('heading')}</h2>
          <span className="gold-rule" aria-hidden="true" />
          {s.text('intro') ? <p className="font-serif text-2xl text-primary italic">{s.text('intro')}</p> : null}
          <Paragraphs items={s.paragraphs('body')} />
          <CmsButton link={s.link('link')} variant="text" />
        </div>
      </div>
    </section>
  )
}

export function HomeLatestSocial({ s, posts }: { s: Section; posts: SocialPost[] }) {
  if (posts.length === 0) return null
  return (
    <section className="bg-accent">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading title={s.text('heading')} intro={s.text('intro')} />
          <CmsButton link={s.link('link')} variant="text" />
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {posts.slice(0, 4).map((p) => (
            <SocialCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
