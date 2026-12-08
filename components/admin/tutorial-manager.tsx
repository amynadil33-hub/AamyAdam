'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteTutorial, saveTutorial } from '@/lib/actions/admin'
import { EmptyState, Panel, StatusBadge, Toggle } from './controls'
import { TextArea, TextInput } from './editor-bits'

type Tutorial = { id: string; title: string; youtube_id: string; description: string | null; topic: string | null; position: number; featured: boolean; published: boolean }

const blank = { id: undefined as string | undefined, title: '', video: '', description: '', topic: '', position: 0, featured: false, published: true }

export function TutorialManager({ tutorials }: { tutorials: Tutorial[] }) {
  const router = useRouter()
  const [f, setF] = useState(blank)
  const [pending, start] = useTransition()

  function onSave(e: React.FormEvent) {
    e.preventDefault()
    start(async () => {
      const res = await saveTutorial(f)
      if (!res.ok) return void toast.error(res.error)
      toast.success('Tutorial saved')
      setF(blank)
      router.refresh()
    })
  }

  function onDelete(t: Tutorial) {
    if (!confirm(`Remove "${t.title}" from the site?`)) return
    start(async () => {
      const res = await deleteTutorial(t.id)
      if (!res.ok) return void toast.error(res.error)
      router.refresh()
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      {tutorials.length ? (
        <ul className="grid h-fit gap-3 sm:grid-cols-2">
          {tutorials.map((t) => (
            <li key={t.id} className="flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-border">
              <img src={`https://i.ytimg.com/vi/${t.youtube_id}/hqdefault.jpg`} alt="" className="aspect-video w-full object-cover" />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <span className="font-semibold text-primary">{t.title}</span>
                <span className="flex flex-wrap gap-1.5">
                  <StatusBadge value={t.published ? 'published' : 'draft'} />
                  {t.featured ? <StatusBadge value="featured" /> : null}
                  {t.topic ? <StatusBadge value={t.topic} /> : null}
                </span>
                <div className="mt-auto flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() =>
                      setF({ id: t.id, title: t.title, video: `https://www.youtube.com/watch?v=${t.youtube_id}`, description: t.description ?? '', topic: t.topic ?? '', position: t.position, featured: t.featured, published: t.published })
                    }
                  >
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="rounded-full text-destructive" disabled={pending} onClick={() => onDelete(t)}>
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No tutorials yet.</EmptyState>
      )}
      <Panel title={f.id ? 'Edit tutorial' : 'Add a tutorial'} className="h-fit lg:sticky lg:top-6">
        <form onSubmit={onSave} className="flex flex-col gap-4">
          <TextInput id="t-video" label="YouTube link" required hint="Paste the link from the Share button." value={f.video} onChange={(v) => setF({ ...f, video: v })} />
          <TextInput id="t-title" label="Title" required value={f.title} onChange={(v) => setF({ ...f, title: v })} />
          <TextInput id="t-topic" label="Topic" hint="e.g. Flowers, Leaves, Borders" value={f.topic} onChange={(v) => setF({ ...f, topic: v })} />
          <TextArea id="t-desc" label="Description" rows={3} value={f.description} onChange={(v) => setF({ ...f, description: v })} />
          <TextInput id="t-pos" label="Order" type="number" min={0} hint="Lower numbers show first." value={f.position} onChange={(v) => setF({ ...f, position: Number(v) })} />
          <Toggle id="t-pub" label="Show on the site" checked={f.published} onChange={(v) => setF({ ...f, published: v })} />
          <Toggle id="t-feat" label="Feature on home page" checked={f.featured} onChange={(v) => setF({ ...f, featured: v })} />
          <div className="flex gap-2">
            <Button type="submit" disabled={pending} className="h-11 rounded-full px-6">
              {f.id ? 'Update' : 'Add tutorial'}
            </Button>
            {f.id ? (
              <Button type="button" variant="ghost" className="h-11 rounded-full" onClick={() => setF(blank)}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </Panel>
    </div>
  )
}
