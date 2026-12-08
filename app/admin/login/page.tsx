import type { Metadata } from 'next'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/admin/login-form'
import { getAdmin } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/env'

export const metadata: Metadata = { title: 'Studio sign in', robots: { index: false, follow: false } }

export default async function LoginPage() {
  if (await getAdmin()) redirect('/admin')
  return (
    <main className="flex min-h-dvh items-center justify-center bg-secondary px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-8 rounded-3xl bg-card p-8 shadow-sm ring-1 ring-border md:p-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image src="/images/aamyadam-logo.png" alt="Aamyadam" width={180} height={60} className="h-12 w-auto" />
          <h1 className="font-serif text-3xl text-primary">Studio sign in</h1>
          <p className="text-muted-foreground">Edit pages, manage the shop, courses and orders.</p>
        </div>
        {isSupabaseConfigured ? (
          <LoginForm />
        ) : (
          <p className="rounded-xl bg-muted px-4 py-3 text-primary">
            The database is not connected yet. Add the Supabase environment variables, run the migrations, then come back to sign in.
          </p>
        )}
      </div>
    </main>
  )
}
