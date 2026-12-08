'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteCourse, saveCourse } from '@/lib/actions/admin'
import type { PublishStatus } from '@/lib/types'
import { AdminHeader, Panel, Toggle } from './controls'
import { BackLink, SelectInput, STATUS_OPTIONS, TextArea, TextInput } from './editor-bits'
import { ImageField, type UploadedImage } from './image-upload'

export type CourseForm = {
  id?: string
  title: string
  slug: string
  summary: string
  description: string
  level: string
  language: string
  format: 'online' | 'in_person'
  pace: 'scheduled' | 'self_paced'
  location: string
  duration: string
  materials: string
  syllabus: { title: string; detail?: string }[]
  fee_mvr: number
  seat_limit: number | null
  featured: boolean
  status: PublishStatus
  cover: UploadedImage
}

export function CourseEditor({ initial }: { initial: CourseForm }) {
  const router = useRouter()
  const [f, setF] = useState(initial)
  const [pending, start] = useTransition()
  const set = <K extends keyof CourseForm>(k: K, v: CourseForm[K]) => setF((p) => ({ ...p, [k]: v }))
  const setLesson = (i: number, k: 'title' | 'detail', v: string) => set('syllabus', f.syllabus.map((s, j) => (j === i ? { ...s, [k]: v } : s)))

  function onSave(e: React.FormEvent) {
    e.preventDefault()
    start(async () => {
      const { cover, ...rest } = f
      const res = await saveCourse({ ...rest, cover_image_id: cover.media_id, syllabus: f.syllabus.map((s) => ({ title: s.title, detail: s.detail ?? '' })) })
      if (!res.ok) return void toast.error(res.error)
      toast.success('Course saved')
      if (!f.id) router.replace(`/admin/courses/${res.data.id}`)
      else router.refresh()
    })
  }

  function onDelete() {
    if (!f.id || !confirm(`Delete "${f.title}"?`)) return
    start(async () => {
      const res = await deleteCourse(f.id!)
      if (!res.ok) return void toast.error(res.error)
      router.replace('/admin/courses')
    })
  }

  return (
    <form onSubmit={onSave} className="flex flex-col gap-6">
      <BackLink href="/admin/courses" label="All courses" />
      <AdminHeader title={f.id ? f.title || 'Course' : 'New course'}>
        {f.id ? (
          <Button type="button" variant="ghost" onClick={onDelete} disabled={pending} className="h-11 rounded-full px-5 text-destructive">
            Delete
          </Button>
        ) : null}
        <Button type="submit" disabled={pending} className="h-11 rounded-full px-6">
          {pending ? 'Saving…' : 'Save course'}
        </Button>
      </AdminHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Panel title="About the course">
            <TextInput id="c-title" label="Title" required value={f.title} onChange={(v) => set('title', v)} />
            <TextInput id="c-summary" label="Short summary" value={f.summary} onChange={(v) => set('summary', v)} />
            <TextArea id="c-desc" label="Full description" rows={8} value={f.description} onChange={(v) => set('description', v)} />
            <TextArea id="c-materials" label="What to bring" rows={3} hint="e.g. Your sewing machine, a darning foot, embroidery hoop" value={f.materials} onChange={(v) => set('materials', v)} />
            <ImageField label="Cover photo" value={f.cover} onChange={(v) => set('cover', v)} />
          </Panel>
          <Panel title="What you will learn">
            <ol className="flex flex-col gap-3">
              {f.syllabus.map((s, i) => (
                <li key={i} className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">Lesson {i + 1}</span>
                    <button type="button" onClick={() => set('syllabus', f.syllabus.filter((_, j) => j !== i))} className="flex items-center gap-1 text-sm text-destructive hover:underline">
                      <Trash2 className="size-4" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                  <TextInput id={`l-${i}-t`} label="Lesson title" value={s.title} onChange={(v) => setLesson(i, 'title', v)} />
                  <TextArea id={`l-${i}-d`} label="Details" rows={2} value={s.detail ?? ''} onChange={(v) => setLesson(i, 'detail', v)} />
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => set('syllabus', [...f.syllabus, { title: '', detail: '' }])} className="flex w-fit items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-primary">
              <Plus className="size-4" aria-hidden="true" />
              Add lesson
            </button>
          </Panel>
        </div>
        <Panel title="Settings" className="h-fit">
          <SelectInput id="c-status" label="Visibility" value={f.status} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
          <TextInput id="c-fee" label="Fee (MVR)" type="number" min={0} step="0.01" value={f.fee_mvr} onChange={(v) => set('fee_mvr', Number(v))} />
          <SelectInput id="c-format" label="Format" value={f.format} onChange={(v) => set('format', v)} options={[{ value: 'in_person', label: 'In person' }, { value: 'online', label: 'Online' }]} />
          <SelectInput id="c-pace" label="Schedule" value={f.pace} onChange={(v) => set('pace', v)} options={[{ value: 'scheduled', label: 'Set dates' }, { value: 'self_paced', label: 'Self-paced' }]} />
          <TextInput id="c-seats" label="Seats per class" type="number" min={1} hint="Leave blank for unlimited." value={f.seat_limit ?? ''} onChange={(v) => set('seat_limit', v ? Number(v) : null)} />
          <TextInput id="c-level" label="Level" value={f.level} onChange={(v) => set('level', v)} />
          <TextInput id="c-lang" label="Language" value={f.language} onChange={(v) => set('language', v)} />
          <TextInput id="c-duration" label="Duration" hint="e.g. 4 sessions · 2 hours each" value={f.duration} onChange={(v) => set('duration', v)} />
          <TextInput id="c-loc" label="Location" value={f.location} onChange={(v) => set('location', v)} />
          <TextInput id="c-slug" label="Web address" hint="Leave blank to create from the title." value={f.slug} onChange={(v) => set('slug', v)} />
          <Toggle id="c-featured" label="Feature on home page" checked={f.featured} onChange={(v) => set('featured', v)} />
        </Panel>
      </div>
    </form>
  )
}
