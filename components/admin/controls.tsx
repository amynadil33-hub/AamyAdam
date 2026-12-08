import { cn } from '@/lib/utils'

export const inputClass =
  'w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 focus-visible:outline-none'

export function AdminHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-4xl text-primary">{title}</h1>
        {description ? <p className="max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </header>
  )
}

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-5 rounded-2xl bg-card p-5 ring-1 ring-border md:p-6', className)}>
      {title ? <h2 className="font-serif text-2xl text-primary">{title}</h2> : null}
      {children}
    </section>
  )
}

export function Labeled({ label, htmlFor, hint, children, className }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-primary">
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-3 select-none">
      <span className="relative inline-flex">
        <input id={id} type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-muted ring-1 ring-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-primary/30" />
        <span className="absolute top-1 left-1 size-4 rounded-full bg-card shadow transition-transform peer-checked:translate-x-5" />
      </span>
      <span className="text-sm font-semibold text-primary">{label}</span>
    </label>
  )
}

const TONES: Record<string, string> = {
  paid: 'bg-secondary text-primary',
  confirmed: 'bg-secondary text-primary',
  published: 'bg-secondary text-primary',
  delivered: 'bg-secondary text-primary',
  success: 'bg-secondary text-primary',
  connected: 'bg-secondary text-primary',
  slip_submitted: 'bg-gold/25 text-primary',
  new: 'bg-gold/25 text-primary',
  awaiting_payment: 'bg-accent text-primary',
  pending: 'bg-accent text-primary',
  draft: 'bg-muted text-muted-foreground',
  archived: 'bg-muted text-muted-foreground',
  cancelled: 'bg-destructive/10 text-destructive',
  failed: 'bg-destructive/10 text-destructive',
  error: 'bg-destructive/10 text-destructive',
}

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap capitalize', TONES[value] ?? 'bg-muted text-primary')}>
      {value.replaceAll('_', ' ')}
    </span>
  )
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-muted px-6 py-10 text-center text-primary">{children}</p>
}
