-- Aamyadam: run the social-sync Edge Function every 30 minutes.
--
-- Before this runs, store two Vault secrets (see docs/SETUP.md):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<same value as the SOCIAL_SYNC_SECRET function secret>', 'social_sync_secret');
--
-- Change the interval later with:
--   select cron.alter_job((select jobid from cron.job where jobname = 'aamyadam-social-sync'), schedule => '*/15 * * * *');

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.unschedule(jobid) from cron.job where jobname = 'aamyadam-social-sync';

select cron.schedule(
  'aamyadam-social-sync',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/social-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-sync-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'social_sync_secret')
    ),
    body := jsonb_build_object('trigger', 'schedule'),
    timeout_milliseconds := 60000
  );
  $$
);
