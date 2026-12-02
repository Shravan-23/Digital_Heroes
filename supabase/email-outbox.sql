-- Optional but recommended: email notification outbox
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

grant select, insert, update, delete on public.email_outbox to service_role, authenticated, anon;
