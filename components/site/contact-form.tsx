'use client'

import { useState, useTransition } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { submitEnquiry } from '@/lib/actions/public'
import { Field, FormError } from './form-field'

export function ContactForm({ submitLabel, success }: { submitLabel: string; success: string }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-10 text-center">
        <CheckCircle2 className="size-10 text-primary" aria-hidden="true" />
        <p className="max-w-md font-serif text-2xl text-primary">{success}</p>
      </div>
    )
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    start(async () => {
      setError(null)
      const res = await submitEnquiry(Object.fromEntries(fd.entries()))
      if (!res.ok) {
        setError(res.error)
        setFields(res.fields ?? {})
        return
      }
      setSent(true)
    })
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2" noValidate>
      <Field label="Your name" name="name" required autoComplete="name" error={fields.name} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
      <Field label="Phone or WhatsApp" name="phone" type="tel" autoComplete="tel" error={fields.phone} />
      <Field label="Subject" name="subject" placeholder="Classes, commission, an order…" error={fields.subject} />
      <Field label="Message" name="message" multiline required className="md:col-span-2" error={fields.message} />
      <div aria-hidden="true" className="hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-col gap-4 md:col-span-2">
        <FormError message={error} />
        <Button type="submit" disabled={pending} className="h-12 self-start rounded-full px-8 text-base">
          {pending ? 'Sending…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
