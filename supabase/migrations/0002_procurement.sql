-- BUYORA procurement and lead management: dairy, eggs, poultry for cafés,
-- restaurants and food production facilities. Same access model as 0001:
-- anon nothing, staff (admin_users) through RLS, service_role for intake.
-- Tables from 0001 are left in place and are no longer used by the app.

-- One business. Several businesses may share a phone; staff resolve that.
create table public.customers (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  business_name  text check (char_length(business_name) between 1 and 160),
  business_type  text check (business_type in ('cafe','restaurant','factory')),
  phone          text not null check (phone ~ '^\+9665[0-9]{8}$' or phone ~ '^\+[0-9]{8,15}$'),
  city           text check (char_length(city) <= 80),
  first_channel  text not null default 'website' check (first_channel in ('website','whatsapp','manual')),
  first_campaign text check (char_length(first_campaign) <= 200),
  phone_reviewed boolean not null default false,
  archived       boolean not null default false,
  notes          text check (char_length(notes) <= 4000)
);
create index customers_phone_idx on public.customers (phone);

-- A request from the website form or a WhatsApp conversation. Quantities here
-- are always the customer's estimate, never an order.
create table public.inquiries (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  customer_id     uuid not null references public.customers (id) on delete cascade,
  channel         text not null check (channel in ('website','whatsapp','manual')),
  status          text not null default 'new' check (status in ('new','contacted','qualified','won','lost')),
  business_type   text check (business_type in ('cafe','restaurant','factory')),
  categories      text[] not null default '{}' check (categories <@ array['dairy','eggs','poultry']),
  spend_band      text check (spend_band in ('lt5k','5k_20k','gt20k','unknown')),
  quantity_note   text check (char_length(quantity_note) <= 300),
  city            text check (char_length(city) <= 80),
  complete        boolean not null default false,
  wa_step         text check (wa_step in ('type','categories','quantity','city','done','human')),
  handoff         boolean not null default false,
  page            text check (char_length(page) <= 300),
  product         text check (product in ('dairy','eggs','poultry')),
  sector          text check (sector in ('cafe','restaurant','factory')),
  utm_source      text check (char_length(utm_source) <= 200),
  utm_medium      text check (char_length(utm_medium) <= 200),
  utm_campaign    text check (char_length(utm_campaign) <= 200),
  locale          text not null default 'ar' check (locale in ('en','ar')),
  consent_version text
);
create index inquiries_customer_idx on public.inquiries (customer_id, created_at desc);
create index inquiries_status_idx on public.inquiries (status, created_at desc);

-- The WhatsApp conversation behind an inquiry, so staff see partial ones too.
create table public.wa_messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  inquiry_id  uuid not null references public.inquiries (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  direction   text not null check (direction in ('in','out')),
  body        text not null check (char_length(body) <= 4096),
  wa_id       text unique
);
create index wa_messages_inquiry_idx on public.wa_messages (inquiry_id, created_at);

-- Confirmed orders, entered by staff. Never mixed with estimates.
create table public.customer_orders (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  customer_id   uuid not null references public.customers (id) on delete cascade,
  reference     text not null unique check (char_length(reference) <= 40),
  status        text not null default 'confirmed' check (status in ('confirmed','delivered','cancelled')),
  delivery_date date,
  total_sar     numeric(12,2) not null default 0 check (total_sar >= 0),
  notes         text check (char_length(notes) <= 2000)
);
create index customer_orders_customer_idx on public.customer_orders (customer_id, created_at desc);

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  order_id     uuid not null references public.customer_orders (id) on delete cascade,
  customer_id  uuid not null references public.customers (id) on delete cascade,
  category     text not null check (category in ('dairy','eggs','poultry')),
  product_name text not null check (char_length(product_name) between 1 and 160),
  quantity     numeric(12,2) not null check (quantity > 0),
  unit         text not null check (unit in ('tray','carton','litre','kg','piece','pack'))
);
create index order_items_order_idx on public.order_items (order_id);

-- Follow-up per customer and product. next date = manual_date (set by staff),
-- else last_delivery + interval_days (an estimate).
create table public.replenishments (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  customer_id       uuid not null references public.customers (id) on delete cascade,
  category          text not null check (category in ('dairy','eggs','poultry')),
  product_name      text not null check (char_length(product_name) between 1 and 160),
  interval_days     integer check (interval_days between 1 and 365),
  manual_date       date,
  last_delivery     date,
  last_contacted_on date,
  active            boolean not null default true,
  unique (customer_id, product_name)
);

-- Funnel events, kept apart: a click on WhatsApp is not an inbound message.
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  kind         text not null check (kind in ('whatsapp_click','whatsapp_inbound','website_submission','order_confirmed')),
  customer_id  uuid references public.customers (id) on delete set null,
  inquiry_id   uuid references public.inquiries (id) on delete set null,
  order_id     uuid references public.customer_orders (id) on delete set null,
  page         text check (char_length(page) <= 300),
  product      text check (product in ('dairy','eggs','poultry')),
  sector       text check (sector in ('cafe','restaurant','factory')),
  utm_source   text check (char_length(utm_source) <= 200),
  utm_medium   text check (char_length(utm_medium) <= 200),
  utm_campaign text check (char_length(utm_campaign) <= 200),
  referrer     text check (char_length(referrer) <= 300),
  session_id   text check (char_length(session_id) <= 64)
);
create index events_kind_idx on public.events (kind, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['customers','inquiries','customer_orders','replenishments'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
  foreach t in array array['customers','inquiries','wa_messages','customer_orders','order_items','replenishments','events'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "staff full access" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
