import Link from 'next/link'
import { cn } from '@/lib/utils'

export function StatusFilter({ base, current, options }: { base: string; current: string; options: { value: string; label: string }[] }) {
  return (
    <nav aria-label="Filter" className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Link
          key={o.value}
          href={o.value === 'all' ? base : `${base}?status=${o.value}`}
          aria-current={current === o.value ? 'page' : undefined}
          className={cn(
            'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
            current === o.value ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary hover:bg-secondary/70',
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  )
}

export const PAYMENT_FILTERS = [
  { value: 'open', label: 'Needs attention' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
]

export function paymentFilter(status: string | undefined) {
  if (status === 'paid') return ['paid']
  if (status === 'cancelled') return ['cancelled', 'refunded']
  if (status === 'all') return null
  return ['awaiting_payment', 'slip_submitted']
}
