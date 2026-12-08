import type { Metadata } from 'next'
import { CourseCard } from '@/components/site/course-card'
import { PageHeader } from '@/components/site/page-header'
import { getPage } from '@/lib/content/get'
import { getCourses } from '@/lib/data/catalog'
import { isPreviewRequested } from '@/lib/preview'

export const metadata: Metadata = {
  title: 'Courses',
  description: 'Beginner-friendly live classes in free-motion machine embroidery, using the sewing machine you already own.',
}

export default async function CoursesPage() {
  const [content, courses] = await Promise.all([isPreviewRequested().then((p) => getPage('courses', p)), getCourses()])
  const header = content.section('header')

  return (
    <>
      <PageHeader title={header?.text('heading') ?? 'Courses'} intro={header?.text('intro')} image={header?.image('image')} />
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6 lg:py-16">
        {courses.length === 0 ? (
          <p className="rounded-3xl bg-muted px-6 py-12 text-center text-lg text-primary">
            {header?.text('empty') || 'New classes will be announced soon.'}
          </p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            {courses.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
