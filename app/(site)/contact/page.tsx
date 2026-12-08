import type { Metadata } from 'next'
import { Clock, Mail, MapPin, MessageCircle } from 'lucide-react'
import { ContactForm } from '@/components/site/contact-form'
import { PageHeader } from '@/components/site/page-header'
import { getGlobal, getPage } from '@/lib/content/get'
import { whatsappLink } from '@/lib/format'
import { isPreviewRequested } from '@/lib/preview'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Ask about classes, commissions or orders. Aamy replies by WhatsApp or email.',
}

export default async function ContactPage() {
  const preview = await isPreviewRequested()
  const [content, global] = await Promise.all([getPage('contact', preview), getGlobal(preview)])
  const header = content.section('header')
  const form = content.section('form')
  const c = global.section('contact')

  const details = [
    c?.text('whatsapp') ? { icon: MessageCircle, label: 'WhatsApp', value: c.text('whatsapp'), href: whatsappLink(c.text('whatsapp')) } : null,
    c?.text('email') ? { icon: Mail, label: 'Email', value: c.text('email'), href: `mailto:${c.text('email')}` } : null,
    c?.text('location') ? { icon: MapPin, label: 'Studio', value: c.text('location') } : null,
    c?.text('hours') ? { icon: Clock, label: 'Hours', value: c.text('hours') } : null,
  ].filter((d): d is NonNullable<typeof d> => Boolean(d))

  return (
    <>
      <PageHeader title={header?.text('heading') ?? 'Say hello'} intro={header?.text('intro')} image={header?.image('image')} />
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-12 md:px-6 lg:grid-cols-12 lg:py-16">
        <ul className="flex flex-col gap-4 lg:col-span-4">
          {details.map((d) => (
            <li key={d.label} className="flex items-start gap-4 rounded-2xl bg-card p-5 ring-1 ring-border">
              <d.icon className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-primary">{d.label}</span>
                {d.href ? (
                  <a href={d.href} className="break-all text-foreground hover:text-primary hover:underline" target={d.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
                    {d.value}
                  </a>
                ) : (
                  <span>{d.value}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border md:p-10 lg:col-span-8">
          <ContactForm
            submitLabel={form?.text('submit_label') || 'Send message'}
            success={form?.text('success') || 'Thank you. Aamy will reply within two working days.'}
          />
        </div>
      </section>
    </>
  )
}
