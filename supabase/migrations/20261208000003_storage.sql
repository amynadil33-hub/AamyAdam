-- Aamyadam: storage buckets and payment-slip flow.
-- media          public bucket, admin-managed library images
-- payment-slips  private bucket; customers upload once via their secret order/enrolment token

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']),
  ('payment-slips', 'payment-slips', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path format: orders/<access_token>/<file>  or  enrolments/<access_token>/<file>
create or replace function public.can_upload_payment_slip(p_path text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_parts text[] := string_to_array(p_path, '/');
begin
  if array_length(v_parts, 1) <> 3 or v_parts[2] !~ '^[0-9a-f-]{36}$' or v_parts[3] = '' then
    return false;
  end if;

  if v_parts[1] = 'orders' then
    return exists (
      select 1 from public.orders
      where access_token = v_parts[2]::uuid
        and payment_status = 'awaiting_payment'
        and payment_slip_path is null
    );
  elsif v_parts[1] = 'enrolments' then
    return exists (
      select 1 from public.enrolments
      where access_token = v_parts[2]::uuid
        and payment_status = 'awaiting_payment'
        and payment_slip_path is null
        and status <> 'cancelled'
    );
  end if;

  return false;
end;
$$;

grant execute on function public.can_upload_payment_slip(text) to anon, authenticated;

create or replace function public.attach_payment_slip(p_kind text, p_reference text, p_token uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_path not like p_kind || '/' || p_token::text || '/%' then
    raise exception 'invalid_path' using errcode = '22023';
  end if;

  if not exists (
    select 1 from storage.objects where bucket_id = 'payment-slips' and name = p_path
  ) then
    raise exception 'slip_not_found' using errcode = 'P0001';
  end if;

  if p_kind = 'orders' then
    update public.orders
      set payment_slip_path = p_path, payment_status = 'slip_submitted', slip_submitted_at = now()
      where reference = p_reference and access_token = p_token
        and payment_status = 'awaiting_payment' and payment_slip_path is null;
  elsif p_kind = 'enrolments' then
    update public.enrolments
      set payment_slip_path = p_path, payment_status = 'slip_submitted', slip_submitted_at = now()
      where reference = p_reference and access_token = p_token
        and payment_status = 'awaiting_payment' and payment_slip_path is null;
  else
    raise exception 'invalid_kind' using errcode = '22023';
  end if;

  if not found then
    raise exception 'slip_not_accepted' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.attach_payment_slip(text, text, uuid, text) from public;
grant execute on function public.attach_payment_slip(text, text, uuid, text) to anon, authenticated;

-- Media bucket
create policy "media read" on storage.objects for select
  using (bucket_id = 'media');
create policy "media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy "media admin update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- Payment slips: customers can upload, only admins can read or delete.
create policy "slips customer upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-slips' and public.can_upload_payment_slip(name));
create policy "slips admin read" on storage.objects for select to authenticated
  using (bucket_id = 'payment-slips' and public.is_admin());
create policy "slips admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'payment-slips' and public.is_admin());

commit;
