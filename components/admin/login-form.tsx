'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Field, FormError } from '@/components/site/form-field'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

export function LoginForm() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)
    const { error: authError } = await createClient().auth.signInWithPassword({
      email: String(fd.get('email') ?? '').trim(),
      password: String(fd.get('password') ?? ''),
    })
    setBusy(false)
    if (authError) {
      if (authError.status === 429) return setError('Too many attempts. Please wait a few minutes and try again.')
      if (authError.code === 'email_not_confirmed') return setError('Please confirm your email address first.')
      if (authError.code === 'invalid_credentials') return setError('Invalid email or password.')
      return setError('Sign in failed unexpectedly. Please try again.')
    }
    router.replace('/admin')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field label="Password" name="password" type="password" required autoComplete="current-password" />
      <FormError message={error} />
      <Button type="submit" disabled={busy} className="h-12 rounded-full text-base">
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
