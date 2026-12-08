'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ImagePlus, X } from 'lucide-react'
import { Labeled, inputClass } from './controls'
import { uploadImage, type UploadedImage } from './image-upload'

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </Link>
  )
}

export function TextInput({ id, label, value, onChange, hint, type = 'text', required, min, step }: {
  id: string; label: string; value: string | number; onChange: (v: string) => void; hint?: string; type?: string; required?: boolean; min?: number; step?: string
}) {
  return (
    <Labeled label={label} htmlFor={id} hint={hint}>
      <input id={id} type={type} required={required} min={min} step={step} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />
    </Labeled>
  )
}

export function TextArea({ id, label, value, onChange, rows = 5, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return (
    <Labeled label={label} htmlFor={id} hint={hint}>
      <textarea id={id} rows={rows} className={`${inputClass} leading-relaxed`} value={value} onChange={(e) => onChange(e.target.value)} />
    </Labeled>
  )
}

export function SelectInput<T extends string>({ id, label, value, onChange, options }: {
  id: string; label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]
}) {
  return (
    <Labeled label={label} htmlFor={id}>
      <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Labeled>
  )
}

export const STATUS_OPTIONS = [
  { value: 'draft' as const, label: 'Draft (hidden)' },
  { value: 'published' as const, label: 'Published (visible)' },
  { value: 'archived' as const, label: 'Archived' },
]

export function GalleryField({ value, onChange }: { value: UploadedImage[]; onChange: (v: UploadedImage[]) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    setError(null)
    const added: UploadedImage[] = []
    try {
      for (const f of Array.from(files).slice(0, 12 - value.length)) added.push(await uploadImage(f, f.name.replace(/\.[^.]+$/, '').replaceAll(/[-_]/g, ' ')))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      onChange([...value, ...added])
      setBusy(false)
    }
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-sm font-semibold text-primary">More photos</legend>
      <ul className="flex flex-wrap gap-3">
        {value.map((img, i) => (
          <li key={img.media_id ?? i} className="relative size-24 overflow-hidden rounded-xl bg-muted ring-1 ring-border">
            <img src={img.url} alt={img.alt} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-card/90 text-primary"
              aria-label={`Remove photo ${i + 1}`}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
        {value.length < 12 ? (
          <li>
            <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-sm font-semibold text-primary hover:bg-muted">
              <ImagePlus className="size-5" aria-hidden="true" />
              {busy ? 'Uploading…' : 'Add'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" disabled={busy} onChange={(e) => onFiles(e.target.files)} />
            </label>
          </li>
        ) : null}
      </ul>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </fieldset>
  )
}
