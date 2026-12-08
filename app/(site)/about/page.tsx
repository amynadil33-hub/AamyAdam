import type { Metadata } from 'next'
import { CmsButton, CmsImage, Paragraphs } from '@/components/site/cms'
import type { Section } from '@/lib/content/get'
import { getPage } from '@/lib/content/get'
import { isPreviewRequested } from '@/lib/preview'

export const metadata: Metadata = {
  title: 'About Aamy',
  description: 'Embroidery educator, maker and storyteller from the Maldives, carrying her mother’s craft forward.',
}

function Intro({ s }: { s: Section }) {
  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:px-6 lg:grid-cols-12 lg:py-20">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <CmsImage
            image={s.image('portrait')}
            priority
            sizes="128px"
            className="size-28 rounded-full border-4 border-card object-top shadow-md ring-2 ring-gold md:size-32"
          />
          <h1 className="text-6xl leading-none text-primary md:text-7xl">{s.text('heading')}</h1>
          <span className="gold-rule" aria-hidden="true" />
          <p className="font-serif text-2xl leading-snug text-pretty text-foreground/85 italic md:text-3xl">{s.text('subtitle')}</p>
        </div>
        <div className="lg:col-span-7">
          <CmsImage image={s.image('image')} priority sizes="(min-width: 1024px) 58vw, 100vw" className="aspect-[16/10] w-full rounded-[2rem]" />
        </div>
      </div>
    </section>
  )
}

function Split({ s, tone, flip }: { s: Section; tone: 'plain' | 'teal'; flip?: boolean }) {
  return (
    <section className={tone === 'teal' ? 'bg-secondary' : 'bg-background'}>
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:px-6 lg:grid-cols-2 lg:py-20">
        <CmsImage
          image={s.image('image')}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`aspect-[4/3] w-full rounded-3xl ${flip ? 'lg:order-2' : ''}`}
        />
        <div className="flex flex-col gap-6">
          <h2 className="text-4xl text-primary md:text-5xl">{s.text('heading')}</h2>
          <span className="gold-rule" aria-hidden="true" />
          <Paragraphs items={s.paragraphs('body')} />
          <CmsButton link={s.link('link')} className="self-start" />
        </div>
      </div>
    </section>
  )
}

function Legacy({ s }: { s: Section }) {
  return (
    <section className="bg-background">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 md:px-6 lg:grid-cols-12 lg:py-20">
        <figure className="lg:col-span-5">
          <div className="rotate-[-2.5deg] bg-card p-3 pb-4 shadow-lg ring-1 ring-border">
            <CmsImage image={s.image('image')} sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-[441/289] w-full sepia-[.18]" />
            {s.text('caption') ? (
              <figcaption className="pt-3 text-center font-serif text-lg text-muted-foreground italic">{s.text('caption')}</figcaption>
            ) : null}
          </div>
        </figure>
        <div className="flex flex-col gap-6 lg:col-span-7">
          <h2 className="text-4xl text-primary md:text-5xl">{s.text('heading')}</h2>
          <span className="gold-rule" aria-hidden="true" />
          <Paragraphs items={s.paragraphs('body')} />
        </div>
      </div>
    </section>
  )
}

function Highlights({ s }: { s: Section }) {
  const items = s.list('items')
  if (items.length === 0) return null
  return (
    <section className="bg-secondary">
      <ul className="mx-auto grid max-w-7xl divide-y divide-primary/15 px-4 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-6">
        {items.map((item, i) => (
          <li key={i} className="flex flex-col items-center gap-1 px-6 py-8 text-center">
            <span className="font-serif text-2xl text-primary">{item.title}</span>
            {item.detail ? <span className="text-sm text-muted-foreground">{item.detail}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Audience({ s }: { s: Section }) {
  const items = s.list('audience').filter((i) => i.figure)
  if (items.length === 0) return null
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 md:px-6">
      <h2 className="text-center font-serif text-3xl text-primary">A growing community</h2>
      <ul className="mt-8 flex flex-wrap justify-center gap-x-16 gap-y-6">
        {items.map((item, i) => (
          <li key={i} className="flex flex-col items-center">
            <span className="font-serif text-5xl text-primary tabular-nums">{item.figure}</span>
            <span className="text-sm tracking-[0.18em] text-gold uppercase">{item.platform}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default async function AboutPage() {
  const content = await isPreviewRequested().then((p) => getPage('about', p))
  return (
    <>
      {content.order().map((key) => {
        const s = content.section(key)
        if (!s) return null
        switch (key) {
          case 'intro':
            return <Intro key={key} s={s} />
          case 'story':
            return <Split key={key} s={s} tone="plain" />
          case 'teaching':
            return <Split key={key} s={s} tone="teal" flip />
          case 'legacy':
            return <Legacy key={key} s={s} />
          case 'highlights':
            return (
              <div key={key}>
                <Highlights s={s} />
                <Audience s={s} />
              </div>
            )
          case 'closing':
            return (
              <div key={key} className="flex justify-center px-4 py-14">
                <CmsButton link={s.link('link')} className="h-12 px-8 text-base" />
              </div>
            )
          default:
            return null
        }
      })}
    </>
  )
}
