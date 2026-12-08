import { requireAdmin } from "@/lib/auth"
import { AdminHeader, EmptyState, Panel, StatusBadge } from '@/components/admin/controls'
import { SocialAccountForm, SocialPostToggles, SyncButton } from '@/components/admin/social-controls'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Social feed' }

export default async function SocialAdmin() {
  await requireAdmin()
  const supabase = await createClient()
  const [{ data: accounts }, { data: posts }, { data: runs }] = await Promise.all([
    supabase.from('social_accounts').select('platform, display_name, profile_url, enabled, status, last_sync_at, last_success_at, last_error, imported_count').order('platform'),
    supabase.from('social_posts').select('id, platform, caption, thumbnail_url, permalink, published_at, pinned, hidden, show_on_home').order('published_at', { ascending: false }).limit(60),
    supabase.from('social_sync_runs').select('id, trigger, started_at, status').order('started_at', { ascending: false }).limit(5),
  ])

  return (
    <>
      <AdminHeader title="Social feed" description="Posts are imported automatically every hour from the accounts below. Hide or pin any post.">
        <SyncButton />
      </AdminHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        {(accounts ?? []).map((a) => (
          <Panel key={a.platform}>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-primary capitalize">{a.platform}</h2>
              <StatusBadge value={a.enabled ? a.status : 'off'} />
            </div>
            <p className="text-sm text-muted-foreground">
              {a.last_success_at ? `Last import ${formatDate(a.last_success_at, true)} · ${a.imported_count} posts` : 'Not imported yet'}
            </p>
            {a.last_error ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{a.last_error}</p> : null}
            <SocialAccountForm account={a} />
          </Panel>
        ))}
        {!accounts?.length ? <EmptyState>Run the database migrations to set up social accounts.</EmptyState> : null}
      </div>
      <Panel title="Imported posts">
        {posts?.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((p) => (
              <li key={p.id} className={`flex gap-3 rounded-xl p-3 ring-1 ring-border ${p.hidden ? 'opacity-60' : ''}`}>
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {p.thumbnail_url ? <img src={p.thumbnail_url} alt="" className="size-full object-cover" /> : null}
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <a href={p.permalink} target="_blank" rel="noreferrer" className="line-clamp-2 text-sm hover:underline">
                    {p.caption || 'Untitled post'}
                  </a>
                  <span className="text-xs text-muted-foreground capitalize">
                    {p.platform} · {formatDate(p.published_at)}
                  </span>
                  <SocialPostToggles id={p.id} hidden={p.hidden} pinned={p.pinned} showOnHome={p.show_on_home} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No posts imported yet. Connect an account and run a sync.</EmptyState>
        )}
      </Panel>
      {runs?.length ? (
        <Panel title="Recent syncs">
          <ul className="flex flex-col divide-y divide-border text-sm">
            {runs.map((r) => (
              <li key={r.id} className="flex justify-between py-2">
                <span>
                  {formatDate(r.started_at, true)} · {r.trigger}
                </span>
                <StatusBadge value={r.status} />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  )
}
