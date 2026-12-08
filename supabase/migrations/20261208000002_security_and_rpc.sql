-- Aamyadam: row level security, grants and server-side business functions.

begin;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere and reset grants to an explicit allowlist.
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.media enable row level security;
alter table public.page_section_drafts enable row level security;
alter table public.page_sections enable row level security;
alter table public.page_publish_log enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.courses enable row level security;
alter table public.course_sessions enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.enrolments enable row level security;
alter table public.enquiries enable row level security;
alter table public.tutorials enable row level security;

revoke all on
  public.admin_users, public.media, public.page_section_drafts, public.page_sections,
  public.page_publish_log, public.product_categories, public.products, public.product_images,
  public.courses, public.course_sessions, public.orders, public.order_items,
  public.enrolments, public.enquiries, public.tutorials
from anon, authenticated;

-- Public, read-only catalogue and content
grant select on public.media, public.page_sections, public.product_categories, public.products,
  public.product_images, public.courses, public.course_sessions, public.tutorials
to anon, authenticated;

-- Admin-managed tables (rows are still gated by is_admin() policies below)
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.media, public.page_section_drafts,
  public.product_categories, public.products, public.product_images, public.courses,
  public.course_sessions, public.tutorials
to authenticated;
grant select on public.page_publish_log to authenticated;
grant select, update, delete on public.orders, public.enrolments to authenticated;
grant select on public.order_items to authenticated;
grant select, update, delete on public.enquiries to authenticated;

-- Visitors can submit an enquiry but never read one back
grant insert (name, email, phone, subject, message) on public.enquiries to anon, authenticated;

-- service_role (Edge Functions / trusted server code)
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------
create policy admin_users_read_self on public.admin_users
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy media_public_read on public.media for select using (true);
create policy media_admin_write on public.media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy drafts_admin_all on public.page_section_drafts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy sections_public_read on public.page_sections for select using (true);

create policy publish_log_admin_read on public.page_publish_log for select to authenticated
  using (public.is_admin());

create policy categories_public_read on public.product_categories for select using (true);
create policy categories_admin_write on public.product_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy products_public_read on public.products for select
  using (status = 'published' or public.is_admin());
create policy products_admin_insert on public.products for insert to authenticated
  with check (public.is_admin());
create policy products_admin_update on public.products for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy products_admin_delete on public.products for delete to authenticated
  using (public.is_admin());

create policy product_images_public_read on public.product_images for select using (
  public.is_admin() or exists (
    select 1 from public.products p where p.id = product_images.product_id and p.status = 'published'
  )
);
create policy product_images_admin_write on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy courses_public_read on public.courses for select
  using (status = 'published' or public.is_admin());
create policy courses_admin_insert on public.courses for insert to authenticated
  with check (public.is_admin());
create policy courses_admin_update on public.courses for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy courses_admin_delete on public.courses for delete to authenticated
  using (public.is_admin());

create policy sessions_public_read on public.course_sessions for select using (
  public.is_admin() or exists (
    select 1 from public.courses c where c.id = course_sessions.course_id and c.status = 'published'
  )
);
create policy sessions_admin_write on public.course_sessions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy orders_admin_read on public.orders for select to authenticated using (public.is_admin());
create policy orders_admin_update on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy orders_admin_delete on public.orders for delete to authenticated using (public.is_admin());
create policy order_items_admin_read on public.order_items for select to authenticated
  using (public.is_admin());

create policy enrolments_admin_read on public.enrolments for select to authenticated
  using (public.is_admin());
create policy enrolments_admin_update on public.enrolments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy enrolments_admin_delete on public.enrolments for delete to authenticated
  using (public.is_admin());

create policy enquiries_public_submit on public.enquiries for insert to anon, authenticated
  with check (status = 'new');
create policy enquiries_admin_read on public.enquiries for select to authenticated
  using (public.is_admin());
