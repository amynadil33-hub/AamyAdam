import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { SlipUpload } from '@/components/site/slip-upload'
import { getGlobal } from '@/lib/content/get'
import { isSupabaseConfigured } from '@/lib/env'
import { formatDate, formatMVR } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Confirmation',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

type Props = {
  params: Promise<{ kind: string; reference: string }>
  searchParams: Promise<{ token?: string }>
}

type OrderView = {
  reference: string
  customer_name: string
  subtotal_mvr: number
  delivery_fee_mvr: number
  total_mvr: number
  payment_status: string
  has_slip: boolean
  items: { name: string; quantity: number; line_total_mvr: number }[]
}

type EnrolmentView = {
  reference: string
  course_title: string
  learner_name: string
  fee_mvr: number
  status: string
  payment_status: string
  has_slip: boolean
  session_starts_at: string | null
  session_location: string | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const STATUS_COPY: Record<string, string> = {
  awaiting_payment: 'Awaiting your transfer',
  slip_submitted: 'Slip received, being checked',
  paid: 'Payment confirmed',
  refunded: 'Refunded',
  not_required: 'No payment needed',
}

export default async function ConfirmationPage({ params, searchParams }: Props) {
  const { kind, reference } = await params
  const { token } = await searchParams
  if ((kind !== 'orders' && kind !== 'enrolments') || !token || !UUID.test(token) || !isSupabaseConfigured) notFound()

  const supabase = await createClient()
  const ref = decodeURIComponent(reference)
  const { data, error } = await supabase.rpc(kind === 'orders' ? 'get_order_public' : 'get_enrolment_public', {
    p_reference: ref,
    p_token: token,
  })
  if (error || !data) notFound()

  const global = await getGlobal()
  const pay = global.section('payment')
  const order = kind === 'orders' ? (data as OrderView) : null
  const enrol = kind === 'enrolments' ? (data as EnrolmentView) : null
  const amount = order ? order.total_mvr : (enrol?.fee_mvr ?? 0)
  const status = (order ?? enrol)!.payment_status
  const name = order?.customer_name ?? enrol?.learner_name ?? ''

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-12 md:px-6 lg:py-16">
      <header className="flex flex-col items-center gap-4 text-center">
        <CheckCircle2 className="size-12 text-primary" aria-hidden="true" />
        <h1 className="text-5xl text-balance text-primary">Thank you, {name.split(' ')[0]}.</h1>
        <p className="text-lg text-foreground/80">
          {order ? 'Your order is saved.' : 'Your seat is held.'} Your reference is{' '}
          <strong className="font-mono text-primary">{ref}</strong>. Keep this page: it is your private link.
        </p>
      </header>

      <section className="rounded-3xl bg-card p-6 ring-1 ring-border md:p-8">
        <h2 className="mb-4 font-serif text-2xl text-primary">{order ? 'Order summary' : 'Your class'}</h2>
        {order ? (
          <ul className="flex flex-col gap-2">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-4">
                <span>
                  {i.name} × {i.quantity}
                </span>
                <span className="tabular-nums">{formatMVR(i.line_total_mvr)}</span>
              </li>
            ))}
            {order.delivery_fee_mvr > 0 ? (
              <li className="flex justify-between gap-4 text-muted-foreground">
                <span>Delivery</span>
                <span className="tabular-nums">{formatMVR(order.delivery_fee_mvr)}</span>
              </li>
            ) : null}
          </ul>
        ) : enrol ? (
          <div className="flex flex-col gap-1">
            <p className="font-semibold">{enrol.course_title}</p>
            {enrol.session_starts_at ? (
              <p className="text-muted-foreground">
                {formatDate(enrol.session_starts_at, true)}
                {enrol.session_location ? ` · ${enrol.session_location}` : ''}
              </p>
            ) : null}
            {enrol.status === 'waitlisted' ? <p className="text-primary">You are on the waiting list. Aamy will be in touch.</p> : null}
          </div>
        ) : null}
        <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4">
          <span className="font-serif text-xl text-primary">Total</span>
          <span className="font-serif text-2xl text-primary tabular-nums">{formatMVR(amount)}</span>
        </div>
        <p className="mt-2 text-sm font-semibold text-gold">{STATUS_COPY[status] ?? status}</p>
      </section>

      {status === 'awaiting_payment' && amount > 0 ? (
        <section className="flex flex-col gap-6 rounded-3xl bg-secondary p-6 md:p-8">
          <h2 className="font-serif text-2xl text-primary">Pay by bank transfer</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ['Bank', pay?.text('bank_name')],
              ['Account name', pay?.text('account_name')],
              ['Account number', pay?.text('account_number')],
              ['Amount', formatMVR(amount)],
              ['Reference', ref],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex flex-col rounded-xl bg-card px-4 py-3">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="font-mono text-lg break-all text-primary">{v}</dd>
                </div>
              ))}
          </dl>
          {pay?.text('instructions') ? <p className="leading-relaxed">{pay.text('instructions')}</p> : null}
          <SlipUpload kind={kind} reference={ref} token={token} />
        </section>
      ) : null}
    </div>
  )
}
