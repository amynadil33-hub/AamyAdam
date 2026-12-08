'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { runSocialSync, updateSocialAccount, updateSocialPost } from '@/lib/actions/admin'
import { cn } from '@/lib/utils'
import { Toggle } from './controls'
import { TextInput } from './editor-bits'

export function SyncButton() {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      type="button"
      disabled={pending}
      className="h-11 rounded-full px-5"
      onClick={() =>
        start(async () => {
          const res = await runSocialSync()
          if (!res.ok) return void toast.error(res.error)
          toast.success(`Sync ${res.data.status}`)
          router.refresh()
        })
      }
    >
      <RefreshCw className={cn(pending && 'animate-spin')} aria-hidden="true" />
      {pending ? 'Syncing…' : 'Sync now'}
    </Button>
  )
}

type Account = { platform: string; display_name: string | null; profile_url: string | null; enabled: boolean }

export function SocialAccountForm({ account }: { account: Account }) {
  const router = useRouter()
  const [f, setF] = useState({ enabled: account.enabled, display_name: account.display_name ?? '', profile_url: account.profile_url ?? '' })
  const [pending, start] = useTransition()
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const res = await updateSocialAccount({ platform: account.platform, ...f })
          if (!res.ok) return void toast.error(res.error)
          toast.success('Saved')
          router.refresh()
        })
      }}
    >
      <Toggle id={`${account.platform}-on`} label="Import posts" checked={f.enabled} onChange={(v) => setF({ ...f, enabled: v })} />
      <TextInput id={`${account.platform}-name`} label="Display name" value={f.display_name} onChange={(v) => setF({ ...f, display_name: v })} />
      <TextInput id={`${account.platform}-url`} label="Profile link" type="url" value={f.profile_url} onChange={(v) => setF({ ...f, profile_url: v })} />
      <Button type="submit" variant="outline" size="sm" disabled={pending} className="w-fit rounded-full px-4">
        Save
      </Button>
    </form>
  )
}

export function SocialPostToggles({ id, hidden, pinned, showOnHome }: { id: string; hidden: boolean; pinned: boolean; showOnHome: boolean }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const flip = (patch: { hidden?: boolean; pinned?: boolean; show_on_home?: boolean }) =>
    start(async () => {
      const res = await updateSocialPost(id, patch)
      if (!res.ok) return void toast.error(res.error)
      router.refresh()
    })
  const chip = (on: boolean) => cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-primary')
  return (
    <div className="flex flex-wrap gap-1.5" aria-busy={pending}>
      <button type="button" aria-pressed={pinned} disabled={pending} className={chip(pinned)} onClick={() => flip({ pinned: !pinned })}>
        Pinned
      </button>
      <button type="button" aria-pressed={showOnHome} disabled={pending} className={chip(showOnHome)} onClick={() => flip({ show_on_home: !showOnHome })}>
        Home
      </button>
      <button type="button" aria-pressed={hidden} disabled={pending} className={chip(hidden)} onClick={() => flip({ hidden: !hidden })}>
        Hidden
      </button>
    </div>
  )
}
