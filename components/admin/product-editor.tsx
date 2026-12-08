'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteProduct, saveProduct } from '@/lib/actions/admin'
import type { PublishStatus } from '@/lib/types'
import { AdminHeader, Panel, Toggle } from './controls'
import { BackLink, GalleryField, SelectInput, STATUS_OPTIONS, TextArea, TextInput } from './editor-bits'
import { ImageField, type UploadedImage } from './image-upload'

export type ProductForm = {
  id?: string
  name: string
  slug: string
  summary: string
  description: string
  category_id: string | null
  price_mvr: number
  stock: number
  is_physical: boolean
  featured: boolean
  status: PublishStatus
  cover: UploadedImage
  gallery: UploadedImage[]
}

export function ProductEditor({ initial, categories }: { initial: ProductForm; categories: { id: string; name: string }[] }) {
  const router = useRouter()
  const [f, setF] = useState(initial)
  const [pending, start] = useTransition()
  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setF((p) => ({ ...p, [k]: v }))

  function onSave(e: React.FormEvent) {
    e.preventDefault()
    start(async () => {
      const { cover, gallery, ...rest } = f
      const res = await saveProduct({ ...rest, cover_image_id: cover.media_id, gallery: gallery.map((g) => g.media_id).filter(Boolean) })
      if (!res.ok) return void toast.error(res.error)
      toast.success('Product saved')
      if (!f.id) router.replace(`/admin/products/${res.data.id}`)
      else router.refresh()
    })
  }

  function onDelete() {
    if (!f.id || !confirm(`Delete "${f.name}"? Past orders keep their record of it.`)) return
    start(async () => {
      const res = await deleteProduct(f.id!)
      if (!res.ok) return void toast.error(res.error)
      router.replace('/admin/products')
    })
  }

  return (
    <form onSubmit={onSave} className="flex flex-col gap-6">
      <BackLink href="/admin/products" label="All products" />
      <AdminHeader title={f.id ? f.name || 'Product' : 'New product'}>
        {f.id ? (
          <Button type="button" variant="ghost" onClick={onDelete} disabled={pending} className="h-11 rounded-full px-5 text-destructive">
            Delete
          </Button>
        ) : null}
        <Button type="submit" disabled={pending} className="h-11 rounded-full px-6">
          {pending ? 'Saving…' : 'Save product'}
        </Button>
      </AdminHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Panel title="Details">
            <TextInput id="p-name" label="Name" required value={f.name} onChange={(v) => set('name', v)} />
            <TextInput id="p-summary" label="Short summary" hint="One line shown on shop cards." value={f.summary} onChange={(v) => set('summary', v)} />
            <TextArea id="p-desc" label="Full description" rows={8} value={f.description} onChange={(v) => set('description', v)} />
            <TextInput id="p-slug" label="Web address" hint="Leave blank to create one from the name." value={f.slug} onChange={(v) => set('slug', v)} />
          </Panel>
          <Panel title="Photos">
            <ImageField label="Main photo" value={f.cover} onChange={(v) => set('cover', v)} aspect="aspect-square" />
            <GalleryField value={f.gallery} onChange={(v) => set('gallery', v)} />
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="Selling">
            <SelectInput id="p-status" label="Visibility" value={f.status} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
            <TextInput id="p-price" label="Price (MVR)" type="number" min={0} step="0.01" value={f.price_mvr} onChange={(v) => set('price_mvr', Number(v))} />
            <TextInput id="p-stock" label="In stock" type="number" min={0} step="1" value={f.stock} onChange={(v) => set('stock', Number(v))} />
            <SelectInput
              id="p-cat"
              label="Category"
              value={f.category_id ?? ''}
              onChange={(v) => set('category_id', v || null)}
              options={[{ value: '', label: 'No category' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <Toggle id="p-physical" label="Needs delivery" checked={f.is_physical} onChange={(v) => set('is_physical', v)} />
            <Toggle id="p-featured" label="Feature on home page" checked={f.featured} onChange={(v) => set('featured', v)} />
          </Panel>
        </div>
      </div>
    </form>
  )
}
