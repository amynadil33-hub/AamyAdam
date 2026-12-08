'use client'

import { useSyncExternalStore } from 'react'

/*
 * The basket is kept in the browser only until checkout.
 * Prices here are for display; the database recalculates every total.
 */

export type CartLine = {
  productId: string
  slug: string
  name: string
  price: number
  image: string | null
  isPhysical: boolean
  quantity: number
}

const KEY = 'aamyadam-cart-v1'
export const MAX_QTY = 20
const listeners = new Set<() => void>()
const EMPTY: CartLine[] = []
let cache: CartLine[] | null = null

function read(): CartLine[] {
  if (typeof window === 'undefined') return EMPTY
  if (cache) return cache
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(parsed)
      ? parsed.filter(
          (l): l is CartLine =>
            l && typeof l.productId === 'string' && Number.isInteger(l.quantity) && l.quantity > 0,
        )
      : []
  } catch {
    cache = []
  }
  return cache
}

function write(lines: CartLine[]) {
  cache = lines
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines))
  } catch {
    /* storage full or blocked: keep the in-memory basket */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useCart() {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY)
  const count = lines.reduce((n, l) => n + l.quantity, 0)
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0)
  return { lines, count, subtotal, needsDelivery: lines.some((l) => l.isPhysical) }
}

export const cart = {
  add(line: Omit<CartLine, 'quantity'>, quantity = 1) {
    const lines = [...read()]
    const existing = lines.findIndex((l) => l.productId === line.productId)
    if (existing >= 0) {
      lines[existing] = { ...lines[existing], ...line, quantity: Math.min(MAX_QTY, lines[existing].quantity + quantity) }
    } else {
      lines.push({ ...line, quantity: Math.min(MAX_QTY, quantity) })
    }
    write(lines)
  },
  setQuantity(productId: string, quantity: number) {
    const q = Math.max(0, Math.min(MAX_QTY, Math.floor(quantity)))
    write(q === 0 ? read().filter((l) => l.productId !== productId) : read().map((l) => (l.productId === productId ? { ...l, quantity: q } : l)))
  },
  remove(productId: string) {
    write(read().filter((l) => l.productId !== productId))
  },
  clear() {
    write([])
  },
}
