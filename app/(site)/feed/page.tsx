import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/site/page-header'
import { SocialCard } from '@/components/site/social-card'
import { getGlobal, getPage } from '@/lib/content/get'
import { getSocialPosts } from '@/lib/data/catalog'
import { isPreviewRequested } from '@/lib/preview'
import { safeHref } from '@/lib/format'
import type { SocialPlatform } from '@/lib/types'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Studio feed',
  description: 'The latest stitches, reels and videos from Aamy’s Facebook, Instagram and YouTube.',
}

const PLATFORMS: { key: SocialPlatform | ''; label: string }[] = [
  { key: '', label: 'Everything' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
]

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ platform?: string }> }) {
  const { platform } = await searchParams
  const active = PLATFORMS.find((p) => p.key && p.key === platform)?.key || undefined
  const preview = await isPreviewRequested()
  const [content, global, posts] = await Promise.all([
    getPage('feed', preview),
    getGlobal(preview),
    getSocialPosts({ platform: active as SocialPlatform | undefined }),
  ])
  const header = content.section('header')
  const social = global.section('social')
  const profiles = (['instagram', 'facebook', 'youtube', 'tiktok'] as const)
    .map((k) => ({ key: k, href: social?.text(k) ?? '' }))
    .filter((p) => p.href)

  return (
    <>
      <PageHeader title={header?.text('heading') ?? 'Studio feed'} intro={header?.text('intro')} />
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6 lg:py-16">
        <nav aria-label="Filter by platform" className="mb-10 flex flex-wrap gap-2">
          {PLATFORMS.map((p) => {
            const isActive = (p.key || undefined) === active
            return (
              <Link
                key={p.label}
                href={p.key ? `/feed?platform=${p.key}` : '/feed'}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                  isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-primary hover:border-primary',
                )}
              >
                {p.label}
              </Link>
            )
          })}
        </nav>
        {posts.length === 0 ? (
          <div className="flex flex-col items-center gap-6 rounded-3xl bg-muted px-6 py-14 text-center">
            <p className="max-w-xl text-lg text-primary">
              The feed fills itself once the studio’s social accounts are connected. Meanwhile, follow along directly:
            </p>
            <ul className="flex flex-wrap justify-center gap-3">
              {profiles.map((p) => (
                <li key={p.key}>
                  <a
                    href={safeHref(p.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-card px-5 py-2 font-semibold text-primary capitalize ring-1 ring-border hover:ring-primary"
                  >
                    {p.key === 'youtube' ? 'YouTube' : p.key === 'tiktok' ? 'TikTok' : p.key}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {posts.map((p) => (
              <SocialCard key={p.id} post={p} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
