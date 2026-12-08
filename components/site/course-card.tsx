import Link from 'next/link'
import { CalendarDays, MapPin, MonitorPlay } from 'lucide-react'
import type { Course } from '@/lib/types'
import { formatDate, formatMVR } from '@/lib/format'
import { CmsImage, SampleBadge } from './cms'

export function nextSession(course: Course) {
  const now = Date.now()
  return course.sessions
    .filter((s) => s.status === 'open' && new Date(s.starts_at).getTime() > now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0]
}

export function CourseCard({ course }: { course: Course }) {
  const next = nextSession(course)
  return (
    <article className="group relative grid overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border md:grid-cols-5">
      <div className="relative aspect-[4/3] bg-muted md:col-span-2 md:aspect-auto">
        <CmsImage image={course.cover} sizes="(min-width: 768px) 40vw, 100vw" className="size-full md:absolute md:inset-0" />
        {course.isSample ? <SampleBadge className="absolute top-3 left-3 bg-background/90" /> : null}
      </div>
      <div className="flex flex-col gap-4 p-6 md:col-span-3 md:p-8">
        <div className="flex flex-wrap gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
          {course.level ? <span className="rounded-full bg-secondary px-3 py-1">{course.level}</span> : null}
          <span className="rounded-full bg-accent px-3 py-1">{course.format === 'online' ? 'Online' : 'In person'}</span>
          {course.pace === 'self_paced' ? <span className="rounded-full bg-muted px-3 py-1">Self-paced</span> : null}
        </div>
        <h3 className="font-serif text-3xl leading-tight text-primary">
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        {course.summary ? <p className="leading-relaxed text-pretty text-muted-foreground">{course.summary}</p> : null}
        <ul className="mt-auto flex flex-col gap-2 text-sm text-foreground">
          {next ? (
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4 text-gold" aria-hidden="true" />
              Next class {formatDate(next.starts_at, true)}
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            {course.format === 'online' ? (
              <MonitorPlay className="size-4 text-gold" aria-hidden="true" />
            ) : (
              <MapPin className="size-4 text-gold" aria-hidden="true" />
            )}
            {course.location || (course.format === 'online' ? 'Live online' : 'Studio')}
            {course.duration ? ` · ${course.duration}` : ''}
          </li>
        </ul>
        <p className="font-serif text-2xl font-semibold text-primary tabular-nums">
          {course.fee_mvr > 0 ? formatMVR(course.fee_mvr) : 'Free'}
        </p>
      </div>
    </article>
  )
}
