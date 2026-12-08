'use client'

import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { LinkValue, ListItem } from '@/lib/content/schema'
import { SmartLink } from './cms'

export function MobileNav({ items, cta }: { items: ListItem[]; cta: LinkValue | null }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="inline-flex size-11 items-center justify-center rounded-full text-primary-foreground hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-ring lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-6" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="w-80 bg-background">
        <SheetTitle className="px-6 pt-6 font-serif text-3xl text-primary">Menu</SheetTitle>
        <nav aria-label="Mobile" className="px-4 pb-8">
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href + item.label}>
                <SmartLink
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-3 text-lg font-medium text-primary hover:bg-muted"
                >
                  {item.label}
                </SmartLink>
              </li>
            ))}
            {cta ? (
              <li className="pt-4">
                <SmartLink
                  href={cta.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-full bg-primary px-5 py-3 text-center text-lg font-medium text-primary-foreground"
                >
                  {cta.label}
                </SmartLink>
              </li>
            ) : null}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  )
}
