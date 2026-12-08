import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { isSupabaseConfigured } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'

export type AdminSession = { userId: string; email: string; role: string }

/** Returns the signed-in admin, or null. Never trusts client input. */
export const getAdmin = cache(async (): Promise<AdminSession | null> => {
  if (!isSupabaseConfigured) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('admin_users').select('role').eq('user_id', user.id).maybeSingle()
  if (!data) return null
  return { userId: user.id, email: user.email ?? '', role: data.role }
})

/** Use at the top of every admin server action and admin page. */
export async function requireAdmin() {
  const admin = await getAdmin()
  if (!admin) redirect('/admin/login')
  return admin
}
