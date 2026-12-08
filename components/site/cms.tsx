import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import type { ImageValue, LinkValue } from '@/lib/content/schema'
import { isExternal, safeHref } from '@/lib/format'
import { cn } from '@/lib/utils'

export function CmsImage({
  image,
  className,
  sizes,
  priority = false,
}: {
  image: ImageValue | null
  className?: string
  sizes?: string
  priority?: boolean
}) {
  if (!image) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.url}
      alt={image.alt}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={cn('object-cover', className)}
    />
  )
}

export function SmartLink({
  href,
  className,
  children,
  ...rest
}: { href: string; className?: string; children: React.ReactNode } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'href'
>) {
  const safe = safeHref(href)
  if (isExternal(safe)) {
    return (
      <a href={safe} target="_blank" rel="noopener noreferrer" className={className} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <Link href={safe} className={className} {...rest}>
      {children}
    </Link>
  )
}

export function CmsButton({
  link,
  variant = 'primary',
  className,
}: {
  link: LinkValue | null
  variant?: 'primary' | 'outline' | 'text'
  className?: string
}) {
  if (!link) return null
  if (variant === 'text') {
    return (
      <SmartLink
        href={link.href}
        className={cn(
          'group inline-flex items-center gap-2 font-medium text-primary underline decoration-gold decoration-2 underline-offset-8 hover:decoration-primary',
          className,
        )}
      >
        {link.label}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </SmartLink>
    )
  }
  return (
    <SmartLink
      href={link.href}
      className={cn(
        buttonVariants({ variant: variant === 'primary' ? 'default' : 'outline' }),
        'h-12 rounded-full px-7 text-base',
        variant === 'outline' && 'border-primary/40 bg-transparent text-primary hover:bg-primary/5',
        className,
      )}
    >
      {link.label}
      <ArrowRight className="size-4" aria-hidden="true" data-icon="inline-end" />
    </SmartLink>
  )
}

export function SectionHeading({
  title,
  intro,
  className,
  as: Tag = 'h2',
  align = 'left',
}: {
  title: string
  intro?: string
  className?: string
  as?: 'h1' | 'h2'
  align?: 'left' | 'center'
}) {
  return (
    <div className={cn('flex flex-col gap-4', align === 'center' && 'items-center text-center', className)}>
      <Tag className={cn('text-primary', Tag === 'h1' ? 'text-5xl md:text-6xl' : 'text-4xl md:text-5xl')}>{title}</Tag>
      <span className="gold-rule" aria-hidden="true" />
      {intro ? <p className="max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">{intro}</p> : null}
    </div>
  )
}

export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tracking-wide text-primary uppercase',
        className,
      )}
    >
      Sample
    </span>
  )
}

export function Paragraphs({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4 text-lg leading-relaxed text-pretty', className)}>
      {items.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}
