-- MEIAV: más cosas editables desde el panel.
--   1. Videos de YouTube o Instagram en el blog (solo el enlace; no se sube video).
--   2. Galería: varias fotos por entrada del blog.
--   3. Equipo de la Mesa, fichas didácticas y talleres como tarjetas editables.
--   4. Textos y fotos fijos de la página (tabla "bloques": clave -> valor).
-- Requiere haber corrido antes admin.sql y contenido.sql.
-- Pegar completo en Supabase > SQL Editor > Run. Se puede correr más de una vez.

-- 1, 2 y 3: columnas nuevas en publicaciones
alter table public.publicaciones add column if not exists video text;
alter table public.publicaciones add column if not exists galeria text[] not null default '{}';
alter table public.publicaciones add column if not exists orden integer not null default 0;
alter table public.publicaciones add column if not exists grupo text;

alter table public.publicaciones drop constraint if exists publicaciones_video_check;
alter table public.publicaciones add constraint publicaciones_video_check
  check (video is null or (video ~* '^https://' and char_length(video) <= 500));
alter table public.publicaciones drop constraint if exists publicaciones_galeria_check;
alter table public.publicaciones add constraint publicaciones_galeria_check
  check (cardinality(galeria) <= 20);
alter table public.publicaciones drop constraint if exists publicaciones_grupo_check;
alter table public.publicaciones add constraint publicaciones_grupo_check
  check (char_length(grupo) <= 100);

-- Secciones nuevas: equipo, fichas y talleres
alter table public.publicaciones drop constraint if exists publicaciones_seccion_check;
alter table public.publicaciones add constraint publicaciones_seccion_check
  check (seccion in ('blog', 'agenda', 'convocatorias', 'equipo', 'fichas', 'talleres'));

-- 4: textos y fotos fijos. Si una clave no tiene fila, la página muestra lo que trae index.html.
create table if not exists public.bloques (
  clave text primary key check (clave ~ '^[a-z0-9_.]{1,60}$'),
  valor text not null check (char_length(valor) <= 5000),
  editado timestamptz not null default now()
);

alter table public.bloques enable row level security;
revoke all on public.bloques from anon, authenticated;
grant select on public.bloques to anon, authenticated;
grant insert, update, delete on public.bloques to authenticated;

drop policy if exists "ver bloques" on public.bloques;
create policy "ver bloques" on public.bloques for select using (true);
drop policy if exists "admin crea bloques" on public.bloques;
create policy "admin crea bloques" on public.bloques for insert to authenticated
  with check (public.es_admin());
drop policy if exists "admin edita bloques" on public.bloques;
create policy "admin edita bloques" on public.bloques for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin borra bloques" on public.bloques;
create policy "admin borra bloques" on public.bloques for delete to authenticated
  using (public.es_admin());

-- Comprobación: debe devolver 4 columnas nuevas y la tabla bloques
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'publicaciones' and column_name in ('video', 'galeria', 'orden', 'grupo')
union all
select 'tabla bloques' where to_regclass('public.bloques') is not null;
