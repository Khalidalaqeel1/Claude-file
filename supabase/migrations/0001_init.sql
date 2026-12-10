-- BUYORA initial schema.
-- Access model:
--   anon          no access to any table, function, or file
--   authenticated only users listed in admin_users, enforced by RLS
--   service_role  server-side form intake only (bypasses RLS)

-- ── Staff ────────────────────────────────────────────────
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- ── Leads ────────────────────────────────────────────────
create table public.cafes (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  cafe_name        text not null check (char_length(cafe_name) between 1 and 160),
  contact_name     text not null check (char_length(contact_name) between 1 and 160),
  mobile           text not null check (mobile ~ '^\+9665[0-9]{8}$'),
  email            text not null check (char_length(email) between 3 and 254),
  city             text not null check (city in ('riyadh','jeddah','makkah','madinah','dammam','khobar','other')),
  branches         integer not null check (branches between 1 and 1000),
  monthly_spend    numeric(12,2) not null check (monthly_spend >= 0), -- self-reported estimate, SAR, all branches
  current_supplier text check (char_length(current_supplier) <= 300),
  locale           text not null default 'ar' check (locale in ('en','ar')),
  consent_at       timestamptz not null,
  consent_version  text not null,
  stage            text not null default 'new_lead'
                   check (stage in ('new_lead','contacted','qualified','invoice_received','offer_presented','active_member')),
  archived         boolean not null default false,
  next_action      text check (char_length(next_action) <= 300),
  next_action_on   date
);
create index cafes_stage_idx on public.cafes (stage) where not archived;
create index cafes_created_idx on public.cafes (created_at desc);

-- What a café says it uses. Always an estimate, never an order.
create table public.cafe_requirements (
  id          uuid primary key default gen_random_uuid(),
  cafe_id     uuid not null references public.cafes (id) on delete cascade,
  product     text not null check (product in ('coffee_beans','cups','dairy','sweets_bakery')),
  brand       text not null check (char_length(brand) between 1 and 120),
  monthly_qty numeric(12,2) not null check (monthly_qty > 0),
  unit        text not null check (unit in ('kg','litre','piece','carton')),
  created_at  timestamptz not null default now(),
  unique (cafe_id, product)
);

create table public.suppliers (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  company_name  text not null check (char_length(company_name) between 1 and 160),
  contact_name  text not null check (char_length(contact_name) between 1 and 160),
  phone         text not null check (char_length(phone) between 7 and 20),
  email         text not null check (char_length(email) between 3 and 254),
  categories    text[] not null check (categories <@ array['coffee_beans','cups','dairy','sweets_bakery','other'] and cardinality(categories) > 0),
  brands        text not null check (char_length(brands) <= 600),
  coverage      text not null check (char_length(coverage) <= 600),
  delivery      text not null check (char_length(delivery) <= 1000),
  moq           text not null check (char_length(moq) <= 600),
  payment_terms text not null check (char_length(payment_terms) <= 600),
  locale        text not null default 'ar' check (locale in ('en','ar')),
  consent_at    timestamptz not null,
  consent_version text not null,
  status        text not null default 'new' check (status in ('new','in_review','approved','declined'))
);
create index suppliers_created_idx on public.suppliers (created_at desc);

create table public.contact_messages (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  name            text not null check (char_length(name) between 1 and 160),
  email           text not null check (char_length(email) between 3 and 254),
  phone           text check (char_length(phone) <= 20),
  topic           text not null check (topic in ('cafe','supplier','press','other')),
  message         text not null check (char_length(message) between 1 and 4000),
  locale          text not null default 'ar' check (locale in ('en','ar')),
  consent_at      timestamptz not null,
  consent_version text not null,
  status          text not null default 'new' check (status in ('new','handled'))
);

-- Pointers to private storage objects.
create table public.documents (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cafe_id    uuid references public.cafes (id) on delete cascade,
  supplier_id uuid references public.suppliers (id) on delete cascade,
  bucket     text not null check (bucket in ('invoices','catalogues')),
  path       text not null unique,
  filename   text not null check (char_length(filename) <= 200),
  mime       text not null,
  size       integer not null check (size > 0 and size <= 4194304),
  check (num_nonnulls(cafe_id, supplier_id) = 1)
);
create index documents_cafe_idx on public.documents (cafe_id);
create index documents_supplier_idx on public.documents (supplier_id);

