import { requireAdmin } from "@/lib/auth"
import { notFound } from 'next/navigation'
import { CourseEditor, type CourseForm } from '@/components/admin/course-editor'
import { SessionManager } from '@/components/admin/session-manager'
import { EMPTY_IMAGE, mediaByIds } from '@/lib/data/admin'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Edit course' }

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  if (id === 'new') {
    const blank: CourseForm = {
      title: '', slug: '', summary: '', description: '', level: 'Beginner', language: 'Dhivehi', format: 'in_person',
      pace: 'scheduled', location: '', duration: '', materials: '', syllabus: [], fee_mvr: 0, seat_limit: 8,
      featured: false, status: 'draft', cover: EMPTY_IMAGE,
    }
    return <CourseEditor initial={blank} />
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const supabase = await createClient()
  const [{ data: c }, { data: sessions }, { data: counts }] = await Promise.all([
    supabase.from('courses').select('*').eq('id', id).maybeSingle(),
    supabase.from('course_sessions').select('id, starts_at, ends_at, location, seat_limit, notes, status').eq('course_id', id).order('starts_at'),
    supabase.from('enrolments').select('session_id').eq('course_id', id).neq('status', 'cancelled'),
  ])
  if (!c) notFound()
  const media = await mediaByIds([c.cover_image_id])
  const booked: Record<string, number> = {}
  for (const e of counts ?? []) if (e.session_id) booked[e.session_id] = (booked[e.session_id] ?? 0) + 1

  const form: CourseForm = {
    id: c.id, title: c.title, slug: c.slug, summary: c.summary ?? '', description: c.description ?? '', level: c.level ?? '',
    language: c.language ?? '', format: c.format, pace: c.pace, location: c.location ?? '', duration: c.duration ?? '',
    materials: c.materials ?? '', syllabus: Array.isArray(c.syllabus) ? c.syllabus : [], fee_mvr: Number(c.fee_mvr),
    seat_limit: c.seat_limit, featured: c.featured, status: c.status,
    cover: (c.cover_image_id && media.get(c.cover_image_id)) || EMPTY_IMAGE,
  }
  return (
    <>
      <CourseEditor initial={form} />
      {c.pace === 'scheduled' ? <SessionManager courseId={c.id} defaultLocation={c.location ?? ''} sessions={sessions ?? []} booked={booked} /> : null}
    </>
  )
}
