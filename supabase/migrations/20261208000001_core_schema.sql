-- Aamyadam: core schema
-- Content, media, shop, courses, orders, enrolments, enquiries and tutorials.

begin;

-- ---------------------------------------------------------------------------
-- Admin roles
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Media library (files live in the public "media" storage bucket)
-- ---------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  url text not null,
  alt text not null default '',
  file_name text not null default '',
  mime_type text,
  size_bytes integer,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Page content. Drafts are admin-only; published rows are public.
-- ---------------------------------------------------------------------------
create table public.page_section_drafts (
  page text not null check (page ~ '^[a-z][a-z0-9_-]{0,40}$'),
  section_key text not null check (section_key ~ '^[a-z][a-z0-9_]{0,60}$'),
  position integer not null default 0,
  visible boolean not null default true,
  content jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (page, section_key)
);

create table public.page_sections (
  page text not null,
  section_key text not null,
  position integer not null default 0,
  visible boolean not null default true,
  content jsonb not null default '{}'::jsonb,
  published_at timestamptz not null default now(),
  primary key (page, section_key)
);

create trigger page_section_drafts_touch before update on public.page_section_drafts
  for each row execute function public.touch_updated_at();

create table public.page_publish_log (
  id bigint generated always as identity primary key,
  page text not null,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Shop
-- ---------------------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  name text not null check (char_length(name) between 1 and 80),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,120}$'),
  name text not null check (char_length(name) between 1 and 160),
  summary text not null default '',
  description text not null default '',
  category_id uuid references public.product_categories(id) on delete set null,
  price_mvr numeric(10, 2) not null default 0 check (price_mvr >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_physical boolean not null default true,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  cover_image_id uuid references public.media(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  position integer not null default 0,
  unique (product_id, media_id)
);

-- ---------------------------------------------------------------------------
-- Courses
-- ---------------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,120}$'),
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '',
  description text not null default '',
  level text not null default 'Beginner',
  language text not null default 'Dhivehi',
  format text not null default 'online' check (format in ('online', 'in_person')),
  pace text not null default 'scheduled' check (pace in ('scheduled', 'self_paced')),
  location text not null default '',
  duration text not null default '',
  materials text not null default '',
  syllabus jsonb not null default '[]'::jsonb check (jsonb_typeof(syllabus) = 'array'),
  fee_mvr numeric(10, 2) not null default 0 check (fee_mvr >= 0),
  seat_limit integer check (seat_limit is null or seat_limit > 0),
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  cover_image_id uuid references public.media(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger courses_touch before update on public.courses
  for each row execute function public.touch_updated_at();

create table public.course_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default '',
  seat_limit integer check (seat_limit is null or seat_limit > 0),
  notes text not null default '',
  status text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index course_sessions_course_idx on public.course_sessions (course_id, starts_at);

-- ---------------------------------------------------------------------------
-- Orders (bank transfer + payment slip)
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('AO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  access_token uuid not null unique default gen_random_uuid(),
  customer_name text not null,
  email text not null,
  phone text not null,
  delivery_address jsonb,
  notes text not null default '',
  subtotal_mvr numeric(10, 2) not null,
  delivery_fee_mvr numeric(10, 2) not null default 0,
  total_mvr numeric(10, 2) not null,
  payment_status text not null default 'awaiting_payment'
    check (payment_status in ('awaiting_payment', 'slip_submitted', 'paid', 'refunded', 'cancelled')),
  fulfilment_status text not null default 'unfulfilled'
    check (fulfilment_status in ('unfulfilled', 'processing', 'ready', 'shipped', 'delivered', 'cancelled')),
  payment_slip_path text,
  slip_submitted_at timestamptz,
  paid_at timestamptz,
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price_mvr numeric(10, 2) not null,
  quantity integer not null check (quantity between 1 and 20),
  line_total_mvr numeric(10, 2) not null
);

-- ---------------------------------------------------------------------------
-- Enrolments
-- ---------------------------------------------------------------------------
create table public.enrolments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('AE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  access_token uuid not null unique default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  session_id uuid references public.course_sessions(id) on delete set null,
  course_title text not null,
  learner_name text not null,
  email text not null,
  phone text not null,
  notes text not null default '',
  fee_mvr numeric(10, 2) not null,
  payment_status text not null default 'awaiting_payment'
    check (payment_status in ('awaiting_payment', 'slip_submitted', 'paid', 'refunded', 'cancelled')),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'waitlisted', 'cancelled')),
  payment_slip_path text,
  slip_submitted_at timestamptz,
  confirmed_at timestamptz,
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger enrolments_touch before update on public.enrolments
  for each row execute function public.touch_updated_at();

create index enrolments_course_idx on public.enrolments (course_id, session_id, status);

-- ---------------------------------------------------------------------------
-- Enquiries
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  phone text not null default '' check (char_length(phone) <= 40),
  subject text not null default '' check (char_length(subject) <= 160),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Curated tutorials (YouTube)
-- ---------------------------------------------------------------------------
create table public.tutorials (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  description text not null default '',
  topic text not null default '',
  position integer not null default 0,
  featured boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger tutorials_touch before update on public.tutorials
  for each row execute function public.touch_updated_at();

commit;
