'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteSession, saveSession } from '@/lib/actions/admin'
import { formatDate } from '@/lib/format'
import { Panel, StatusBadge } from './controls'
import { SelectInput, TextInput } from './editor-bits'

type Session = { id: string; starts_at: string; ends_at: string | null; location: string | null; seat_limit: number | null; notes: string | null; status: string }

/** datetime-local works in the admin's own timezone; convert to/from ISO with offset. */
const toLocal = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const toIso = (local: string) => (local ? new Date(local).toISOString() : null)

export function SessionManager({ courseId, defaultLocation, sessions, booked }: { courseId: string; defaultLocation: string; sessions: Session[]; booked: Record<string, number> }) {
  const router = useRouter()
  const blank = { id: undefined as string | undefined, starts: '', ends: '', location: defaultLocation, seats: '', notes: '', status: 'open' as 'open' | 'closed' | 'cancelled' }
  const [f, setF] = useState(blank)
  const [pending, start] = useTransition()

  function edit(s: Session) {
    setF({ id: s.id, starts: toLocal(s.starts_at), ends: toLocal(s.ends_at), location: s.location ?? '', seats: s.seat_limit ? String(s.seat_limit) : '', notes: s.notes ?? '', status: s.status as 'open' })
  }

  function onSave(e: React.FormEvent) {
    e.preventDefault()
    start(async () => {
      const res = await saveSession({
        id: f.id, course_id: courseId, starts_at: toIso(f.starts), ends_at: toIso(f.ends), location: f.location,
        seat_limit: f.seats ? Number(f.seats) : null, notes: f.notes, status: f.status,
      })
      if (!res.ok) return void toast.error(res.error)
      toast.success('Class date saved')
      setF(blank)
      router.refresh()
    })
  }

  function onDelete(id: string) {
    if (!confirm('Delete this class date?')) return
    start(async () => {
      const res = await deleteSession(id)
      if (!res.ok) return void toast.error(res.error)
      router.refresh()
    })
  }

  return (
    <Panel title="Class dates">
      <ul className="flex flex-col divide-y divide-border">
        {sessions.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col">
              <span className="font-semibold">{formatDate(s.starts_at, true)}</span>
              <span className="text-sm text-muted-foreground">
                {s.location || 'No location'} · {booked[s.id] ?? 0}
                {s.seat_limit ? ` of ${s.seat_limit}` : ''} booked
              </span>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge value={s.status} />
              <Button type="button" variant="outline" size="sm" onClick={() => edit(s)} className="rounded-full">
                Edit
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(s.id)} disabled={pending} className="rounded-full text-destructive">
                Delete
              </Button>
            </div>
          </li>
        ))}
        {!sessions.length ? <li className="py-3 text-muted-foreground">No dates yet. Add one below so learners can book.</li> : null}
      </ul>
      <form onSubmit={onSave} className="grid gap-4 rounded-xl bg-muted/60 p-4 md:grid-cols-2">
        <h3 className="font-semibold text-primary md:col-span-2">{f.id ? 'Edit class date' : 'Add a class date'}</h3>
        <TextInput id="s-start" label="Starts" type="datetime-local" required value={f.starts} onChange={(v) => setF({ ...f, starts: v })} />
        <TextInput id="s-end" label="Ends" type="datetime-local" value={f.ends} onChange={(v) => setF({ ...f, ends: v })} />
        <TextInput id="s-loc" label="Location" value={f.location} onChange={(v) => setF({ ...f, location: v })} />
        <TextInput id="s-seats" label="Seats" type="number" min={1} hint="Blank uses the course setting." value={f.seats} onChange={(v) => setF({ ...f, seats: v })} />
        <TextInput id="s-notes" label="Notes" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} />
        <SelectInput id="s-status" label="Booking" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'cancelled', label: 'Cancelled' }]} />
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" disabled={pending} className="h-11 rounded-full px-6">
            {f.id ? 'Update date' : 'Add date'}
          </Button>
          {f.id ? (
            <Button type="button" variant="ghost" onClick={() => setF(blank)} className="h-11 rounded-full">
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </Panel>
  )
}
