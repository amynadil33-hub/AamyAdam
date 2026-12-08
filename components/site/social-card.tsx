import { ExternalLink } from 'lucide-react'
import type { SocialPost } from '@/lib/types'
import { formatDate, safeHref } from '@/lib/format'

const PLATFORM_LABEL: Record<SocialPost['platform'], string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
}

export function SocialCard({ post }: { post: SocialPost }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-border">
      <div className="relative aspect-square bg-muted">
        {post.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.thumbnail_url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center p-6 text-center font-serif text-xl text-primary">
            {post.caption.slice(0, 90) || PLATFORM_LABEL[post.platform]}
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-semibold text-primary">
          {PLATFORM_LABEL[post.platform]}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="line-clamp-3 text-sm leading-relaxed text-foreground">{post.caption || 'View post'}</p>
        <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
          <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
          <a
            href={safeHref(post.permalink)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary after:absolute after:inset-0"
          >
            Open
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only"> on {PLATFORM_LABEL[post.platform]} (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </article>
  )
}
