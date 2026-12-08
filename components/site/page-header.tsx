import type { ImageValue } from '@/lib/content/schema'
import { CmsImage } from './cms'

export function PageHeader({
  title,
  intro,
  image,
  children,
}: {
  title: string
  intro?: string
  image?: ImageValue | null
  children?: React.ReactNode
}) {
  return (
    <section className="border-b border-border bg-secondary/60">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:px-6 lg:grid-cols-12 lg:py-16">
        <div className={image ? 'flex flex-col gap-5 lg:col-span-7' : 'flex flex-col gap-5 lg:col-span-9'}>
          <h1 className="text-5xl leading-tight text-balance text-primary md:text-6xl">{title}</h1>
          <span className="gold-rule" aria-hidden="true" />
          {intro ? <p className="max-w-2xl text-lg leading-relaxed text-pretty text-foreground/80">{intro}</p> : null}
          {children}
        </div>
        {image?.url ? (
          <div className="lg:col-span-5">
            <div className="stitch-border rounded-[1.75rem] p-2.5">
              <CmsImage image={image} priority sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-[4/3] w-full rounded-[1.25rem]" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
