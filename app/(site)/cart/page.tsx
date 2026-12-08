import type { Metadata } from 'next'
import { Checkout } from '@/components/site/cart/checkout'
import { getGlobal } from '@/lib/content/get'
import { getPaymentSettings } from '@/lib/data/catalog'

export const metadata: Metadata = { title: 'Your basket', robots: { index: false } }

export default async function CartPage() {
  const [global, payments] = await Promise.all([getGlobal(), getPaymentSettings()])
  const payment = global.section('payment')
  const fee = Number(payment?.text('delivery_fee_mvr') || 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 lg:py-16">
      <h1 className="mb-10 text-5xl text-primary">Your basket</h1>
      <Checkout
        enabled={payments.configured}
        deliveryFee={Number.isFinite(fee) ? fee : 0}
        deliveryNote={payment?.text('delivery_note') ?? ''}
      />
    </div>
  )
}
