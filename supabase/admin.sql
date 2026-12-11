-- MEIAV: panel de administrador (web/admin.html) y contador de visitas.
-- Pegar completo en Supabase > SQL Editor > Run. Se puede correr más de una vez.
-- El enlace del panel NO da acceso por sí solo: hay que entrar con una cuenta que esté en "administradores".

create table if not exists public.administradores (
  id uuid primary key references auth.users on delete cascade
);
alter table public.administradores enable row level security;
revoke all on public.administradores from anon, authenticated;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.administradores where id = auth.uid()) $$;

-- Visitas: solo página y fecha. Sin IP, cookies ni datos de la persona.
create table if not exists public.visitas (
  id bigint generated always as identity primary key,
  pagina text not null check (char_length(pagina) <= 60),
  creado timestamptz not null default now()
);
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;
grant insert (pagina) on public.visitas to anon, authenticated;
drop policy if exists "contar visita" on public.visitas;
create policy "contar visita" on public.visitas for insert to anon, authenticated with check (true);

-- Visitas por día (hora de Colombia) y página
create or replace function public.admin_visitas()
returns table (dia date, pagina text, total bigint)
language sql stable security definer set search_path = ''
as $$
  select (v.creado at time zone 'America/Bogota')::date, v.pagina, count(*)
  from public.visitas v where public.es_admin()
  group by 1, 2 order by 1 desc, 2
$$;

-- Todas las cuentas, con su correo y estado
create or replace function public.admin_cuentas()
returns table (id uuid, nombre text, correo text, disciplina text, municipio text, bio text, enlace text,
               registro timestamptz, correo_confirmado boolean, ultimo_ingreso timestamptz,
               acepta_datos timestamptz, aprobado boolean)
language sql stable security definer set search_path = ''
as $$
  select u.id, p.nombre, u.email::text, p.disciplina, p.municipio, p.bio, p.enlace,
         u.created_at, u.email_confirmed_at is not null, u.last_sign_in_at, p.acepta_datos, p.aprobado
  from auth.users u left join public.perfiles p on p.id = u.id
  where public.es_admin()
  order by u.created_at desc
$$;

create or replace function public.admin_aprobar(cuenta uuid, valor boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  update public.perfiles set aprobado = valor where id = cuenta;
end $$;

revoke execute on function public.admin_visitas(), public.admin_cuentas(), public.admin_aprobar(uuid, boolean) from public, anon;
grant execute on function public.admin_visitas(), public.admin_cuentas(), public.admin_aprobar(uuid, boolean) to authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- El administrador lee todo
drop policy if exists "admin ve perfiles" on public.perfiles;
create policy "admin ve perfiles" on public.perfiles for select to authenticated using (public.es_admin());
drop policy if exists "admin ve obras" on public.obras;
create policy "admin ve obras" on public.obras for select to authenticated using (public.es_admin());
drop policy if exists "admin ve investigaciones" on public.investigaciones;
create policy "admin ve investigaciones" on public.investigaciones for select to authenticated using (public.es_admin());

grant select on public.solicitudes_taller to authenticated;
drop policy if exists "admin ve solicitudes" on public.solicitudes_taller;
create policy "admin ve solicitudes" on public.solicitudes_taller for select to authenticated using (public.es_admin());

-- Tabla del formulario antiguo "Teje con nosotros", si existe
do $$
begin
  if to_regclass('public.inscripciones') is not null then
    grant select on public.inscripciones to authenticated;
    drop policy if exists "admin ve inscripciones" on public.inscripciones;
    create policy "admin ve inscripciones" on public.inscripciones for select to authenticated using (public.es_admin());
  end if;
end $$;

-- Dar acceso de administrador. La cuenta ya debe existir (crearla en cuenta.html y confirmar el correo).
-- Cambiar el correo si el administrador es otro; repetir la instrucción para cada persona.
insert into public.administradores (id)
select id from auth.users where email = 'meiavfusagasuga@gmail.com' and email_confirmed_at is not null
on conflict do nothing;
