import { requireAdmin } from "@/lib/auth"
import { AdminHeader, EmptyState, StatusBadge } from '@/components/admin/controls'
import { RecordEditor } from '@/components/admin/record-editor'
import { PAYMENT_FILTERS, StatusFilter, paymentFilter } from '@/components/admin/status-filter'
import { formatDate, formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Orders' }

type Address = { line1?: string; line2?: string; island?: string; atoll?: string } | null

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const { status } = await searchParams
  const current = PAYMENT_FILTERS.some((f) => f.value === status) ? status! : 'open'
  const filter = paymentFilter(current)
  const supabase = await createClient()
  let q = supabase
    .from('orders')
    .select('id, reference, customer_name, email, phone, delivery_address, notes, subtotal_mvr, delivery_fee_mvr, total_mvr, payment_status, fulfilment_status, payment_slip_path, admin_notes, created_at, order_items(id, product_name, unit_price_mvr, quantity, line_total_mvr)')
    .order('created_at', { ascending: false })
    .limit(100)
  if (filter) q = q.in('payment_status', filter)
  const { data: orders } = await q

  return (
    <>
      <AdminHeader title="Orders" description="Check the bank slip, then mark the order as paid and update delivery." />
      <StatusFilter base="/admin/orders" current={current} options={PAYMENT_FILTERS} />
      {orders?.length ? (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => {
            const a = o.delivery_address as Address
            return (
              <li key={o.id}>
                <details className="group rounded-2xl bg-card ring-1 ring-border">
                  <summary className="flex cursor-pointer list-none flex-col gap-2 p-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-col">
                      <span className="font-semibold text-primary">
                        {o.reference} · {o.customer_name}
                      </span>
                      <span className="text-sm text-muted-foreground">{formatDate(o.created_at, true)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatMVR(o.total_mvr)}</span>
                      <StatusBadge value={o.payment_status} />
                      <StatusBadge value={o.fulfilment_status} />
                    </div>
                  </summary>
                  <div className="grid gap-6 border-t border-border p-5 lg:grid-cols-2">
                    <div className="flex flex-col gap-4">
                      <ul className="flex flex-col gap-1">
                        {(o.order_items ?? []).map((i) => (
                          <li key={i.id} className="flex justify-between gap-3">
                            <span>
                              {i.quantity} × {i.product_name}
                            </span>
                            <span className="tabular-nums">{formatMVR(i.line_total_mvr)}</span>
                          </li>
                        ))}
                        <li className="flex justify-between gap-3 text-muted-foreground">
                          <span>Delivery</span>
                          <span className="tabular-nums">{formatMVR(o.delivery_fee_mvr)}</span>
                        </li>
                      </ul>
                      <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
                        <dt className="text-muted-foreground">Email</dt>
                        <dd><a href={`mailto:${o.email}`} className="underline">{o.email}</a></dd>
                        <dt className="text-muted-foreground">Phone</dt>
                        <dd><a href={`tel:${o.phone}`} className="underline">{o.phone}</a></dd>
                        {a ? (
                          <>
                            <dt className="text-muted-foreground">Deliver to</dt>
                            <dd>{[a.line1, a.line2, a.island, a.atoll].filter(Boolean).join(', ')}</dd>
                          </>
                        ) : null}
                        {o.notes ? (
                          <>
                            <dt className="text-muted-foreground">Note</dt>
                            <dd className="whitespace-pre-line">{o.notes}</dd>
                          </>
                        ) : null}
                      </dl>
                    </div>
                    <RecordEditor kind="orders" id={o.id} hasSlip={Boolean(o.payment_slip_path)} payment={o.payment_status} second={o.fulfilment_status} notes={o.admin_notes ?? ''} />
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState>No orders here.</EmptyState>
      )}
    </>
  )
}
