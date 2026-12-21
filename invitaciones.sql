-- Brotes · invitaciones y permisos del foro. Pégalo en SQL Editor y pulsa "Run" (después de supabase.sql).
-- Se puede ejecutar varias veces sin problema.

-- Permisos (por defecto, nadie): invitar a otras personas y escribir en el foro
alter table public.profiles add column if not exists can_invite boolean not null default false;
alter table public.profiles add column if not exists can_write boolean not null default false;

create or replace function public.can_write() returns boolean
language sql stable security definer set search_path=public as $$
  select coalesce((select can_write or is_admin from public.profiles where id=auth.uid()),false) $$;

-- Foro: solo escribe quien tiene permiso (leer sigue abierto a quien tiene sesión)
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  owner=auth.uid() and (
    (col in ('threads','posts') and data->>'by'=auth.uid()::text and public.can_write())
    or (col='srat' and id=auth.uid()::text)
    or (col like 'data/users/%' and split_part(col,'/',3)=auth.uid()::text)));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated using (
  owner=auth.uid() or (col in ('threads','posts') and public.is_admin()) or (col='threads' and public.can_write())
) with check (
  (owner=auth.uid() and (col in ('threads','posts','srat') or (col like 'data/users/%' and split_part(col,'/',3)=auth.uid()::text)))
  or (col in ('threads','posts') and public.is_admin())
  or (col='threads' and public.can_write()));

-- Nadie puede darse permisos a sí mismo
drop policy if exists prof_update on public.profiles;
create policy prof_update on public.profiles for update to authenticated
  using (id=auth.uid())
  with check (id=auth.uid()
    and is_admin=(select p.is_admin from public.profiles p where p.id=auth.uid())
    and can_invite=(select p.can_invite from public.profiles p where p.id=auth.uid())
    and can_write=(select p.can_write from public.profiles p where p.id=auth.uid()));

-- Registro de invitaciones (solo lo escribe la función "invitar")
create table if not exists public.invites(
  id bigserial primary key,
  inviter uuid not null references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists invites_email_uq on public.invites(lower(email));
create index if not exists invites_inviter_idx on public.invites(inviter);
alter table public.invites enable row level security;
drop policy if exists inv_select on public.invites;
create policy inv_select on public.invites for select to authenticated
  using (inviter=auth.uid() or public.is_admin());

-- Máximo 3 invitaciones por persona (la administradora no tiene límite)
create or replace function public.invites_cap() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.inviter::text));
  if not coalesce((select is_admin from profiles where id=new.inviter),false) then
    if not coalesce((select can_invite from profiles where id=new.inviter),false) then
      raise exception 'permiso';
    end if;
    if (select count(*) from invites where inviter=new.inviter) >= 3 then
      raise exception 'cupo';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists invites_cap_t on public.invites;
create trigger invites_cap_t before insert on public.invites for each row execute function public.invites_cap();

-- Solo para la administradora: lista de personas y permisos
drop function if exists public.admin_users();
create or replace function public.admin_users()
returns table(id uuid, email text, name text, can_invite boolean, can_write boolean, is_admin boolean, used int)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'solo administradora'; end if;
  return query
    select u.id, u.email::text, coalesce(p.name,''), coalesce(p.can_invite,false), coalesce(p.can_write,false), coalesce(p.is_admin,false),
           (select count(*)::int from invites i where i.inviter=u.id)
    from auth.users u left join profiles p on p.id=u.id
    order by u.created_at;
end $$;

create or replace function public.set_can_invite(uid uuid, v boolean) returns void
language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'solo administradora'; end if;
  update profiles set can_invite=v where id=uid;
end $$;

create or replace function public.set_can_write(uid uuid, v boolean) returns void
language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'solo administradora'; end if;
  update profiles set can_write=v where id=uid;
end $$;

revoke all on function public.set_can_write(uuid,boolean) from public, anon;
grant execute on function public.set_can_write(uuid,boolean) to authenticated;
revoke all on function public.admin_users() from public, anon;
revoke all on function public.set_can_invite(uuid,boolean) from public, anon;
revoke all on function public.invites_cap() from public, anon, authenticated;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.set_can_invite(uuid,boolean) to authenticated;
