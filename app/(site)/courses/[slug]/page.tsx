import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Clock, Globe, MapPin, MonitorPlay, Scissors } from 'lucide-react'
import { CmsImage, Paragraphs, SampleBadge } from '@/components/site/cms'
import { EnrolForm, type SessionOption } from '@/components/site/enrol-form'
import { getCourse, getPaymentSettings } from '@/lib/data/catalog'
import { formatDate, formatMVR } from '@/lib/format'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getCourse((await params).slug)
  if (!result) return { title: 'Course not found' }
  return { title: result.course.title, description: result.course.summary || undefined }
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params
  const [result, payments] = await Promise.all([getCourse(slug), getPaymentSettings()])
  if (!result) notFound()
  const { course, availability } = result

  const now = Date.now()
  const sessions: SessionOption[] = course.sessions
    .filter((s) => s.status === 'open' && new Date(s.starts_at).getTime() > now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map((s) => {
      const a = availability.find((x) => x.session_id === s.id)
      const limit = a?.seat_limit ?? s.seat_limit ?? course.seat_limit
      const left = limit == null ? null : Math.max(0, limit - (a?.seats_taken ?? 0))
      return { id: s.id, label: `${formatDate(s.starts_at, true)}${s.location ? ` · ${s.location}` : ''}`, seatsLeft: left }
    })

  const facts = [
    {
      icon: course.format === 'online' ? MonitorPlay : MapPin,
      label: course.location || (course.format === 'online' ? 'Live online' : 'In the studio'),
    },
    course.duration ? { icon: Clock, label: course.duration } : null,
    course.language ? { icon: Globe, label: course.language } : null,
    course.materials ? { icon: Scissors, label: course.materials } : null,
  ].filter((f): f is NonNullable<typeof f> => Boolean(f))

  const disabledReason = course.isSample
    ? 'This is a sample course shown until the studio catalogue is connected.'
    : course.fee_mvr > 0 && !payments.configured
      ? 'Online enrolment opens soon. Message the studio to save your seat.'
      : course.pace === 'scheduled' && sessions.length === 0
        ? 'No upcoming dates yet. Message the studio to join the waiting list.'
        : null

  return (
    <article>
      <header className="border-b border-border bg-secondary/60">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 md:px-6 lg:grid-cols-12 lg:py-14">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <Link href="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All courses
            </Link>
            <div className="flex flex-wrap gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
              {course.level ? <span className="rounded-full bg-card px-3 py-1">{course.level}</span> : null}
              <span className="rounded-full bg-accent px-3 py-1">{course.format === 'online' ? 'Online' : 'In person'}</span>
              {course.isSample ? <SampleBadge /> : null}
            </div>
            <h1 className="text-5xl leading-tight text-balance text-primary md:text-6xl">{course.title}</h1>
            {course.summary ? <p className="max-w-2xl text-lg leading-relaxed text-foreground/85">{course.summary}</p> : null}
          </div>
          <div className="lg:col-span-5">
            <CmsImage image={course.cover} priority sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-[4/3] w-full rounded-3xl" />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 md:px-6 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col gap-10 lg:col-span-7">
          <ul className="grid gap-4 sm:grid-cols-2">
            {facts.map((f, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
                <f.icon className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
                <span className="leading-relaxed">{f.label}</span>
              </li>
            ))}
          </ul>
          {course.description ? (
            <section className="flex flex-col gap-4">
              <h2 className="font-serif text-3xl text-primary">About this course</h2>
              <Paragraphs items={course.description.split(/\n\s*\n/).filter(Boolean)} />
            </section>
          ) : null}
          {course.syllabus.length > 0 ? (
            <section className="flex flex-col gap-4">
              <h2 className="font-serif text-3xl text-primary">What you will stitch</h2>
              <ol className="flex flex-col divide-y divide-border rounded-3xl bg-card ring-1 ring-border">
                {course.syllabus.map((item, i) => (
                  <li key={i} className="flex gap-4 p-5">
                    <span className="font-serif text-2xl text-gold tabular-nums">{i + 1}</span>
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-primary">{item.title}</span>
                      {item.detail ? <span className="text-muted-foreground">{item.detail}</span> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-28 flex flex-col gap-6 rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border md:p-8" id="enrol">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-3xl text-primary">Enrol</h2>
              <p className="font-serif text-3xl text-primary tabular-nums">{course.fee_mvr > 0 ? formatMVR(course.fee_mvr) : 'Free'}</p>
            </div>
            {disabledReason ? (
              <p className="rounded-xl bg-muted px-4 py-3 text-primary">{disabledReason}</p>
            ) : (
              <EnrolForm courseId={course.id} sessions={course.pace === 'scheduled' ? sessions : []} />
            )}
          </div>
        </aside>
      </div>
    </article>
  )
}
