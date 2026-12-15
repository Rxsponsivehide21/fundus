-- Storage for chat sessions, managed only by the Edge Function service role.
create table if not exists public.kv_store_3f69e9c8 (
  key text primary key,
  value jsonb not null
);

alter table public.kv_store_3f69e9c8 enable row level security;
revoke all on table public.kv_store_3f69e9c8 from anon, authenticated;
grant all on table public.kv_store_3f69e9c8 to service_role;

-- Store explicit administrator grants in Supabase, managed only by trusted server code.
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
revoke all on table public.user_roles from anon, authenticated;
grant all on table public.user_roles to service_role;
