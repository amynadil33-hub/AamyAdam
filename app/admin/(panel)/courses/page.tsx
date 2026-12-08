import { requireAdmin } from "@/lib/auth"
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { AdminHeader, EmptyState, StatusBadge } from '@/components/admin/controls'
import { buttonVariants } from '@/components/ui/button'
import { formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Courses' }

export default async function CoursesAdmin() {
  await requireAdmin()
  const supabase = await createClient()
  const { data: courses } = await supabase
    .from('courses')
    .select('id, title, fee_mvr, format, pace, status, featured, course_sessions(id, starts_at, status)')
    .order('created_at', { ascending: false })
  const now = Date.now()

  return (
    <>
      <AdminHeader title="Courses" description="Live classes and self-paced lessons. Add dates under each course.">
        <Link href="/admin/courses/new" className={cn(buttonVariants(), 'h-11 rounded-full px-5')}>
          <Plus aria-hidden="true" />
          New course
        </Link>
      </AdminHeader>
      {courses?.length ? (
        <ul className="flex flex-col gap-3">
          {courses.map((c) => {
            const upcoming = (c.course_sessions ?? []).filter((s) => s.status === 'open' && new Date(s.starts_at).getTime() > now).length
            return (
              <li key={c.id}>
                <Link href={`/admin/courses/${c.id}`} className="flex flex-col gap-2 rounded-2xl bg-card p-5 ring-1 ring-border transition-colors hover:bg-muted md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="font-serif text-2xl text-primary">{c.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatMVR(c.fee_mvr)} · {c.format === 'online' ? 'Online' : 'In person'} · {c.pace === 'self_paced' ? 'Self-paced' : `${upcoming} upcoming date${upcoming === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  <span className="flex gap-1.5">
                    <StatusBadge value={c.status} />
                    {c.featured ? <StatusBadge value="featured" /> : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState>No courses yet. Create your first class.</EmptyState>
      )}
    </>
  )
}
