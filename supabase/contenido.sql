-- MEIAV: contenido editable desde el panel (blog, agenda y convocatorias).
-- Requiere haber corrido antes admin.sql (usa public.es_admin()).
-- Pegar completo en Supabase > SQL Editor > Run. Se puede correr más de una vez.

create table if not exists public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  seccion text not null check (seccion in ('blog', 'agenda', 'convocatorias')),
  etiqueta text check (char_length(etiqueta) <= 40),
  titulo text not null check (char_length(titulo) between 1 and 200),
  fecha date,
  detalle text check (char_length(detalle) <= 300),
  cuerpo text check (char_length(cuerpo) <= 10000),
  imagen text,
  enlace text check (enlace is null or enlace ~* '^https://'),
  enlace_texto text check (char_length(enlace_texto) <= 60),
  publicado boolean not null default true,
  creado timestamptz not null default now(),
  editado timestamptz not null default now()
);

alter table public.publicaciones enable row level security;
revoke all on public.publicaciones from anon, authenticated;
grant select on public.publicaciones to anon, authenticated;
grant insert, update, delete on public.publicaciones to authenticated;

-- Cualquiera ve lo publicado; solo el administrador ve borradores y edita
drop policy if exists "ver publicaciones" on public.publicaciones;
create policy "ver publicaciones" on public.publicaciones for select
  using (publicado or public.es_admin());
drop policy if exists "admin crea publicaciones" on public.publicaciones;
create policy "admin crea publicaciones" on public.publicaciones for insert to authenticated
  with check (public.es_admin());
drop policy if exists "admin edita publicaciones" on public.publicaciones;
create policy "admin edita publicaciones" on public.publicaciones for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin borra publicaciones" on public.publicaciones;
create policy "admin borra publicaciones" on public.publicaciones for delete to authenticated
  using (public.es_admin());

-- Imágenes del contenido: públicas, hasta 5 MB, solo el administrador sube o borra
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contenido', 'contenido', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "admin sube contenido" on storage.objects;
create policy "admin sube contenido" on storage.objects for insert to authenticated
  with check (bucket_id = 'contenido' and public.es_admin());
drop policy if exists "admin ve contenido" on storage.objects;
create policy "admin ve contenido" on storage.objects for select to authenticated
  using (bucket_id = 'contenido' and public.es_admin());
drop policy if exists "admin borra contenido" on storage.objects;
create policy "admin borra contenido" on storage.objects for delete to authenticated
  using (bucket_id = 'contenido' and public.es_admin());
