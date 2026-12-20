-- Brotes · esquema de Supabase. Pégalo en SQL Editor y pulsa "Run".
create table if not exists public.docs(
  path text primary key,
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  owner uuid not null default auth.uid(),
  updated_at timestamptz not null default now()
);
create index if not exists docs_col_idx on public.docs(col);

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  is_admin boolean not null default false
);

create or replace function public.new_profile() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,name) values(new.id,'Brote '||substr(new.id::text,1,4)) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_profile();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path=public as $$
  select coalesce((select is_admin from public.profiles where id=auth.uid()),false) $$;

alter table public.docs enable row level security;
alter table public.profiles enable row level security;

-- Lectura: foro y valoraciones para usuarios con sesión; lo privado solo su dueño.
create policy docs_select on public.docs for select to authenticated using (
  col in ('threads','posts','srat') or split_part(col,'/',3)=auth.uid()::text and col like 'data/users/%');
-- Escritura
create policy docs_insert on public.docs for insert to authenticated with check (
  owner=auth.uid() and (
    (col in ('threads','posts') and data->>'by'=auth.uid()::text)
    or (col='srat' and id=auth.uid()::text)
    or (col like 'data/users/%' and split_part(col,'/',3)=auth.uid()::text)));
create policy docs_update on public.docs for update to authenticated using (
  owner=auth.uid() or (col in ('threads','posts') and (public.is_admin() or col='threads'))
) with check (
  (owner=auth.uid() and (col in ('threads','posts','srat') or (col like 'data/users/%' and split_part(col,'/',3)=auth.uid()::text)))
  or (col in ('threads','posts') and public.is_admin())
  or col='threads');
create policy docs_delete on public.docs for delete to authenticated using (
  owner=auth.uid() or (col in ('threads','posts') and public.is_admin()));

-- Cualquiera con sesión puede actualizar solo el campo "last" de un hilo ajeno (para subirlo al responder).
create or replace function public.guard_threads() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.col='threads' and auth.uid()<>old.owner and not public.is_admin() then
    if (new.data - 'last') is distinct from (old.data - 'last') or new.owner<>old.owner or new.path<>old.path then
      raise exception 'solo puedes cambiar tus hilos';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_threads_t on public.docs;
create trigger guard_threads_t before update on public.docs for each row execute function public.guard_threads();

create policy prof_select on public.profiles for select to authenticated using (true);
create policy prof_update on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid() and is_admin=(select is_admin from public.profiles where id=auth.uid()));

-- Para ser administrador (moderar el foro), ejecuta una vez con tu correo:
-- update public.profiles set is_admin=true where id=(select id from auth.users where email='tu@correo.com');