-- CRM timeline.
create table public.activities (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cafe_id    uuid not null references public.cafes (id) on delete cascade,
  kind       text not null check (kind in ('note','stage')),
  body       text not null check (char_length(body) between 1 and 4000),
  author     text not null
);
create index activities_cafe_idx on public.activities (cafe_id, created_at desc);

-- ── Commercial ───────────────────────────────────────────
create table public.quotations (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  supplier_id   uuid not null references public.suppliers (id) on delete restrict,
  product       text not null check (product in ('coffee_beans','cups','dairy','sweets_bakery','other')),
  brand         text not null,
  unit          text not null check (unit in ('kg','litre','piece','carton')),
  unit_price    numeric(12,4) not null check (unit_price >= 0),
  min_qty       numeric(12,2) check (min_qty >= 0),
  payment_terms text,
  valid_until   date,
  status        text not null default 'received' check (status in ('received','negotiating','accepted','rejected','expired')),
  notes         text
);

create table public.agreements (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  supplier_id    uuid not null references public.suppliers (id) on delete restrict,
  quotation_id   uuid references public.quotations (id) on delete set null,
  title          text not null,
  product        text not null check (product in ('coffee_beans','cups','dairy','sweets_bakery','other')),
  brand          text not null,
  unit           text not null check (unit in ('kg','litre','piece','carton')),
  unit_price     numeric(12,4) not null check (unit_price >= 0),
  commission_pct numeric(5,2) not null check (commission_pct between 0 and 100),
  starts_on      date not null,
  ends_on        date,
  status         text not null default 'draft' check (status in ('draft','signed','ended')),
  notes          text,
  check (ends_on is null or ends_on >= starts_on)
);

-- Confirmed orders only, as reported by the supplier or café.
create table public.orders (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  cafe_id      uuid references public.cafes (id) on delete set null,
  supplier_id  uuid not null references public.suppliers (id) on delete restrict,
  agreement_id uuid references public.agreements (id) on delete set null,
  product      text not null check (product in ('coffee_beans','cups','dairy','sweets_bakery','other')),
  brand        text not null,
  quantity     numeric(12,2) not null check (quantity > 0),
  unit         text not null check (unit in ('kg','litre','piece','carton')),
  amount       numeric(12,2) not null check (amount >= 0),
  ordered_on   date not null,
  reference    text,
  status       text not null default 'confirmed' check (status in ('confirmed','delivered','cancelled'))
);
create index orders_date_idx on public.orders (ordered_on desc);

create table public.commissions (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  supplier_id  uuid not null references public.suppliers (id) on delete restrict,
  agreement_id uuid references public.agreements (id) on delete set null,
  period_start date not null,
  period_end   date not null,
  base_amount  numeric(12,2) not null check (base_amount >= 0),
  rate_pct     numeric(5,2) not null check (rate_pct between 0 and 100),
  amount       numeric(12,2) generated always as (round(base_amount * rate_pct / 100, 2)) stored,
  status       text not null default 'expected' check (status in ('expected','invoiced','paid')),
  notes        text,
  check (period_end >= period_start)
);

-- ── updated_at ───────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['cafes','suppliers','quotations','agreements','orders','commissions'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ── Rate limiting (service role only) ────────────────────
create table public.rate_limits (
  key          text primary key, -- salted hash, never a raw address
  window_start timestamptz not null default now(),
  hits         integer not null default 1
);
create index rate_limits_window_idx on public.rate_limits (window_start);

-- Returns true while the caller is within the limit.
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_hits integer;
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- ── Row level security ───────────────────────────────────
revoke all on all tables in schema public from anon, authenticated;

alter table public.admin_users enable row level security;
grant select on public.admin_users to authenticated;
create policy "staff read own membership" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

-- No policies at all: reachable only through the service role.
alter table public.rate_limits enable row level security;

do $$
declare t text;
begin
  foreach t in array array['cafes','cafe_requirements','suppliers','contact_messages','documents','activities','quotations','agreements','orders','commissions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "staff full access" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

grant all on all tables in schema public to service_role;

-- ── Private storage ──────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('invoices',   'invoices',   false, 4194304, array['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv']),
  ('catalogues', 'catalogues', false, 4194304, array['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "staff read private files" on storage.objects
  for select to authenticated using (bucket_id in ('invoices','catalogues') and (select public.is_admin()));
create policy "staff delete private files" on storage.objects
  for delete to authenticated using (bucket_id in ('invoices','catalogues') and (select public.is_admin()));
