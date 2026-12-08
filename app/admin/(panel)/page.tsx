import { requireAdmin } from "@/lib/auth"
import Link from 'next/link'
import { AdminHeader, Panel, StatusBadge } from '@/components/admin/controls'
import { formatDate, formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Overview' }

export default async function AdminHome() {
  await requireAdmin()
  const supabase = await createClient()
  const count = (table: string, col: string, values: string[]) =>
    supabase.from(table).select('id', { count: 'exact', head: true }).in(col, values)

  const [orders, enrol, messages, recentOrders, recentEnrol, payment] = await Promise.all([
    count('orders', 'payment_status', ['awaiting_payment', 'slip_submitted']),
    count('enrolments', 'payment_status', ['awaiting_payment', 'slip_submitted']),
    count('enquiries', 'status', ['new']),
    supabase.from('orders').select('id, reference, customer_name, total_mvr, payment_status, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('enrolments').select('id, reference, learner_name, course_title, payment_status, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.rpc('payments_configured'),
  ])

  const tiles = [
    { label: 'Orders waiting on payment', value: orders.count ?? 0, href: '/admin/orders' },
    { label: 'Enrolments waiting on payment', value: enrol.count ?? 0, href: '/admin/enrolments' },
    { label: 'New messages', value: messages.count ?? 0, href: '/admin/messages' },
  ]

  return (
    <>
      <AdminHeader title="Welcome back" description="What needs your attention in the studio today." />
      {payment.data === false ? (
        <p className="rounded-2xl bg-accent px-5 py-4 text-primary">
          Online orders and paid enrolments are switched off. Add your bank details and enable payments in{' '}
          <Link href="/admin/pages/global" className="font-semibold underline">
            Pages → Site-wide → Payments
          </Link>
          , then publish.
        </p>
      ) : null}
      <ul className="grid gap-4 md:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="flex flex-col gap-2 rounded-2xl bg-secondary p-6 transition-colors hover:bg-secondary/70">
              <span className="font-serif text-5xl text-primary tabular-nums">{t.value}</span>
              <span className="font-semibold text-primary">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Latest orders">
          <ul className="flex flex-col divide-y divide-border">
            {(recentOrders.data ?? []).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex flex-col">
                  <span className="font-semibold">{o.customer_name}</span>
                  <span className="text-sm text-muted-foreground">
                    {o.reference} · {formatDate(o.created_at)}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="tabular-nums">{formatMVR(o.total_mvr)}</span>
                  <StatusBadge value={o.payment_status} />
                </div>
              </li>
            ))}
            {!recentOrders.data?.length ? <li className="py-3 text-muted-foreground">No orders yet.</li> : null}
          </ul>
        </Panel>
        <Panel title="Latest enrolments">
          <ul className="flex flex-col divide-y divide-border">
            {(recentEnrol.data ?? []).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex flex-col">
                  <span className="font-semibold">{e.learner_name}</span>
                  <span className="text-sm text-muted-foreground">{e.course_title}</span>
                </div>
                <StatusBadge value={e.payment_status} />
              </li>
            ))}
            {!recentEnrol.data?.length ? <li className="py-3 text-muted-foreground">No enrolments yet.</li> : null}
          </ul>
        </Panel>
      </div>
    </>
  )
}
