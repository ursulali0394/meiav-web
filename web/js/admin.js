// Panel de administrador. La seguridad está en la base de datos (supabase/admin.sql), no aquí.
import { $, el, aviso, conectar, urlArchivo, enlaceSeguro } from './comun.js';
import { iniciarEditor } from './editor.js';
import { iniciarBloques } from './bloques.js';
import { cargarAdmins } from './administradores.js';

const db = await conectar();

const fecha = (v) => (v ? new Date(v).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const siNo = (v) => (v ? 'Sí' : 'No');

// Un texto que empieza por = + - @ se ejecutaría como fórmula en Excel
function csv(columnas, filas) {
  const celda = (v) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replaceAll('"', '""') + '"';
  };
  return [columnas.map(([titulo]) => celda(titulo)),
    ...filas.map((f) => columnas.map(([, valor]) => celda(valor(f))))].map((l) => l.join(',')).join('\r\n');
}

function descargar(nombre, texto) {
  const a = el('a', { href: URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv' })), download: nombre + '.csv' });
  a.click();
  URL.revokeObjectURL(a.href);
}

// columnas: [título, valor para CSV, contenido en pantalla (opcional)]
function bloque(id, titulo, columnas, filas, error) {
  const caja = $('#' + id);
  if (error) return caja.replaceChildren(el('h3', { className: 'subtitulo' }, titulo),
    el('p', { className: 'aviso-estado error' }, 'No se pudo cargar: ' + error.message));
  caja.replaceChildren(
    el('h3', { className: 'subtitulo' }, `${titulo} (${filas.length})`),
    filas.length
      ? el('div', { className: 'desplaza' }, el('table', {},
        el('thead', {}, el('tr', {}, ...columnas.map(([t]) => el('th', {}, t)))),
        el('tbody', {}, ...filas.map((f) => el('tr', {},
          ...columnas.map(([, valor, ver]) => el('td', {}, (ver ? ver(f) : valor(f)) ?? '')))))))
      : el('p', {}, 'Todavía no hay registros.'),
    filas.length ? el('button', { type: 'button', className: 'enlace', onclick: () => descargar(id, csv(columnas, filas)) }, 'Descargar CSV') : '');
}

async function aprobar(cuenta) {
  const valor = !cuenta.aprobado;
  if (!confirm(valor ? `¿Aprobar a ${cuenta.nombre}? Su perfil será público.` : `¿Quitar la aprobación a ${cuenta.nombre}?`)) return;
  const { error } = await db.rpc('admin_aprobar', { cuenta: cuenta.id, valor });
  if (error) return aviso('No se pudo completar: ' + error.message, true);
  await cargar();
}

async function cargar() {
  const lista = (tabla, columnas = '*') => db.from(tabla).select(columnas).order('creado', { ascending: false });
  // ponytail: Supabase entrega máximo 1000 filas por consulta; paginar si alguna lista llega ahí
  const [cuentas, solicitudes, inscripciones, obras, inv, visitas] = await Promise.all([
    db.rpc('admin_cuentas'),
    lista('solicitudes_taller'),
    lista('inscripciones'),
    lista('obras', '*, perfiles(nombre)'),
    lista('investigaciones', '*, perfiles(nombre)'),
    db.rpc('admin_visitas'),
  ]);

  const v = visitas.data ?? [];
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const hace7 = new Date(Date.now() - 6 * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const suma = (desde) => v.filter((f) => f.dia >= desde).reduce((t, f) => t + Number(f.total), 0);
  const dato = (n, texto) => el('article', { className: 'tarjeta' }, el('h3', {}, String(n)), el('p', {}, texto));
  $('#resumen').replaceChildren(
    dato(cuentas.data?.length ?? '—', 'cuentas registradas'),
    dato(cuentas.data?.filter((c) => !c.aprobado).length ?? '—', 'por aprobar'),
    dato(solicitudes.data?.length ?? '—', 'solicitudes de taller'),
    dato(visitas.error ? '—' : suma(hoy), 'visitas hoy'),
    dato(visitas.error ? '—' : suma(hace7), 'visitas en 7 días'),
    dato(visitas.error ? '—' : suma(''), 'visitas en total'));

  bloque('cuentas', 'Personas registradas', [
    ['Nombre', (c) => c.nombre],
    ['Correo', (c) => c.correo],
    ['Disciplina', (c) => c.disciplina],
    ['Municipio', (c) => c.municipio],
    ['Descripción', (c) => c.bio],
    ['Enlace', (c) => c.enlace, (c) => enlaceSeguro(c.enlace, 'Abrir')],
    ['Registro', (c) => fecha(c.registro)],
    ['Correo confirmado', (c) => siNo(c.correo_confirmado)],
    ['Último ingreso', (c) => fecha(c.ultimo_ingreso)],
    ['Autorizó datos', (c) => fecha(c.acepta_datos)],
    ['Aprobada', (c) => siNo(c.aprobado), (c) => el('span', {}, siNo(c.aprobado) + ' · ',
      el('button', { type: 'button', className: 'enlace', onclick: () => aprobar(c) }, c.aprobado ? 'Quitar' : 'Aprobar'))],
  ], cuentas.data ?? [], cuentas.error);

  bloque('solicitudes', 'Solicitudes de taller', [
    ['Fecha de envío', (s) => fecha(s.creado)],
    ['Institución', (s) => s.institucion],
    ['Municipio', (s) => s.municipio],
    ['Taller', (s) => s.taller],
    ['Público', (s) => s.publico],
    ['Participantes', (s) => s.participantes],
    ['Fecha deseada', (s) => s.fecha],
    ['Contacto', (s) => s.contacto],
  ], solicitudes.data ?? [], solicitudes.error);

  // La tabla del formulario antiguo puede no existir: en ese caso no se muestra
  if (inscripciones.data?.length) {
    const campos = Object.keys(inscripciones.data[0]).filter((c) => c !== 'id');
    bloque('inscripciones', 'Inscripciones (formulario anterior)',
      campos.map((c) => [c, (f) => (c === 'creado' ? fecha(f[c]) : f[c])]), inscripciones.data);
  }

  const archivo = (bucket, ruta) => ruta && el('a', { href: urlArchivo(db, bucket, ruta), target: '_blank', rel: 'noopener' }, 'Ver archivo');
  bloque('obras', 'Obras subidas', [
    ['Fecha', (o) => fecha(o.creado)],
    ['Autor', (o) => o.perfiles?.nombre],
    ['Título', (o) => o.titulo],
    ['Descripción', (o) => o.descripcion],
    ['Archivo', (o) => urlArchivo(db, 'portafolio', o.archivo), (o) => archivo('portafolio', o.archivo)],
  ], obras.data ?? [], obras.error);

  bloque('investigaciones', 'Investigaciones', [
    ['Fecha', (i) => fecha(i.creado)],
    ['Autor', (i) => i.perfiles?.nombre],
    ['Título', (i) => i.titulo],
    ['Año', (i) => i.anio],
    ['Resumen', (i) => i.resumen],
    ['PDF', (i) => i.archivo && urlArchivo(db, 'investigaciones', i.archivo), (i) => archivo('investigaciones', i.archivo)],
    ['Enlace', (i) => i.enlace, (i) => enlaceSeguro(i.enlace, 'Abrir')],
  ], inv.data ?? [], inv.error);

  bloque('visitas', 'Visitas por día y página', [
    ['Día', (f) => f.dia],
    ['Página', (f) => f.pagina],
    ['Visitas', (f) => f.total],
  ], v, visitas.error);
}

let yo = null;

async function entrar(sesion) {
  $('#entrada').hidden = Boolean(sesion);
  $('#sesion').hidden = !sesion;
  $('#panel').hidden = true;
  yo = sesion?.user.id ?? null;
  if (!sesion) return;
  const { data, error } = await db.rpc('es_admin');
  if (error) return aviso('Falta activar el panel en Supabase (supabase/admin.sql).', true);
  if (!data) return aviso('Esta cuenta no tiene acceso de administrador.', true);
  aviso('');
  $('#panel').hidden = false;
  await Promise.all([cargar(), iniciarEditor(db), iniciarBloques(db), cargarAdmins(db)]);
}

if (db) {
  $('#entrada').hidden = false;
  db.auth.onAuthStateChange((evento, sesion) => {
    // setTimeout: Supabase no permite hacer consultas dentro de este aviso
    if ((sesion?.user.id ?? null) !== yo) setTimeout(() => entrar(sesion), 0);
  });

  $('#f-ingreso').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    aviso('');
    const { error } = await db.auth.signInWithPassword({ email: d.get('correo'), password: d.get('clave') });
    if (error) aviso('No se pudo ingresar: ' + error.message, true);
    else e.target.reset();
  });
  $('#salir').addEventListener('click', async () => { await db.auth.signOut(); aviso(''); });
  $('#actualizar').addEventListener('click', cargar);
}
