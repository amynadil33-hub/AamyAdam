'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { useCart } from './cart-store'

export function CartButton() {
  const { count } = useCart()
  return (
    <Link
      href="/cart"
      className="relative inline-flex size-11 items-center justify-center rounded-full text-primary-foreground hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-ring"
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      <span className="sr-only">{count > 0 ? `Basket, ${count} items` : 'Basket'}</span>
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-primary"
        >
          {count}
        </span>
      ) : null}
    </Link>
  )
}
