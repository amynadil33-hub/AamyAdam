'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { deleteEnquiry, updateEnquiry } from '@/lib/actions/admin'
import { cn } from '@/lib/utils'

export function MessageActions({ id, status, email, subject }: { id: string; status: string; email: string; subject: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return void toast.error(res.error)
      router.refresh()
    })

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${subject || 'Your message to Aamyadam'}`)}`}
        onClick={() => status === 'new' && run(() => updateEnquiry(id, 'read'))}
        className={cn(buttonVariants({ size: 'sm' }), 'rounded-full px-4')}
      >
        Reply by email
      </a>
      {status === 'new' ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateEnquiry(id, 'read'))} className="rounded-full">
          Mark read
        </Button>
      ) : null}
      <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateEnquiry(id, status === 'archived' ? 'read' : 'archived'))} className="rounded-full">
        {status === 'archived' ? 'Move to inbox' : 'Archive'}
      </Button>
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => confirm('Delete this message?') && run(() => deleteEnquiry(id))} className="rounded-full text-destructive">
        Delete
      </Button>
    </div>
  )
}
