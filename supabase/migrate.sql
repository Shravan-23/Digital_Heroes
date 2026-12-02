-- Digital Heroes Web-to-Print · Schema v1.0
-- Run in a fresh Supabase SQL editor, then seed.sql

create extension if not exists "pgcrypto";

-- ─── Roles / profiles ───────────────────────────────────────────
create type public.user_role as enum ('customer', 'admin');
create type public.order_status as enum (
  'quote', 'order', 'artwork', 'proof', 'production', 'completed', 'cancelled'
);
create type public.proof_status as enum (
  'pending', 'changes_requested', 'approved', 'rejected'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  company text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Product catalogue (parameter-driven) ───────────────────────
create table public.product_divisions (
  id text primary key,
  name text not null,
  tagline text not null,
  description text not null,
  accent text not null default '#FF5A1F',
  sort_order int not null default 0,
  gallery_images jsonb not null default '[]'::jsonb
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  division_id text not null references public.product_divisions(id),
  slug text not null unique,
  name text not null,
  description text not null,
  base_price numeric(10,2) not null,
  -- size options: [{ id, label, width_mm, height_mm, price_factor }]
  size_options jsonb not null default '[]'::jsonb,
  -- material options: [{ id, label, price_factor }]
  material_options jsonb not null default '[]'::jsonb,
  orientation_options jsonb not null default '["portrait","landscape"]'::jsonb,
  -- volume tiers: [{ min_qty, discount_pct }]
  volume_discounts jsonb not null default '[]'::jsonb,
  min_qty int not null default 1,
  max_qty int not null default 10000,
  -- print area relative to artboard (0-1)
  print_area jsonb not null default '{"x":0.08,"y":0.08,"w":0.84,"h":0.84}'::jsonb,
  bleed_mm numeric(6,2) not null default 3,
  dpi int not null default 300,
  supports_variable_data boolean not null default false,
  template jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ─── Designs (saved artwork) ────────────────────────────────────
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id),
  name text not null,
  config jsonb not null default '{}'::jsonb,
  canvas_json jsonb not null default '{}'::jsonb,
  preview_url text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Orders ─────────────────────────────────────────────────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id),
  product_id uuid not null references public.products(id),
  design_id uuid references public.designs(id),
  status public.order_status not null default 'quote',
  -- configuration snapshot
  config jsonb not null default '{}'::jsonb,
  quantity int not null,
  unit_price numeric(10,2) not null,
  discount_pct numeric(5,2) not null default 0,
  subtotal numeric(10,2) not null,
  tax_pct numeric(5,2) not null default 20,
  tax_amount numeric(10,2) not null,
  total numeric(10,2) not null,
  currency text not null default 'GBP',
  -- payment
  payment_status text not null default 'pending',
  stripe_session_id text,
  paid_at timestamptz,
  -- production
  files_unlocked boolean not null default false,
  production_notes text,
  -- xero-ready shape
  accounting_payload jsonb,
  -- variable data
  variable_data_csv text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_user_idx on public.orders(user_id);
create index orders_status_idx on public.orders(status);
create index orders_created_idx on public.orders(created_at desc);

-- ─── Proofs (versioned) ─────────────────────────────────────────
create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  version int not null,
  status public.proof_status not null default 'pending',
  preview_url text,
  canvas_json jsonb not null default '{}'::jsonb,
  change_request text,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique(order_id, version)
);

-- ─── Print files ────────────────────────────────────────────────
create table public.print_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  file_type text not null, -- pdf | png | csv_zip
  file_name text not null,
  storage_path text not null,
  file_size int,
  created_at timestamptz not null default now()
);

-- ─── Order status history ───────────────────────────────────────
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text,
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ─── Invoices ───────────────────────────────────────────────────
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade unique,
  invoice_number text not null unique,
  issued_at timestamptz not null default now(),
  pdf_path text,
  line_items jsonb not null default '[]'::jsonb
);

-- ─── Auth trigger ───────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'customer')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── RLS ────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_divisions enable row level security;
alter table public.designs enable row level security;
alter table public.orders enable row level security;
alter table public.proofs enable row level security;
alter table public.print_files enable row level security;
alter table public.order_events enable row level security;
alter table public.invoices enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Profiles
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- Catalogue public read
create policy "Public read divisions" on public.product_divisions for select using (true);
create policy "Public read products" on public.products for select using (is_active = true or public.is_admin());
create policy "Admin manage products" on public.products for all using (public.is_admin());
create policy "Admin manage divisions" on public.product_divisions for all using (public.is_admin());

-- Designs
create policy "Own designs" on public.designs for all using (auth.uid() = user_id or public.is_admin());

-- Orders
create policy "Own orders read" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Own orders insert" on public.orders for insert with check (auth.uid() = user_id);
create policy "Own orders update limited" on public.orders for update using (auth.uid() = user_id or public.is_admin());

-- Proofs
create policy "Own proofs" on public.proofs for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "Customer update proofs" on public.proofs for update using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "Insert proofs" on public.proofs for insert with check (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);

-- Print files — customers never see production paths via RLS for production types
create policy "Print files admin" on public.print_files for all using (public.is_admin());
create policy "Customer proof previews only" on public.print_files for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and o.user_id = auth.uid() and o.files_unlocked = true
  ) = false and false -- customers download via signed API after approval for invoices only
);

-- Events / invoices
create policy "Own events" on public.order_events for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "Admin write events" on public.order_events for insert with check (public.is_admin());
create policy "Own invoices" on public.invoices for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);

-- Storage buckets (run in dashboard or via API)
-- insert into storage.buckets (id, name, public) values ('designs', 'designs', true);
-- insert into storage.buckets (id, name, public) values ('print-files', 'print-files', false);
-- insert into storage.buckets (id, name, public) values ('proofs', 'proofs', true);
-- Seed divisions & products after schema.sql
-- Profiles for admin/customer should be created via Auth signup,
-- then promote admin with:
--   update profiles set role = 'admin' where email = 'admin@digitalheroes.print';

insert into public.product_divisions (id, name, tagline, description, accent, sort_order, gallery_images)
values
  ('labels', 'Labels & Stickers', 'Die-cut, roll or sheet — sized to the job.', 'Vinyl, paper and specialty stocks with parameter-driven sizing.', '#FF5A1F', 1, '[]'),
  ('race', 'Race & Event Numbers', 'Variable data that actually fits the plate.', 'Bulk race plates with CSV merge and shrink-to-fit numbering.', '#1F6FEB', 2, '[]'),
  ('mtb', 'MTB Boards', 'Course boards built for weather and impact.', 'Large-format trail and event boards.', '#0F7B4B', 3, '[]'),
  ('stamps', 'Stamps', 'Custom rubber & self-inking marks.', 'Text and logo stamps with fixed imprint areas.', '#7C3AED', 4, '[]'),
  ('trophies', 'Trophies', 'Plates, columns and engraved awards.', 'Trophy plates and acrylic awards.', '#B45309', 5, '[]'),
  ('laser', 'Laser-cut Work', 'Precision cut paths from clean artwork.', 'Acrylic, wood and card laser jobs.', '#0E7490', 6, '[]')
on conflict (id) do nothing;

-- Products are also seeded from the Next.js catalogue for the demo data layer.
-- Mirror key products into Supabase when deploying for production persistence.
