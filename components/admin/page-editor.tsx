'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Eye, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { publishPage, reorderSections, saveSection, setPreview } from '@/lib/actions/admin'
import type { ResolvedSection } from '@/lib/content/get'
import { getSectionDef, type FieldDef, type ImageValue, type LinkValue, type ListItem } from '@/lib/content/schema'
import { AdminHeader, Labeled, Toggle, inputClass } from './controls'
import { ImageField } from './image-upload'

type Props = { pageKey: string; label: string; path: string | null; initial: ResolvedSection[] }

export function PageEditor({ pageKey, label, path, initial }: Props) {
  const [sections, setSections] = useState(initial)
  const [open, setOpen] = useState<string | null>(initial[0]?.key ?? null)
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [pending, start] = useTransition()

  function patch(key: string, next: Partial<ResolvedSection>) {
    setSections((s) => s.map((sec) => (sec.key === key ? { ...sec, ...next } : sec)))
    setDirty((d) => new Set(d).add(key))
  }

  function save(sec: ResolvedSection) {
    start(async () => {
      const res = await saveSection({ page: pageKey, section: sec.key, visible: sec.visible, content: sec.content })
      if (!res.ok) return void toast.error(res.error)
      setDirty((d) => {
        const n = new Set(d)
        n.delete(sec.key)
        return n
      })
      toast.success('Draft saved')
    })
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= sections.length) return
    const next = [...sections]
    ;[next[index], next[target]] = [next[target], next[index]]
    setSections(next)
    start(async () => {
      const res = await reorderSections(pageKey, next.map((s) => s.key))
      if (!res.ok) toast.error(res.error)
    })
  }

  function publish() {
    if (dirty.size && !confirm('Some sections have unsaved changes that will not be published. Publish anyway?')) return
    start(async () => {
      const res = await publishPage(pageKey)
      if (res.ok) toast.success(`${label} is live`)
      else toast.error(res.error)
    })
  }

  return (
    <>
      <Link href="/admin/pages" className="flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All pages
      </Link>
      <AdminHeader title={label} description="Save each section as a draft. Visitors only see changes after you publish.">
        {path ? (
          <form action={setPreview.bind(null, true, path)}>
            <Button type="submit" variant="outline" className="h-11 rounded-full px-5">
              <Eye aria-hidden="true" />
              Preview drafts
            </Button>
          </form>
        ) : null}
        <Button type="button" onClick={publish} disabled={pending} className="h-11 rounded-full px-6">
          Publish page
        </Button>
      </AdminHeader>

      <ol className="flex flex-col gap-3">
        {sections.map((sec, i) => {
          const def = getSectionDef(pageKey, sec.key)
          if (!def) return null
          const expanded = open === sec.key
          return (
            <li key={sec.key} className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
              <div className="flex items-center gap-2 p-3 md:p-4">
                <div className="flex flex-col">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0 || pending} className="rounded p-1 text-primary disabled:opacity-30" aria-label={`Move ${def.label} up`}>
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1 || pending} className="rounded p-1 text-primary disabled:opacity-30" aria-label={`Move ${def.label} down`}>
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : sec.key)}
                  aria-expanded={expanded}
                  aria-controls={`section-${sec.key}`}
                  className="flex flex-1 items-center justify-between gap-3 text-left"
                >
                  <span className="flex flex-col">
                    <span className="flex items-center gap-2 font-serif text-xl text-primary">
                      {def.label}
                      {dirty.has(sec.key) ? <span className="rounded-full bg-gold/25 px-2 py-0.5 font-sans text-xs font-semibold">Unsaved</span> : null}
                      {!sec.visible ? <span className="rounded-full bg-muted px-2 py-0.5 font-sans text-xs font-semibold text-muted-foreground">Hidden</span> : null}
                    </span>
                    <span className="text-sm text-muted-foreground">{def.description}</span>
                  </span>
                  <ChevronDown className={`size-5 shrink-0 text-primary transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </div>
              {expanded ? (
                <div id={`section-${sec.key}`} className="flex flex-col gap-6 border-t border-border p-4 md:p-6">
                  <Toggle id={`${sec.key}-visible`} label="Show this section on the page" checked={sec.visible} onChange={(v) => patch(sec.key, { visible: v })} />
                  {def.fields.map((f) => (
                    <FieldEditor
                      key={f.key}
                      id={`${sec.key}-${f.key}`}
                      field={f}
                      value={sec.content[f.key]}
                      onChange={(v) => patch(sec.key, { content: { ...sec.content, [f.key]: v } })}
                    />
                  ))}
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => save(sec)} disabled={pending} className="h-11 rounded-full px-6">
                      Save draft
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function FieldEditor({ id, field, value, onChange }: { id: string; field: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.type) {
    case 'text':
      return (
        <Labeled label={field.label} htmlFor={id} hint={field.help}>
          <input id={id} className={inputClass} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
        </Labeled>
      )
    case 'textarea':
      return (
        <Labeled label={field.label} htmlFor={id} hint={field.help}>
          <textarea id={id} rows={5} className={`${inputClass} leading-relaxed`} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
        </Labeled>
      )
    case 'toggle':
      return <Toggle id={id} label={field.label} checked={value === true} onChange={onChange} />
    case 'image': {
      const img = (value ?? { url: '', alt: '' }) as ImageValue
      return <ImageField label={field.label} value={{ url: img.url ?? '', alt: img.alt ?? '', media_id: img.media_id ?? null }} onChange={onChange} />
    }
    case 'link': {
      const l = (value ?? { label: '', href: '' }) as LinkValue
      return (
        <fieldset className="grid gap-4 md:grid-cols-2">
          <legend className="mb-1.5 text-sm font-semibold text-primary">{field.label}</legend>
          <Labeled label="Button text" htmlFor={`${id}-label`}>
            <input id={`${id}-label`} className={inputClass} value={l.label} onChange={(e) => onChange({ ...l, label: e.target.value })} />
          </Labeled>
          <Labeled label="Goes to" htmlFor={`${id}-href`} hint="A page like /courses, or a full https:// link">
            <input id={`${id}-href`} className={inputClass} value={l.href} onChange={(e) => onChange({ ...l, href: e.target.value })} />
          </Labeled>
        </fieldset>
      )
    }
    case 'list': {
      const items = (Array.isArray(value) ? value : []) as ListItem[]
      const subs = field.itemFields ?? []
      const set = (i: number, k: string, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)))
      return (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1.5 text-sm font-semibold text-primary">{field.label}</legend>
          {field.help ? <p className="text-sm text-muted-foreground">{field.help}</p> : null}
          {items.map((it, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-primary">Item {i + 1}</span>
                <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="flex items-center gap-1 text-sm text-destructive hover:underline">
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove
                </button>
              </div>
              {subs.map((s) => (
                <Labeled key={s.key} label={s.label} htmlFor={`${id}-${i}-${s.key}`}>
                  {s.type === 'textarea' ? (
                    <textarea id={`${id}-${i}-${s.key}`} rows={3} className={inputClass} value={it[s.key] ?? ''} onChange={(e) => set(i, s.key, e.target.value)} />
                  ) : (
                    <input id={`${id}-${i}-${s.key}`} className={inputClass} value={it[s.key] ?? ''} onChange={(e) => set(i, s.key, e.target.value)} />
                  )}
                </Labeled>
              ))}
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange([...items, Object.fromEntries(subs.map((s) => [s.key, '']))])}
            className="flex w-fit items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-primary"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add item
          </button>
        </fieldset>
      )
    }
  }
}
