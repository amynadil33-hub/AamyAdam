'use client'

import { useId, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { registerMedia } from '@/lib/actions/admin'
import { createClient } from '@/lib/supabase/client'
import { inputClass } from './controls'

export type UploadedImage = { url: string; alt: string; media_id: string | null }

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' }
const MAX = 8 * 1024 * 1024

export async function uploadImage(file: File, alt: string): Promise<UploadedImage> {
  const ext = TYPES[file.type]
  if (!ext) throw new Error('Use a JPG, PNG, WebP, AVIF or GIF image.')
  if (file.size > MAX) throw new Error('Images must be smaller than 8 MB.')
  const path = `uploads/${crypto.randomUUID()}.${ext}`
  const { error } = await createClient().storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (error) throw new Error('Upload failed. Please try again.')
  const res = await registerMedia({ path, alt, fileName: file.name, mime: file.type, size: file.size })
  if (!res.ok) throw new Error(res.error)
  return { url: res.data.url, alt, media_id: res.data.id }
}

export function ImageField({
  label,
  value,
  onChange,
  aspect = 'aspect-[4/3]',
}: {
  label: string
  value: UploadedImage
  onChange: (v: UploadedImage) => void
  aspect?: string
}) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      onChange(await uploadImage(file, value.alt || file.name.replace(/\.[^.]+$/, '').replaceAll(/[-_]/g, ' ')))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-sm font-semibold text-primary">{label}</legend>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className={`relative w-full shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border sm:w-48 ${aspect}`}>
          {value.url ? (
            <>
              <img src={value.url} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({ url: '', alt: value.alt, media_id: null })}
                className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-card/90 text-primary"
                aria-label="Remove image"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="flex size-full items-center justify-center text-sm text-muted-foreground">No image</span>
          )}
        </div>
        <div className="flex w-full flex-col gap-3">
          <label
            htmlFor={`${id}-file`}
            className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-primary hover:bg-secondary/80"
          >
            <ImagePlus className="size-4" aria-hidden="true" />
            {busy ? 'Uploading…' : value.url ? 'Replace image' : 'Upload image'}
          </label>
          <input id={`${id}-file`} type="file" accept={Object.keys(TYPES).join(',')} className="sr-only" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-alt`} className="text-sm font-semibold text-primary">
              Description for screen readers
            </label>
            <input
              id={`${id}-alt`}
              className={inputClass}
              value={value.alt}
              placeholder="e.g. Pink hibiscus stitched in a wooden hoop"
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </fieldset>
  )
}
