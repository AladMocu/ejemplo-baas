# POSTGRES

```sql
create extension if not exists pgcrypto;

create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  nombre text not null,
  fecha_creacion timestamptz not null default now()
);

alter table public.usuarios enable row level security;

-- Add a user_id that ties rows to the signed-in user
alter table public.usuarios
add column if not exists user_id uuid not null default auth.uid()
references auth.users(id) on delete cascade;

create index if not exists usuarios_email_idx on public.usuarios (email);
create index if not exists usuarios_user_id_idx on public.usuarios(user_id);

create policy "Users can update their own row"
on public.usuarios for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users can delete their own row"
on public.usuarios for delete to authenticated
using (user_id = auth.uid());

```