'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { cart, MAX_QTY } from './cart-store'

type Props = {
  product: { id: string; slug: string; name: string; price: number; image: string | null; isPhysical: boolean; stock: number }
  disabledReason?: string | null
}

export function AddToCart({ product, disabledReason }: Props) {
  const [qty, setQty] = useState(1)
  const max = Math.min(MAX_QTY, product.stock)

  if (disabledReason) {
    return <p className="rounded-xl bg-muted px-4 py-3 text-primary">{disabledReason}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-full border border-border bg-card" role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="flex size-11 items-center justify-center rounded-full text-primary disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(max, q + 1))}
            disabled={qty >= max}
            className="flex size-11 items-center justify-center rounded-full text-primary disabled:opacity-40"
            aria-label="Increase quantity"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <Button
          type="button"
          className="h-12 rounded-full px-8 text-base"
          onClick={() => {
            cart.add(
              { productId: product.id, slug: product.slug, name: product.name, price: product.price, image: product.image, isPhysical: product.isPhysical },
              qty,
            )
            toast.success(`${product.name} added to your basket`)
          }}
        >
          Add to basket
        </Button>
        <Link href="/cart" className={cn(buttonVariants({ variant: 'link' }), 'text-base')}>
          View basket
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">
        {product.stock <= 3 ? `Only ${product.stock} left.` : 'In stock.'} Prices are confirmed at checkout.
      </p>
    </div>
  )
}
