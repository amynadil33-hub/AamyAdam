'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpen,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  PanelsTopLeft,
  Rss,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { signOut } from '@/lib/actions/admin'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/pages', label: 'Pages', icon: PanelsTopLeft },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/courses', label: 'Courses', icon: GraduationCap },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/enrolments', label: 'Enrolments', icon: Users },
  { href: '/admin/messages', label: 'Messages', icon: Mail },
  { href: '/admin/tutorials', label: 'Tutorials', icon: BookOpen },
  { href: '/admin/social', label: 'Social feed', icon: Rss },
]

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname()
  return (
    <aside className="border-b border-border bg-primary text-primary-foreground lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="flex h-full flex-col gap-6 p-4 lg:p-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="rounded-lg bg-background px-2 py-1">
              <Image src="/images/aamyadam-logo.png" alt="Aamyadam" width={120} height={40} className="h-7 w-auto" />
            </span>
            <span className="text-sm tracking-[0.2em] text-primary-foreground/70 uppercase">Studio</span>
          </Link>
        </div>
        <nav aria-label="Studio" className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible">
          {NAV.map((item) => {
            const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  active ? 'bg-background text-primary' : 'text-primary-foreground/85 hover:bg-primary-foreground/10',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto hidden flex-col gap-3 border-t border-primary-foreground/15 pt-4 lg:flex">
          <Link href="/" target="_blank" className="flex items-center gap-2 text-sm text-primary-foreground/85 hover:underline">
            <ExternalLink className="size-4" aria-hidden="true" />
            View website
          </Link>
          <p className="truncate text-xs text-primary-foreground/60">{email}</p>
          <form action={signOut}>
            <button type="submit" className="flex items-center gap-2 text-sm font-semibold hover:underline">
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </aside>
  )
}
