-- Sports Samaan Order Tracker: shared database
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to run again: it only creates what is missing.

-- ---------------------------------------------------------------------------
-- Team list. Only signed-in people whose email is in this table can read or
-- change any data, even if someone else manages to create a login.
-- ---------------------------------------------------------------------------
create table if not exists public.app_members (
  email      text primary key check (email = lower(email)),
  name       text,
  added_at   timestamptz not null default now()
);

create or replace function public.is_member()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Who is signed in, recorded on every row they create or change.
create or replace function public.current_email()
returns text language sql stable
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id                    uuid primary key default gen_random_uuid(),
  order_id              text not null unique,           -- e.g. SS-12345678, shown in the app
  order_date            date not null default current_date,
  customer_order_number integer,
  product               text,
  name                  text not null,
  address               text,
  landmark              text,
  pin                   text,
  city                  text,
  state                 text,
  mobile                text,
  email                 text,
  size                  text,
  amount                numeric(12,2) not null default 0,
  type                  text,
  platform              text,
  payment               text,
  status                text not null default 'Ordered'
                        check (status in ('Ordered','Shipped','Delivered','Cancelled','Returned')),
  label_saved           boolean not null default true,
  printed               boolean not null default false,
  created_at            timestamptz not null default now(),
  created_by_email      text not null default public.current_email(),
  updated_at            timestamptz not null default now(),
  updated_by_email      text not null default public.current_email()
);
create index if not exists orders_order_date_idx on public.orders (order_date desc, created_at desc);
create index if not exists orders_mobile_idx on public.orders (mobile);

-- ---------------------------------------------------------------------------
-- Google review records
-- ---------------------------------------------------------------------------
create table if not exists public.review_records (
  id                bigint generated always as identity primary key,
  name              text,
  mobile            text,
  order_id          text,
  status            text not null,
  note              text,
  created_at        timestamptz not null default now(),
  created_by_email  text not null default public.current_email()
);

-- ---------------------------------------------------------------------------
-- Courier delivery checks
-- ---------------------------------------------------------------------------
create table if not exists public.courier_checks (
  id                bigint generated always as identity primary key,
  courier           text,
  result            text,
  pickup            text,
  delivery          text,
  note              text,
  created_at        timestamptz not null default now(),
  created_by_email  text not null default public.current_email()
);

-- ---------------------------------------------------------------------------
-- Shared settings (pickup PIN, Google review link)
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  key               text primary key,
  value             text,
  updated_at        timestamptz not null default now(),
  updated_by_email  text not null default public.current_email()
);

-- Keep updated_at / updated_by_email correct on every change.
create or replace function public.touch_row()
returns trigger language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by_email := public.current_email();
  return new;
end $$;

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_row();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before insert or update on public.settings
  for each row execute function public.touch_row();

-- ---------------------------------------------------------------------------
-- Row level security: team members only
-- ---------------------------------------------------------------------------
alter table public.app_members    enable row level security;
alter table public.orders         enable row level security;
alter table public.review_records enable row level security;
alter table public.courier_checks enable row level security;
alter table public.settings       enable row level security;

drop policy if exists "members read team list" on public.app_members;
create policy "members read team list" on public.app_members
  for select to authenticated using (public.is_member());

do $$
declare t text;
begin
  foreach t in array array['orders','review_records','courier_checks','settings'] loop
    execute format('drop policy if exists "members full access" on public.%I', t);
    execute format(
      'create policy "members full access" on public.%I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- API permissions. New Supabase projects can be created with "Grant API access
-- to new tables automatically" switched off, so grant explicitly. Only signed-in
-- users get access; the row level security policies above still limit it to
-- people on the team list. Nothing is granted to anonymous visitors.
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select on public.app_members to authenticated;
grant select, insert, update, delete on public.orders, public.review_records,
  public.courier_checks, public.settings to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_member(), public.current_email() to authenticated;
revoke all on public.app_members, public.orders, public.review_records,
  public.courier_checks, public.settings from anon;

-- ---------------------------------------------------------------------------
-- Live updates: phones refresh when someone else changes data
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['orders','review_records','courier_checks','settings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Add your team (lower-case emails). Edit and run as needed, e.g.:
--   insert into public.app_members (email, name) values
--     ('owner@example.com', 'Owner'),
--     ('staff1@example.com', 'Staff 1');
-- Remove someone's access:
--   delete from public.app_members where email = 'staff1@example.com';
-- ---------------------------------------------------------------------------
