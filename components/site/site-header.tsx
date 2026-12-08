import Link from 'next/link'
import type { PageContent } from '@/lib/content/get'
import { CmsButton, CmsImage, SmartLink } from './cms'
import { CartButton } from './cart/cart-button'
import { MobileNav } from './mobile-nav'

export function SiteHeader({ global }: { global: PageContent }) {
  const brand = global.section('brand')
  const nav = global.section('navigation')
  const announcement = global.section('announcement')
  const items = (nav?.list('items') ?? []).filter((i) => i.label && i.href)
  const cta = nav?.link('cta') ?? null
  const logo = brand?.image('logo') ?? null

  return (
    <>
      {announcement && announcement.text('text') ? (
        <div className="bg-secondary text-secondary-foreground">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm">
            <span>{announcement.text('text')}</span>
            {announcement.link('link') ? (
              <SmartLink
                href={announcement.link('link')!.href}
                className="font-semibold underline decoration-gold decoration-2 underline-offset-4"
              >
                {announcement.link('link')!.label}
              </SmartLink>
            ) : null}
          </div>
        </div>
      ) : null}
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-sm">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center rounded-md focus-visible:ring-3 focus-visible:ring-ring">
            {logo ? (
              <CmsImage image={{ ...logo, alt: logo.alt || 'Aamyadam' }} priority className="h-11 w-auto object-contain md:h-12" />
            ) : (
              <span className="font-serif text-3xl font-semibold">Aamyadam</span>
            )}
            <span className="sr-only">Aamyadam Embroidery home</span>
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {items.map((item) => (
                <li key={item.href + item.label}>
                  <SmartLink
                    href={item.href}
                    className="rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-primary-foreground/90 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  >
                    {item.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <CartButton />
            <CmsButton
              link={cta}
              className="hidden h-10 bg-gold px-5 text-[0.95rem] text-primary hover:bg-gold/90 md:inline-flex"
            />
            <MobileNav items={items} cta={cta} />
          </div>
        </div>
      </header>
    </>
  )
}
