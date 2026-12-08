import { requireAdmin } from "@/lib/auth"
import { AdminHeader, EmptyState, StatusBadge } from '@/components/admin/controls'
import { MessageActions } from '@/components/admin/message-actions'
import { StatusFilter } from '@/components/admin/status-filter'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Messages' }

const FILTERS = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'archived', label: 'Archived' },
]

export default async function MessagesAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const { status } = await searchParams
  const current = status === 'archived' ? 'archived' : 'inbox'
  const supabase = await createClient()
  const { data: messages } = await supabase
    .from('enquiries')
    .select('id, name, email, phone, subject, message, status, created_at')
    .in('status', current === 'archived' ? ['archived'] : ['new', 'read'])
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <>
      <AdminHeader title="Messages" description="Questions sent through the contact form." />
      <StatusFilter base="/admin/messages" current={current} options={FILTERS.map((f) => ({ ...f, value: f.value === 'inbox' ? 'all' : f.value }))} />
      {messages?.length ? (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-border">
              <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col">
                  <span className="font-semibold text-primary">{m.subject || 'No subject'}</span>
                  <span className="text-sm text-muted-foreground">
                    {m.name} · <a href={`mailto:${m.email}`} className="underline">{m.email}</a>
                    {m.phone ? ` · ${m.phone}` : ''} · {formatDate(m.created_at, true)}
                  </span>
                </div>
                <StatusBadge value={m.status} />
              </div>
              <p className="leading-relaxed whitespace-pre-line">{m.message}</p>
              <MessageActions id={m.id} status={m.status} email={m.email} subject={m.subject ?? ''} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No messages here.</EmptyState>
      )}
    </>
  )
}
