'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { createEnrolment } from '@/lib/actions/public'
import { Field, FormError } from './form-field'

export type SessionOption = { id: string; label: string; seatsLeft: number | null }

export function EnrolForm({ courseId, sessions }: { courseId: string; sessions: SessionOption[] }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const firstOpen = sessions.find((s) => s.seatsLeft !== 0)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    start(async () => {
      setError(null)
      const res = await createEnrolment({
        course_id: courseId,
        session_id: sessions.length > 0 ? String(fd.get('session') || '') || null : null,
        name: String(fd.get('name') ?? ''),
        email: String(fd.get('email') ?? ''),
        phone: String(fd.get('phone') ?? ''),
        notes: String(fd.get('notes') ?? ''),
      })
      if (!res.ok) {
        setError(res.error)
        setFields(res.fields ?? {})
        return
      }
      router.push(`/confirmation/enrolments/${encodeURIComponent(res.data.reference)}?token=${res.data.token}`)
    })
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {sessions.length > 0 ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-primary">Choose a class date</legend>
          {sessions.map((s) => {
            const full = s.seatsLeft === 0
            return (
              <label
                key={s.id}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 has-checked:border-primary has-checked:bg-secondary/60 has-disabled:cursor-not-allowed has-disabled:opacity-50"
              >
                <span className="flex items-center gap-3">
                  <input type="radio" name="session" value={s.id} defaultChecked={s.id === firstOpen?.id} disabled={full} className="size-4 accent-primary" />
                  <span>{s.label}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {full ? 'Full' : s.seatsLeft != null ? `${s.seatsLeft} seats left` : ''}
                </span>
              </label>
            )
          })}
          {fields.session_id ? <p className="text-sm text-destructive">{fields.session_id}</p> : null}
        </fieldset>
      ) : null}
      <Field label="Your name" name="name" required autoComplete="name" error={fields.name} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
      <Field label="Phone or WhatsApp" name="phone" type="tel" required autoComplete="tel" placeholder="+960 7xx xxxx" error={fields.phone} />
      <Field label="Anything Aamy should know?" name="notes" multiline rows={3} hint="Your machine model, experience, or questions." />
      <FormError message={error} />
      <Button type="submit" disabled={pending} className="h-12 rounded-full text-base">
        {pending ? 'Saving your seat…' : 'Reserve my seat'}
      </Button>
      <p className="text-sm text-muted-foreground">You will get bank transfer details on the next page.</p>
    </form>
  )
}