create policy enquiries_admin_update on public.enquiries for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy enquiries_admin_delete on public.enquiries for delete to authenticated
  using (public.is_admin());

create policy tutorials_public_read on public.tutorials for select
  using (published or public.is_admin());
create policy tutorials_admin_write on public.tutorials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Publishing
-- ---------------------------------------------------------------------------
create or replace function public.publish_page(p_page text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorised' using errcode = '42501';
  end if;

  insert into public.page_sections (page, section_key, position, visible, content, published_at)
  select page, section_key, position, visible, content, now()
  from public.page_section_drafts
  where page = p_page
  on conflict (page, section_key) do update
    set position = excluded.position,
        visible = excluded.visible,
        content = excluded.content,
        published_at = excluded.published_at;

  insert into public.page_publish_log (page, published_by) values (p_page, auth.uid());
end;
$$;

revoke execute on function public.publish_page(text) from public, anon;
grant execute on function public.publish_page(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Payment configuration helper (published global/payment section)
-- ---------------------------------------------------------------------------
create or replace function public.payment_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select content from public.page_sections where page = 'global' and section_key = 'payment';
$$;

create or replace function public.payments_configured()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select content ->> 'enabled' = 'true'
        and btrim(coalesce(content ->> 'account_number', '')) <> ''
        and btrim(coalesce(content ->> 'account_name', '')) <> ''
     from public.page_sections where page = 'global' and section_key = 'payment'),
    false
  );
$$;

create or replace function public._validate_contact(p_name text, p_email text, p_phone text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if char_length(p_name) not between 2 and 120 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if char_length(p_email) > 200 or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if char_length(p_phone) not between 5 and 40 or p_phone !~ '^[0-9+()\-\s]+$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Checkout: totals are always computed here from saved prices.
-- p_items: [{ "product_id": uuid, "quantity": int }]
-- p_customer: { name, email, phone, notes, delivery_address: { line1, line2, island, atoll, postcode } }
-- ---------------------------------------------------------------------------
create or replace function public.place_order(p_items jsonb, p_customer jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment jsonb := public.payment_settings();
  v_name text := btrim(coalesce(p_customer ->> 'name', ''));
  v_email text := lower(btrim(coalesce(p_customer ->> 'email', '')));
  v_phone text := btrim(coalesce(p_customer ->> 'phone', ''));
  v_notes text := left(btrim(coalesce(p_customer ->> 'notes', '')), 1000);
  v_address jsonb := p_customer -> 'delivery_address';
  v_fee_text text;
  v_fee numeric(10, 2) := 0;
  v_subtotal numeric(10, 2) := 0;
  v_needs_delivery boolean := false;
  v_lines jsonb := '[]'::jsonb;
  v_line record;
  v_product public.products;
  v_order_id uuid;
  v_reference text;
  v_token uuid;
begin
  if not public.payments_configured() then
    raise exception 'checkout_disabled' using errcode = 'P0001';
  end if;

  perform public._validate_contact(v_name, v_email, v_phone);

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where coalesce(e ->> 'product_id', '') !~ '^[0-9a-fA-F-]{36}$'
       or coalesce(e ->> 'quantity', '') !~ '^[0-9]{1,3}$'
  ) then
    raise exception 'invalid_items' using errcode = '22023';
  end if;

  if (select count(distinct e ->> 'product_id') from jsonb_array_elements(p_items) e) > 20 then
    raise exception 'too_many_products' using errcode = '22023';
  end if;

  -- Aggregate duplicate lines, then lock each product row in a stable order.
  for v_line in
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::int) as quantity
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if v_line.quantity < 1 or v_line.quantity > 10 then
      raise exception 'invalid_quantity' using errcode = '22023';
    end if;

    select * into v_product from public.products
    where id = v_line.product_id and status = 'published'
    for update;

    if not found then
      raise exception 'product_unavailable' using errcode = 'P0001';
    end if;
    if v_product.stock < v_line.quantity then
      raise exception 'insufficient_stock:%', v_product.name using errcode = 'P0001';
    end if;

    update public.products set stock = stock - v_line.quantity where id = v_product.id;

    v_needs_delivery := v_needs_delivery or v_product.is_physical;
    v_subtotal := v_subtotal + v_product.price_mvr * v_line.quantity;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'name', v_product.name,
      'price', v_product.price_mvr,
      'quantity', v_line.quantity
    );
  end loop;

  if v_needs_delivery then
    if jsonb_typeof(v_address) <> 'object'
       or char_length(btrim(coalesce(v_address ->> 'line1', ''))) not between 3 and 200
       or char_length(btrim(coalesce(v_address ->> 'island', ''))) not between 2 and 100 then
      raise exception 'delivery_address_required' using errcode = '22023';
    end if;
    v_address := jsonb_build_object(
      'line1', left(btrim(v_address ->> 'line1'), 200),
      'line2', left(btrim(coalesce(v_address ->> 'line2', '')), 200),
      'island', left(btrim(v_address ->> 'island'), 100),
      'atoll', left(btrim(coalesce(v_address ->> 'atoll', '')), 100),
      'postcode', left(btrim(coalesce(v_address ->> 'postcode', '')), 20)
    );
    v_fee_text := btrim(coalesce(v_payment ->> 'delivery_fee_mvr', ''));
    if v_fee_text ~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then
      v_fee := v_fee_text::numeric;
    end if;
  else
    v_address := null;
  end if;

  insert into public.orders (customer_name, email, phone, delivery_address, notes,
    subtotal_mvr, delivery_fee_mvr, total_mvr)
  values (v_name, v_email, v_phone, v_address, v_notes, v_subtotal, v_fee, v_subtotal + v_fee)
  returning id, reference, access_token into v_order_id, v_reference, v_token;

  insert into public.order_items (order_id, product_id, product_name, unit_price_mvr, quantity, line_total_mvr)
  select v_order_id, (l ->> 'product_id')::uuid, l ->> 'name', (l ->> 'price')::numeric,
         (l ->> 'quantity')::int, (l ->> 'price')::numeric * (l ->> 'quantity')::int
  from jsonb_array_elements(v_lines) l;

  return jsonb_build_object('reference', v_reference, 'access_token', v_token);
