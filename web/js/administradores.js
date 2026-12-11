// Panel: quién puede administrar. La seguridad está en supabase/administradores.sql.
import { $, el, aviso } from './comun.js';

let db = null;

async function agregar(e) {
  e.preventDefault();
  const correo = e.target.correo.value.trim();
  const { data, error } = await db.rpc('admin_agregar', { correo });
  if (error) return aviso('No se pudo agregar: ' + error.message, true);
  if (data !== 'ok') return aviso(data, true);
  aviso(correo + ' ya es administrador.');
  e.target.reset();
  await cargarAdmins();
}

async function quitar(a) {
  if (!confirm(`¿Quitar el acceso de administrador a ${a.nombre || a.correo}?`)) return;
  const { error } = await db.rpc('admin_quitar', { cuenta: a.id });
  if (error) return aviso('No se pudo quitar: ' + error.message, true);
  await cargarAdmins();
}

export async function cargarAdmins(cliente = db) {
  db = cliente;
  const caja = $('#admins');
  const { data, error } = await db.rpc('admin_lista');
  if (error) {
    return caja.replaceChildren(el('h3', { className: 'subtitulo' }, 'Administradores'),
      el('p', { className: 'aviso-estado error' }, 'Falta activar esta sección en Supabase (supabase/administradores.sql).'));
  }
  const { data: { user } } = await db.auth.getUser();
  caja.replaceChildren(
    el('h3', { className: 'subtitulo' }, `Administradores (${data.length})`),
    el('ul', { className: 'filas' }, ...data.map((a) => el('li', {},
      el('div', {}, el('strong', {}, a.nombre || a.correo), el('span', {}, a.correo)),
      a.id === user?.id ? el('span', { className: 'nota' }, 'Tú')
        : el('button', { type: 'button', className: 'enlace borrar', onclick: () => quitar(a) }, 'Quitar')))),
    el('form', { className: 'tarjeta', onsubmit: agregar },
      el('label', {}, 'Agregar administrador por correo',
        el('input', { name: 'correo', type: 'email', required: true, placeholder: 'correo@ejemplo.com' })),
      el('small', { className: 'nota' }, 'La persona primero crea su cuenta en «Mi cuenta» y confirma el correo.'),
      el('p', {}, el('button', { type: 'submit', className: 'btn' }, 'Dar acceso'))));
}
