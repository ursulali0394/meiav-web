-- MEIAV: perfiles, portafolios y repositorio de investigaciones.
-- Pegar completo en Supabase > SQL Editor > Run (una sola vez, en un proyecto nuevo).
-- Cada cuenta nueva queda SIN aprobar: para aprobarla, en Table Editor > perfiles,
-- cambiar la columna "aprobado" a true.

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 120),
  disciplina text check (char_length(disciplina) <= 120),
  municipio text check (char_length(municipio) <= 80),
  bio text check (char_length(bio) <= 2000),
  enlace text check (enlace is null or enlace ~* '^https://'),
  foto text,
  aprobado boolean not null default false,
  acepta_datos timestamptz,
  creado timestamptz not null default now()
);

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.perfiles on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 160),
  descripcion text check (char_length(descripcion) <= 1000),
  archivo text not null,
  creado timestamptz not null default now()
);

create table public.investigaciones (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references public.perfiles on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 200),
  resumen text check (char_length(resumen) <= 3000),
  anio int check (anio between 1950 and 2100),
  archivo text,
  enlace text check (enlace is null or enlace ~* '^https://'),
  creado timestamptz not null default now(),
  check (archivo is not null or enlace is not null)
);

-- ¿La cuenta está aprobada?
create function public.aprobado(quien uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select aprobado from public.perfiles where id = quien), false) $$;

-- Crea el perfil al registrarse
create function public.nuevo_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, acepta_datos)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'nombre'), ''), 'Sin nombre'), 120),
    case when new.raw_user_meta_data->>'acepta_datos' = 'true' then now() end
  );
  return new;
end $$;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.nuevo_perfil();

alter table public.perfiles enable row level security;
alter table public.obras enable row level security;
alter table public.investigaciones enable row level security;

-- Cada persona edita su perfil, pero NO puede aprobarse a sí misma
revoke insert, update, delete on public.perfiles from anon, authenticated;
grant update (nombre, disciplina, municipio, bio, enlace, foto) on public.perfiles to authenticated;

create policy "ver perfiles" on public.perfiles for select
  using (aprobado or id = (select auth.uid()));
create policy "editar mi perfil" on public.perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "ver obras" on public.obras for select
  using (public.aprobado(autor) or autor = (select auth.uid()));
create policy "subir obras" on public.obras for insert to authenticated
  with check (autor = (select auth.uid()) and public.aprobado(autor)
              and archivo like (select auth.uid())::text || '/%');
create policy "borrar mis obras" on public.obras for delete to authenticated
  using (autor = (select auth.uid()));

create policy "ver investigaciones" on public.investigaciones for select
  using (public.aprobado(autor) or autor = (select auth.uid()));
create policy "subir investigaciones" on public.investigaciones for insert to authenticated
  with check (autor = (select auth.uid()) and public.aprobado(autor)
              and (archivo is null or archivo like (select auth.uid())::text || '/%'));
create policy "borrar mis investigaciones" on public.investigaciones for delete to authenticated
  using (autor = (select auth.uid()));

-- Archivos: imágenes hasta 5 MB y PDF hasta 20 MB, cada quien en su carpeta
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portafolio', 'portafolio', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('investigaciones', 'investigaciones', true, 20971520, array['application/pdf']);

create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id in ('portafolio','investigaciones')
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and public.aprobado((select auth.uid())));
create policy "ver mi carpeta" on storage.objects for select to authenticated
  using (bucket_id in ('portafolio','investigaciones')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "borrar de mi carpeta" on storage.objects for delete to authenticated
  using (bucket_id in ('portafolio','investigaciones')
         and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Formularios de la portada: cualquiera puede enviar, nadie puede leer desde la web.
-- Las respuestas se revisan en Table Editor.
create table public.solicitudes_taller (
  id uuid primary key default gen_random_uuid(),
  institucion text not null check (char_length(institucion) between 1 and 160),
  municipio text not null check (char_length(municipio) <= 80),
  taller text not null check (char_length(taller) <= 120),
  publico text not null check (char_length(publico) <= 40),
  participantes int check (participantes between 1 and 2000),
  fecha date,
  contacto text not null check (char_length(contacto) between 7 and 160),
  creado timestamptz not null default now()
);

create table public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  correo text not null check (char_length(correo) <= 160 and correo like '%_@_%'),
  perfil text not null check (char_length(perfil) <= 40),
  colectivo text check (char_length(colectivo) <= 160),
  creado timestamptz not null default now()
);

alter table public.solicitudes_taller enable row level security;
alter table public.inscripciones enable row level security;

revoke all on public.solicitudes_taller, public.inscripciones from anon, authenticated;
grant insert (institucion, municipio, taller, publico, participantes, fecha, contacto)
  on public.solicitudes_taller to anon, authenticated;
grant insert (nombre, correo, perfil, colectivo)
  on public.inscripciones to anon, authenticated;

create policy "enviar solicitud" on public.solicitudes_taller for insert to anon, authenticated with check (true);
create policy "enviar inscripción" on public.inscripciones for insert to anon, authenticated with check (true);

-- Permisos de las cuentas (los proyectos nuevos de Supabase no los dan solos).
-- Las reglas de arriba siguen decidiendo qué filas ve o cambia cada persona.
grant select on public.perfiles, public.obras, public.investigaciones to anon, authenticated;
grant insert, delete on public.obras, public.investigaciones to authenticated;
