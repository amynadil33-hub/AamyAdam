import type { PageContent } from '@/lib/content/get'
import { whatsappLink } from '@/lib/format'
import { CmsImage, SmartLink } from './cms'

export function SiteFooter({ global }: { global: PageContent }) {
  const brand = global.section('brand')
  const footer = global.section('footer')
  const nav = global.section('navigation')
  const contact = global.section('contact')
  const social = global.section('social')

  const socialLinks = [
    { label: 'YouTube', href: social?.text('youtube') },
    { label: 'TikTok', href: social?.text('tiktok') },
    { label: 'Facebook', href: social?.text('facebook') },
    { label: 'Instagram', href: social?.text('instagram') },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href))

  const wa = whatsappLink(contact?.text('whatsapp') ?? '')
  const email = contact?.text('email') ?? ''

  return (
    <footer className="mt-auto bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 md:grid-cols-12 md:px-6">
        <div className="flex flex-col gap-5 md:col-span-5">
          <CmsImage image={brand?.image('logo') ?? null} className="h-12 w-auto self-start object-contain" />
          {brand?.text('tagline') ? (
            <p className="text-sm tracking-[0.2em] text-gold uppercase">{brand.text('tagline')}</p>
          ) : null}
          {footer?.text('blurb') ? (
            <p className="max-w-md leading-relaxed text-primary-foreground/85">{footer.text('blurb')}</p>
          ) : null}
        </div>

        <nav aria-label="Footer" className="md:col-span-3">
          <h2 className="font-serif text-xl text-gold">Explore</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {(nav?.list('items') ?? []).map((item) => (
              <li key={item.href + item.label}>
                <SmartLink href={item.href} className="text-primary-foreground/85 hover:text-primary-foreground hover:underline">
                  {item.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="font-serif text-xl text-gold">Stay in touch</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {socialLinks.map((l) => (
              <li key={l.label}>
                <SmartLink href={l.href} className="text-primary-foreground/85 hover:text-primary-foreground hover:underline">
                  {l.label}
                </SmartLink>
              </li>
            ))}
            {wa ? (
              <li>
                <SmartLink href={wa} className="text-primary-foreground/85 hover:text-primary-foreground hover:underline">
                  WhatsApp
                </SmartLink>
              </li>
            ) : null}
            {email ? (
              <li>
                <a href={`mailto:${email}`} className="text-primary-foreground/85 hover:text-primary-foreground hover:underline">
                  {email}
                </a>
              </li>
            ) : null}
            {contact?.text('location') ? <li className="text-primary-foreground/70">{contact.text('location')}</li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-primary-foreground/70 md:px-6">
          <p>
            © {new Date().getFullYear()} {footer?.text('copyright') || 'Aamyadam Embroidery'}
          </p>
          <SmartLink href="/admin" className="hover:text-primary-foreground hover:underline">
            Studio login
          </SmartLink>
        </div>
      </div>
    </footer>
  )
}
