-- Run once in Supabase SQL Editor after migrate.sql + grants.sql
-- Makes product IDs text (match catalogue), adds email outbox, relaxes inserts for server flows

-- 1) Product FKs → text ids matching app catalogue
alter table public.designs drop constraint if exists designs_product_id_fkey;
alter table public.orders drop constraint if exists orders_product_id_fkey;

alter table public.products
  alter column id drop default;

alter table public.products
  alter column id type text using id::text;

alter table public.designs
  alter column product_id type text using product_id::text;

alter table public.orders
  alter column product_id type text using product_id::text;

alter table public.designs
  add constraint designs_product_id_fkey
  foreign key (product_id) references public.products(id);

alter table public.orders
  add constraint orders_product_id_fkey
  foreign key (product_id) references public.products(id);

-- 2) Email outbox (order / proof / completion notifications)
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body text not null,
  template text,
  meta jsonb not null default '{}'::jsonb,
  status text not null default 'queued',
  provider_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

alter table public.email_outbox enable row level security;
drop policy if exists "Admin read email outbox" on public.email_outbox;
create policy "Admin read email outbox" on public.email_outbox
  for select using (public.is_admin());

grant select, insert, update, delete on public.email_outbox to service_role, authenticated;

-- 3) Allow authenticated customers to write their own order events / invoices
drop policy if exists "Admin write events" on public.order_events;
create policy "Write own order events" on public.order_events
  for insert with check (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

drop policy if exists "Insert invoices" on public.invoices;
create policy "Insert invoices" on public.invoices
  for insert with check (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- 4) Profile insert for trigger safety
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id or public.is_admin());

-- 5) Update handle_new_user to keep company from metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, company, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'company',
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'customer')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    company = coalesce(excluded.company, public.profiles.company);
  return new;
end;
$$;
