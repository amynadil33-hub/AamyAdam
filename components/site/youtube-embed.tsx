'use client'

import { Play } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

/** Loads the YouTube player only after a click, so pages stay fast and cookie-free until then. */
export function YouTubeEmbed({ id, title, className }: { id: string; title: string; className?: string }) {
  const [playing, setPlaying] = useState(false)
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null
  return (
    <div className={cn('relative aspect-video overflow-hidden rounded-2xl bg-primary', className)}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex size-full items-center justify-center focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
          />
          <span className="relative flex size-16 items-center justify-center rounded-full bg-gold text-primary shadow-lg transition-transform group-hover:scale-105">
            <Play className="ml-1 size-7 fill-current" aria-hidden="true" />
          </span>
          <span className="sr-only">Play video: {title}</span>
        </button>
      )}
    </div>
  )
}