end;
$$;

revoke execute on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Seat availability
-- ---------------------------------------------------------------------------
create or replace function public.course_availability(p_course_id uuid)
returns table (session_id uuid, seat_limit integer, seats_taken integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id,
         coalesce(s.seat_limit, c.seat_limit),
         (select count(*)::int from public.enrolments e
           where e.session_id = s.id and e.status in ('pending', 'confirmed'))
  from public.courses c
  join public.course_sessions s on s.course_id = c.id
  where c.id = p_course_id and c.status = 'published'
  union all
  select null::uuid,
         c.seat_limit,
         (select count(*)::int from public.enrolments e
           where e.course_id = c.id and e.session_id is null and e.status in ('pending', 'confirmed'))
  from public.courses c
  where c.id = p_course_id and c.status = 'published';
$$;

grant execute on function public.course_availability(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enrolment: fee comes from the saved course. Full classes become waitlisted.
-- p_learner: { name, email, phone, notes }
-- ---------------------------------------------------------------------------
create or replace function public.create_enrolment(p_course_id uuid, p_session_id uuid, p_learner jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course public.courses;
  v_session public.course_sessions;
  v_name text := btrim(coalesce(p_learner ->> 'name', ''));
  v_email text := lower(btrim(coalesce(p_learner ->> 'email', '')));
  v_phone text := btrim(coalesce(p_learner ->> 'phone', ''));
  v_notes text := left(btrim(coalesce(p_learner ->> 'notes', '')), 1000);
  v_limit integer;
  v_taken integer;
  v_status text := 'pending';
  v_has_sessions boolean;
  v_reference text;
  v_token uuid;
begin
  perform public._validate_contact(v_name, v_email, v_phone);

  select * into v_course from public.courses
  where id = p_course_id and status = 'published'
  for update;
  if not found then
    raise exception 'course_unavailable' using errcode = 'P0001';
  end if;

  if v_course.fee_mvr > 0 and not public.payments_configured() then
    raise exception 'checkout_disabled' using errcode = 'P0001';
  end if;

  select exists (
    select 1 from public.course_sessions
    where course_id = v_course.id and status = 'open' and starts_at > now()
  ) into v_has_sessions;

  if p_session_id is not null then
    select * into v_session from public.course_sessions
    where id = p_session_id and course_id = v_course.id and status = 'open' and starts_at > now();
    if not found then
      raise exception 'session_unavailable' using errcode = 'P0001';
    end if;
    v_limit := coalesce(v_session.seat_limit, v_course.seat_limit);
    select count(*) into v_taken from public.enrolments
      where session_id = v_session.id and status in ('pending', 'confirmed');
  elsif v_course.pace = 'scheduled' and v_has_sessions then
    raise exception 'session_required' using errcode = '22023';
  else
    v_limit := v_course.seat_limit;
    select count(*) into v_taken from public.enrolments
      where course_id = v_course.id and session_id is null and status in ('pending', 'confirmed');
  end if;

  if v_limit is not null and v_taken >= v_limit then
    v_status := 'waitlisted';
  end if;

  if exists (
    select 1 from public.enrolments
    where course_id = v_course.id
      and session_id is not distinct from p_session_id
      and email = v_email
      and status in ('pending', 'confirmed', 'waitlisted')
  ) then
    raise exception 'already_enrolled' using errcode = 'P0001';
  end if;

  insert into public.enrolments (course_id, session_id, course_title, learner_name, email, phone, notes,
    fee_mvr, status, payment_status)
  values (v_course.id, p_session_id, v_course.title, v_name, v_email, v_phone, v_notes,
    v_course.fee_mvr, v_status, case when v_course.fee_mvr = 0 then 'paid' else 'awaiting_payment' end)
  returning reference, access_token into v_reference, v_token;

  return jsonb_build_object('reference', v_reference, 'access_token', v_token, 'status', v_status);
end;
$$;

revoke execute on function public.create_enrolment(uuid, uuid, jsonb) from public;
grant execute on function public.create_enrolment(uuid, uuid, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Customer-facing lookups (require the secret access token)
-- ---------------------------------------------------------------------------
create or replace function public.get_order_public(p_reference text, p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'reference', o.reference,
    'customer_name', o.customer_name,
    'email', o.email,
    'delivery_address', o.delivery_address,
    'subtotal_mvr', o.subtotal_mvr,
    'delivery_fee_mvr', o.delivery_fee_mvr,
    'total_mvr', o.total_mvr,
    'payment_status', o.payment_status,
    'fulfilment_status', o.fulfilment_status,
    'has_slip', o.payment_slip_path is not null,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', i.product_name, 'quantity', i.quantity,
        'unit_price_mvr', i.unit_price_mvr, 'line_total_mvr', i.line_total_mvr))
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.reference = p_reference and o.access_token = p_token;
$$;

grant execute on function public.get_order_public(text, uuid) to anon, authenticated;

create or replace function public.get_enrolment_public(p_reference text, p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'reference', e.reference,
    'course_title', e.course_title,
    'learner_name', e.learner_name,
    'email', e.email,
    'fee_mvr', e.fee_mvr,
    'status', e.status,
    'payment_status', e.payment_status,
    'has_slip', e.payment_slip_path is not null,
    'session_starts_at', s.starts_at,
    'session_location', s.location,
    'created_at', e.created_at
  )
  from public.enrolments e
  left join public.course_sessions s on s.id = e.session_id
  where e.reference = p_reference and e.access_token = p_token;
$$;

grant execute on function public.get_enrolment_public(text, uuid) to anon, authenticated;

commit;
