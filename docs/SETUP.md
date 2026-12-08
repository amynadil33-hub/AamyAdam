# Aamyadam Embroidery – Supabase setup

Until these steps are done, the site runs on built-in sample content and the
forms show a "not connected yet" message. Nothing breaks.

## 1. Create the project and run the SQL

Create a Supabase project, open **SQL Editor**, and run these files in order:

1. `supabase/migrations/20261208000001_core_schema.sql` – tables, admin roles, RLS
2. `supabase/migrations/20261208000002_security_and_rpc.sql` – grants, order/enrolment functions (prices are always recalculated on the server)
3. `supabase/migrations/20261208000003_storage.sql` – image and payment-slip buckets
4. `supabase/migrations/20261208000004_social_feed.sql` – social feed table
5. `supabase/seed.sql` *(optional)* – sample products, courses and tutorials

Leave `20261208000005_social_sync_schedule.sql` for step 4.

## 2. Add the environment variables

In v0 open **Settings → Vars** (or the Vercel project) and add:

| Name | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` public key |

Never put the `service_role` key in the website's variables.

## 3. Create Aamy's admin login

1. Supabase → Authentication → Users → **Add user** (email + password, tick "Auto confirm").
2. In SQL Editor, make that user an owner:

```sql
insert into public.admin_users (user_id, role)
select id, 'owner' from auth.users where email = 'aamy@example.com';
```

She can then sign in at `/admin/login`.

## 4. Social feed sync (optional)

Deploy the Edge Function and set its secrets:

```bash
supabase functions deploy social-sync
supabase secrets set SOCIAL_SYNC_SECRET=<long random string> \
  YOUTUBE_API_KEY=<YouTube Data API v3 key> \
  META_PAGE_TOKEN=<long-lived Facebook Page token>
```

Store the same values in Vault, then run the schedule migration:

```sql
select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
select vault.create_secret('<same SOCIAL_SYNC_SECRET>', 'social_sync_secret');
```

Run `supabase/migrations/20261208000005_social_sync_schedule.sql`. It syncs hourly.
Aamy can also press **Sync now** in `/admin/social`.
