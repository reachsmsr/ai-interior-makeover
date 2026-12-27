-- Run in the Supabase SQL Editor.
create table if not exists public.makeovers (
  id uuid primary key,
  created_at timestamptz not null default now(),
  is_public boolean not null default false,
  metadata jsonb not null
);
alter table public.makeovers enable row level security;
-- No client policies. The app accesses this table through its server key.
revoke all on public.makeovers from anon, authenticated;
grant all on public.makeovers to service_role;
create index if not exists makeovers_public_created_idx
  on public.makeovers (created_at desc) where is_public = true;

insert into storage.buckets (id, name, public)
values ('makeover-images', 'makeover-images', false)
on conflict (id) do update set public = false;
