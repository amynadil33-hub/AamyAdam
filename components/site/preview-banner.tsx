import Link from 'next/link'

export function PreviewBanner({ draft, sample }: { draft: boolean; sample: boolean }) {
  if (draft) {
    return (
      <div role="status" className="bg-gold text-primary">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3 px-4 py-2 text-sm font-medium">
          <span>You are previewing unpublished drafts.</span>
          <Link href="/admin/preview/exit" prefetch={false} className="underline underline-offset-4">
            Exit preview
          </Link>
        </div>
      </div>
    )
  }
  if (sample) {
    return (
      <div role="status" className="bg-muted text-primary">
        <p className="mx-auto max-w-7xl px-4 py-2 text-center text-sm">
          Design preview. Items marked <strong>Sample</strong> are placeholders until the studio database is connected.
        </p>
      </div>
    )
  }
  return null
}
