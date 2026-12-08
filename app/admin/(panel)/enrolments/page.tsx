import { requireAdmin } from "@/lib/auth"
import { AdminHeader, EmptyState, StatusBadge } from '@/components/admin/controls'
import { RecordEditor } from '@/components/admin/record-editor'
import { PAYMENT_FILTERS, StatusFilter, paymentFilter } from '@/components/admin/status-filter'
import { formatDate, formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Enrolments' }

export default async function EnrolmentsAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const { status } = await searchParams
  const current = PAYMENT_FILTERS.some((f) => f.value === status) ? status! : 'open'
  const filter = paymentFilter(current)
  const supabase = await createClient()
  let q = supabase
    .from('enrolments')
    .select('id, reference, course_title, learner_name, email, phone, notes, fee_mvr, payment_status, status, payment_slip_path, admin_notes, created_at, course_sessions(starts_at)')
    .order('created_at', { ascending: false })
    .limit(100)
  if (filter) q = q.in('payment_status', filter)
  const { data: rows } = await q

  return (
    <>
      <AdminHeader title="Enrolments" description="Confirm a place once the class fee has arrived." />
      <StatusFilter base="/admin/enrolments" current={current} options={PAYMENT_FILTERS} />
      {rows?.length ? (
        <ul className="flex flex-col gap-3">
          {rows.map((e) => {
            const session = (Array.isArray(e.course_sessions) ? e.course_sessions[0] : e.course_sessions) as { starts_at: string } | null
            return (
              <li key={e.id}>
                <details className="rounded-2xl bg-card ring-1 ring-border">
                  <summary className="flex cursor-pointer list-none flex-col gap-2 p-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-col">
                      <span className="font-semibold text-primary">
                        {e.learner_name} · {e.course_title}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {e.reference} · {session ? `Class ${formatDate(session.starts_at, true)}` : 'Self-paced'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatMVR(e.fee_mvr)}</span>
                      <StatusBadge value={e.payment_status} />
                      <StatusBadge value={e.status} />
                    </div>
                  </summary>
                  <div className="grid gap-6 border-t border-border p-5 lg:grid-cols-2">
                    <dl className="grid h-fit grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
                      <dt className="text-muted-foreground">Email</dt>
                      <dd><a href={`mailto:${e.email}`} className="underline">{e.email}</a></dd>
                      <dt className="text-muted-foreground">Phone</dt>
                      <dd><a href={`tel:${e.phone}`} className="underline">{e.phone}</a></dd>
                      <dt className="text-muted-foreground">Booked</dt>
                      <dd>{formatDate(e.created_at, true)}</dd>
                      {e.notes ? (
                        <>
                          <dt className="text-muted-foreground">Note</dt>
                          <dd className="whitespace-pre-line">{e.notes}</dd>
                        </>
                      ) : null}
                    </dl>
                    <RecordEditor kind="enrolments" id={e.id} hasSlip={Boolean(e.payment_slip_path)} payment={e.payment_status} second={e.status} notes={e.admin_notes ?? ''} />
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState>No enrolments here.</EmptyState>
      )}
    </>
  )
}
