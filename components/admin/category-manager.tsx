'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteCategory, saveCategory } from '@/lib/actions/admin'
import { inputClass } from './controls'

export function CategoryManager({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [pending, start] = useTransition()

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return void toast.error(res.error)
      setName('')
      router.refresh()
    })

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-3 text-sm font-semibold text-primary">
            {c.name}
            <button
              type="button"
              onClick={() => confirm(`Delete "${c.name}"? Products keep their details but lose this category.`) && run(() => deleteCategory(c.id))}
              className="flex size-6 items-center justify-center rounded-full hover:bg-card"
              aria-label={`Delete category ${c.name}`}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
        {!categories.length ? <li className="text-muted-foreground">No categories yet.</li> : null}
      </ul>
      <form
        className="flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) run(() => saveCategory(name))
        }}
      >
        <label htmlFor="new-category" className="sr-only">
          New category name
        </label>
        <input id="new-category" className={inputClass} placeholder="e.g. Cushion covers" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="outline" disabled={pending} className="h-11 rounded-full px-5">
          Add
        </Button>
      </form>
    </div>
  )
}
