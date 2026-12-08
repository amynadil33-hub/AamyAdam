import { requireAdmin } from "@/lib/auth"
import { AdminHeader } from '@/components/admin/controls'
import { TutorialManager } from '@/components/admin/tutorial-manager'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Tutorials' }

export default async function TutorialsAdmin() {
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('tutorials').select('id, title, youtube_id, description, topic, position, featured, published').order('position').order('created_at')
  return (
    <>
      <AdminHeader title="Tutorials" description="Free YouTube lessons. Paste a link and it appears on the Tutorials page once published." />
      <TutorialManager tutorials={data ?? []} />
    </>
  )
}
