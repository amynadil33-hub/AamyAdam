import type { Metadata } from 'next'
import { PageHeader } from '@/components/site/page-header'
import { YouTubeEmbed } from '@/components/site/youtube-embed'
import { getPage } from '@/lib/content/get'
import { getTutorials } from '@/lib/data/catalog'
import { isPreviewRequested } from '@/lib/preview'

export const metadata: Metadata = {
  title: 'Free tutorials',
  description: 'Free video lessons: stitch a leaf, embroider a rose and build decorative borders with straight and zigzag stitches.',
}

export default async function TutorialsPage() {
  const [content, tutorials] = await Promise.all([isPreviewRequested().then((p) => getPage('tutorials', p)), getTutorials()])
  const header = content.section('header')
  const topics = [...new Set(tutorials.map((t) => t.topic || 'More lessons'))]

  return (
    <>
      <PageHeader title={header?.text('heading') ?? 'Free tutorials'} intro={header?.text('intro')} />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-4 py-12 md:px-6 lg:py-16">
        {tutorials.length === 0 ? (
          <p className="rounded-3xl bg-muted px-6 py-12 text-center text-lg text-primary">New lessons are being filmed.</p>
        ) : (
          topics.map((topic) => (
            <section key={topic} aria-labelledby={`topic-${topic}`} className="flex flex-col gap-8">
              <h2 id={`topic-${topic}`} className="font-serif text-3xl text-primary">
                {topic}
              </h2>
              <div className="grid gap-10 md:grid-cols-2">
                {tutorials
                  .filter((t) => (t.topic || 'More lessons') === topic)
                  .map((t) => (
                    <article key={t.id} className="flex flex-col gap-4">
                      <YouTubeEmbed id={t.youtube_id} title={t.title} />
                      <h3 className="font-serif text-2xl text-primary">{t.title}</h3>
                      {t.description ? <p className="leading-relaxed text-muted-foreground">{t.description}</p> : null}
                    </article>
                  ))}
              </div>
            </section>
          ))
        )}
      </div>
    </>
  )
}
