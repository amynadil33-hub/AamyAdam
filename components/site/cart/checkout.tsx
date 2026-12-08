'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { placeOrder } from '@/lib/actions/public'
import { formatMVR } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Field, FormError } from '../form-field'
import { cart, MAX_QTY, useCart } from './cart-store'

export function Checkout({ enabled, deliveryFee, deliveryNote }: { enabled: boolean; deliveryFee: number; deliveryNote: string }) {
  const router = useRouter()
  const { lines, subtotal, needsDelivery } = useCart()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-6 rounded-3xl bg-muted px-6 py-16 text-center">
        <p className="font-serif text-2xl text-primary">Your basket is empty.</p>
        <Link href="/shop" className={cn(buttonVariants(), 'h-11 rounded-full px-6')}>
          Browse the shop
        </Link>
      </div>
    )
  }

  const delivery = needsDelivery ? deliveryFee : 0

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '')
    start(async () => {
      setError(null)
      const res = await placeOrder({
        name: get('name'),
        email: get('email'),
        phone: get('phone'),
        notes: get('notes'),
        items: lines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
        delivery: needsDelivery
          ? { line1: get('line1'), line2: get('line2'), island: get('island'), atoll: get('atoll'), postcode: get('postcode') }
          : null,
      })
      if (!res.ok) {
        setError(res.error)
        setFields(res.fields ?? {})
        return
      }
      cart.clear()
      router.push(`/confirmation/orders/${encodeURIComponent(res.data.reference)}?token=${res.data.token}`)
    })
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <section aria-label="Basket items" className="lg:col-span-7">
        <ul className="flex flex-col divide-y divide-border rounded-3xl bg-card ring-1 ring-border">
          {lines.map((l) => (
            <li key={l.productId} className="flex gap-4 p-4 md:p-5">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                {l.image ? <img src={l.image} alt="" className="size-full object-cover" /> : null}
              </div>
              <div className="flex flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/shop/${l.slug}`} className="font-serif text-xl text-primary hover:underline">
                    {l.name}
                  </Link>
                  <span className="font-semibold tabular-nums">{formatMVR(l.price * l.quantity)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-full border border-border" role="group" aria-label={`Quantity of ${l.name}`}>
                    <button
                      type="button"
                      onClick={() => cart.setQuantity(l.productId, l.quantity - 1)}
                      className="flex size-9 items-center justify-center text-primary"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center tabular-nums">{l.quantity}</span>
                    <button
                      type="button"
                      onClick={() => cart.setQuantity(l.productId, l.quantity + 1)}
                      disabled={l.quantity >= MAX_QTY}
                      className="flex size-9 items-center justify-center text-primary disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => cart.remove(l.productId)}
                    className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-6 flex flex-col gap-2 px-2 text-base">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatMVR(subtotal)}</dd>
          </div>
          {needsDelivery ? (
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd className="tabular-nums">{delivery > 0 ? formatMVR(delivery) : 'Free'}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-border pt-3 font-serif text-2xl text-primary">
            <dt>Estimated total</dt>
            <dd className="tabular-nums">{formatMVR(subtotal + delivery)}</dd>
          </div>
        </dl>
        <p className="mt-3 px-2 text-sm text-muted-foreground">
          The final total is confirmed by the studio when you place your order.
          {deliveryNote ? ` ${deliveryNote}` : ''}
        </p>
      </section>

      <section aria-labelledby="checkout-heading" className="lg:col-span-5">
        <div className="rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border md:p-8">
          <h2 id="checkout-heading" className="mb-6 font-serif text-3xl text-primary">
            Your details
          </h2>
          {!enabled ? (
            <p className="rounded-xl bg-muted px-4 py-3 text-primary">
              Online ordering opens soon. Please <Link href="/contact" className="font-semibold underline">message the studio</Link> to reserve these pieces.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
              <Field label="Full name" name="name" required autoComplete="name" error={fields.name} />
              <Field label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
              <Field label="Phone or WhatsApp" name="phone" type="tel" required autoComplete="tel" error={fields.phone} />
              {needsDelivery ? (
                <fieldset className="flex flex-col gap-4 border-t border-border pt-5">
                  <legend className="mb-2 font-serif text-xl text-primary">Delivery address</legend>
                  <Field label="House / street" name="line1" required autoComplete="address-line1" error={fields['delivery.line1']} />
                  <Field label="Apartment, floor (optional)" name="line2" autoComplete="address-line2" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Island / city" name="island" required autoComplete="address-level2" error={fields['delivery.island']} />
                    <Field label="Atoll" name="atoll" autoComplete="address-level1" />
                  </div>
                  <Field label="Postcode (optional)" name="postcode" autoComplete="postal-code" />
                </fieldset>
              ) : null}
              <Field label="Notes (optional)" name="notes" multiline rows={3} />
              <FormError message={error} />
              <Button type="submit" disabled={pending} className="h-12 rounded-full text-base">
                {pending ? 'Placing order…' : 'Place order'}
              </Button>
              <p className="text-sm text-muted-foreground">You pay by bank transfer and upload your slip on the next page.</p>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}
