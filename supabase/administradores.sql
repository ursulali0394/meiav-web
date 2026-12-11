-- MEIAV: manejar administradores desde el panel (admin.html), sin volver al SQL Editor.
-- Requiere admin.sql. Pegar completo en Supabase > SQL Editor > Run. Se puede correr más de una vez.
-- La persona que se agrega debe haber creado su cuenta en cuenta.html y confirmado el correo.

-- Lista de administradores con su correo
create or replace function public.admin_lista()
returns table (id uuid, correo text, nombre text)
language sql stable security definer set search_path = ''
as $$
  select a.id, u.email::text, p.nombre
  from public.administradores a
  join auth.users u on u.id = a.id
  left join public.perfiles p on p.id = a.id
  where public.es_admin()
  order by u.email
$$;

-- Dar acceso por correo
create or replace function public.admin_agregar(correo text) returns text
language plpgsql security definer set search_path = ''
as $$
declare quien uuid;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  select id into quien from auth.users
    where lower(email) = lower(trim(correo)) and email_confirmed_at is not null;
  if quien is null then
    return 'No hay una cuenta confirmada con ese correo. Primero debe crearla en cuenta.html y confirmar el correo.';
  end if;
  insert into public.administradores (id) values (quien) on conflict do nothing;
  return 'ok';
end $$;

-- Quitar acceso (nadie se quita a sí mismo, para no dejar el panel sin administradores)
create or replace function public.admin_quitar(cuenta uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  if cuenta = auth.uid() then raise exception 'No puedes quitarte a ti mismo'; end if;
  delete from public.administradores where id = cuenta;
end $$;

revoke execute on function public.admin_lista(), public.admin_agregar(text), public.admin_quitar(uuid) from public, anon;
grant execute on function public.admin_lista(), public.admin_agregar(text), public.admin_quitar(uuid) to authenticated;
