-- Aamyadam: social feed imported by the social-sync Edge Function.
-- API tokens are NOT stored here; they live in Edge Function secrets.

begin;

create table public.social_accounts (
  platform text primary key check (platform in ('facebook', 'instagram', 'youtube')),
  display_name text not null default '',
  profile_url text not null default '',
  -- YouTube channel ID or @handle, Facebook Page ID, Instagram professional account (IG user) ID
  external_account_id text not null default '',
  enabled boolean not null default true,
  status text not null default 'setup_required'
    check (status in ('setup_required', 'connected', 'error', 'disabled')),
  last_sync_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  imported_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create trigger social_accounts_touch before update on public.social_accounts
  for each row execute function public.touch_updated_at();

insert into public.social_accounts (platform, display_name, profile_url, external_account_id)
values
  ('youtube', 'Aamy Adam on YouTube', 'https://www.youtube.com/@aamyadam', '@aamyadam'),
  ('facebook', 'Aamy Adam on Facebook', 'https://www.facebook.com/sarangujaree', ''),
  ('instagram', 'Aamy Adam on Instagram', '', '')
on conflict (platform) do nothing;

create table public.social_posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('facebook', 'instagram', 'youtube')),
  external_id text not null,
  caption text not null default '',
  media_type text not null default 'image'
    check (media_type in ('image', 'video', 'reel', 'carousel', 'text', 'link')),
  thumbnail_url text,
  permalink text not null,
  published_at timestamptz not null,
  -- Editorial choices, never overwritten by sync
  pinned boolean not null default false,
  hidden boolean not null default false,
  show_on_home boolean not null default true,
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, external_id)
);

create trigger social_posts_touch before update on public.social_posts
  for each row execute function public.touch_updated_at();

create index social_posts_feed_idx on public.social_posts (hidden, pinned desc, published_at desc);

create table public.social_sync_runs (
  id bigint generated always as identity primary key,
  trigger text not null default 'schedule' check (trigger in ('schedule', 'manual')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'success', 'partial', 'failed')),
  results jsonb not null default '{}'::jsonb
);

alter table public.social_accounts enable row level security;
alter table public.social_posts enable row level security;
alter table public.social_sync_runs enable row level security;

revoke all on public.social_accounts, public.social_posts, public.social_sync_runs from anon, authenticated;

grant select on public.social_posts to anon, authenticated;
grant update (pinned, hidden, show_on_home) on public.social_posts to authenticated;
grant select on public.social_accounts to authenticated;
grant update (display_name, profile_url, external_account_id, enabled) on public.social_accounts to authenticated;
grant select on public.social_sync_runs to authenticated;
grant all on public.social_accounts, public.social_posts, public.social_sync_runs to service_role;

create policy social_posts_public_read on public.social_posts for select
  using (hidden = false or public.is_admin());
create policy social_posts_admin_update on public.social_posts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy social_accounts_admin_read on public.social_accounts for select to authenticated
  using (public.is_admin());
create policy social_accounts_admin_update on public.social_accounts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy social_runs_admin_read on public.social_sync_runs for select to authenticated
  using (public.is_admin());

commit;
