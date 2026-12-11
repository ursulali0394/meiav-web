// Editor de contenido del panel: blog, agenda y convocatorias (tabla "publicaciones").
// La seguridad está en supabase/contenido.sql: solo una cuenta administradora puede guardar.
import { $, el, aviso, urlArchivo } from './comun.js';

const SECCIONES = { blog: 'Blog', agenda: 'Agenda', convocatorias: 'Convocatorias' };
const AYUDA = {
  blog: 'Fecha del evento o la noticia. Etiqueta: Noticia, Evento, Memoria…',
  agenda: 'La fecha sale en el recuadro amarillo; cuando pasa, el evento se oculta solo. En «Línea corta» pon hora y lugar.',
  convocatorias: 'La fecha es el cierre; cuando pasa, la convocatoria se oculta sola. En «Línea corta» pon quién convoca.',
};
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

let db = null;
let editando = null; // publicación que se está editando, o null si es nueva

const campo = (texto, control, nota) => el('label', {}, texto, control, nota && el('small', { className: 'nota' }, nota));
const vacio = (v) => (typeof v === 'string' && v.trim() === '' ? null : typeof v === 'string' ? v.trim() : v);

function formulario() {
  const f = el('form', { id: 'f-contenido', className: 'tarjeta hilo' },
    el('h3', { id: 'f-contenido-titulo' }, 'Nueva publicación'),
    campo('Sección', el('select', { name: 'seccion', required: true },
      ...Object.entries(SECCIONES).map(([v, t]) => el('option', { value: v }, t)))),
    el('p', { id: 'f-contenido-ayuda', className: 'nota' }),
    campo('Título', el('input', { name: 'titulo', required: true, maxLength: 200 })),
    campo('Fecha', el('input', { name: 'fecha', type: 'date' })),
    campo('Etiqueta (opcional)', el('input', { name: 'etiqueta', maxLength: 40, placeholder: 'Noticia, Evento…' })),
    campo('Línea corta (opcional)', el('input', { name: 'detalle', maxLength: 300, placeholder: 'Ej.: 3:00 p. m. · VIOS, Calle 17A # 13-15' })),
    campo('Texto (opcional)', el('textarea', { name: 'cuerpo', rows: 7, maxLength: 10000 }), 'Deja una línea en blanco entre párrafos. En la agenda y las convocatorias no se muestra.'),
    campo('Imagen (opcional, JPG, PNG o WEBP, hasta 5 MB)', el('input', { name: 'imagen', type: 'file', accept: TIPOS.join(',') }), 'Solo se muestra en el blog.'),
    el('div', { id: 'f-contenido-imagen' }),
    campo('Enlace (opcional, debe empezar por https://)', el('input', { name: 'enlace', type: 'url', pattern: 'https://.*', placeholder: 'https://' })),
    campo('Texto del botón del enlace (opcional)', el('input', { name: 'enlace_texto', maxLength: 60, placeholder: 'Ver más, Inscribirse, Ver bases…' })),
    el('label', { className: 'casilla' }, el('input', { name: 'publicado', type: 'checkbox', checked: true }), 'Publicado (si lo desmarcas, queda guardado pero no se ve en la página)'),
    el('p', {},
      el('button', { type: 'submit', className: 'btn' }, 'Guardar'),
      el('button', { type: 'button', className: 'enlace', id: 'f-contenido-cancelar', hidden: true, onclick: () => limpiar() }, 'Cancelar edición')));
  f.seccion.addEventListener('change', () => { $('#f-contenido-ayuda').textContent = AYUDA[f.seccion.value]; });
  f.addEventListener('submit', guardar);
  return f;
}

function limpiar() {
  const f = $('#f-contenido');
  editando = null;
  f.reset();
  f.publicado.checked = true;
  $('#f-contenido-titulo').textContent = 'Nueva publicación';
  $('#f-contenido-cancelar').hidden = true;
  $('#f-contenido-imagen').replaceChildren();
  $('#f-contenido-ayuda').textContent = AYUDA[f.seccion.value];
}

function editar(p) {
  const f = $('#f-contenido');
  limpiar();
  editando = p;
  for (const n of ['seccion', 'titulo', 'fecha', 'etiqueta', 'detalle', 'cuerpo', 'enlace', 'enlace_texto']) f[n].value = p[n] ?? '';
  f.publicado.checked = p.publicado;
  $('#f-contenido-titulo').textContent = 'Editar: ' + p.titulo;
  $('#f-contenido-cancelar').hidden = false;
  $('#f-contenido-ayuda').textContent = AYUDA[p.seccion];
  if (p.imagen) {
    $('#f-contenido-imagen').replaceChildren(el('p', { className: 'nota' },
      el('img', { src: urlArchivo(db, 'contenido', p.imagen), alt: '', style: 'max-width:180px;border-radius:8px;display:block;margin-bottom:6px' }),
      el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'quitar_imagen' }), 'Quitar la imagen')));
  }
  f.scrollIntoView({ behavior: 'smooth' });
}

async function guardar(e) {
  e.preventDefault();
  const f = e.target;
  const boton = f.querySelector('[type=submit]');
  const archivo = f.imagen.files[0];
  if (archivo && (!TIPOS.includes(archivo.type) || archivo.size > 5242880)) return aviso('La imagen debe ser JPG, PNG o WEBP y pesar máximo 5 MB.', true);

  const datos = {
    seccion: f.seccion.value,
    titulo: vacio(f.titulo.value),
    fecha: vacio(f.fecha.value),
    etiqueta: vacio(f.etiqueta.value),
    detalle: vacio(f.detalle.value),
    cuerpo: vacio(f.cuerpo.value),
    enlace: vacio(f.enlace.value),
    enlace_texto: vacio(f.enlace_texto.value),
    publicado: f.publicado.checked,
    editado: new Date().toISOString(),
  };
  const anterior = editando?.imagen ?? null;
  const quitar = f.quitar_imagen?.checked;

  boton.disabled = true;
  try {
    if (archivo) {
      const ruta = crypto.randomUUID() + '.' + archivo.type.split('/')[1].replace('jpeg', 'jpg');
      const { error } = await db.storage.from('contenido').upload(ruta, archivo, { contentType: archivo.type });
      if (error) throw error;
      datos.imagen = ruta;
    } else if (quitar) datos.imagen = null;

    const { error } = editando
      ? await db.from('publicaciones').update(datos).eq('id', editando.id)
      : await db.from('publicaciones').insert(datos);
    if (error) {
      if (datos.imagen) await db.storage.from('contenido').remove([datos.imagen]);
      throw error;
    }
    if (anterior && datos.imagen !== undefined && datos.imagen !== anterior) await db.storage.from('contenido').remove([anterior]);
    aviso(editando ? 'Cambios guardados. Ya se ven en la página.' : 'Publicación guardada.' + (datos.publicado ? ' Ya se ve en la página.' : ''));
    limpiar();
    await listar();
  } catch (err) {
    aviso('No se pudo guardar: ' + err.message, true);
  } finally {
    boton.disabled = false;
  }
}

async function cambiarPublicado(p) {
  const { error } = await db.from('publicaciones').update({ publicado: !p.publicado, editado: new Date().toISOString() }).eq('id', p.id);
  if (error) return aviso('No se pudo cambiar: ' + error.message, true);
  await listar();
}

async function borrar(p) {
  if (!confirm(`¿Borrar «${p.titulo}»? No se puede deshacer. Si solo quieres ocultarla, usa «Ocultar».`)) return;
  const { error } = await db.from('publicaciones').delete().eq('id', p.id);
  if (error) return aviso('No se pudo borrar: ' + error.message, true);
  if (p.imagen) await db.storage.from('contenido').remove([p.imagen]);
  if (editando?.id === p.id) limpiar();
  await listar();
}

async function listar() {
  const { data, error } = await db.from('publicaciones').select('*')
    .order('seccion').order('fecha', { ascending: false, nullsFirst: false }).order('creado', { ascending: false });
  const caja = $('#contenido-lista');
  if (error) {
    return caja.replaceChildren(el('p', { className: 'aviso-estado error' },
      'No se pudo cargar el contenido. ¿Ya se corrió supabase/contenido.sql? (' + error.message + ')'));
  }
  const fecha = (f) => (f ? new Date(f + 'T12:00:00').toLocaleDateString('es-CO', { dateStyle: 'medium' }) : '');
  caja.replaceChildren(
    el('h3', { className: 'subtitulo' }, `Publicaciones (${data.length})`),
    data.length
      ? el('div', { className: 'desplaza' }, el('table', {},
        el('thead', {}, el('tr', {}, ...['Sección', 'Fecha', 'Título', 'Estado', ''].map((t) => el('th', {}, t)))),
        el('tbody', {}, ...data.map((p) => el('tr', {},
          el('td', {}, SECCIONES[p.seccion]),
          el('td', {}, fecha(p.fecha)),
          el('td', {}, p.titulo),
          el('td', {}, p.publicado ? 'Publicada' : 'Oculta'),
          el('td', {},
            el('button', { type: 'button', className: 'enlace', onclick: () => editar(p) }, 'Editar'), ' · ',
            el('button', { type: 'button', className: 'enlace', onclick: () => cambiarPublicado(p) }, p.publicado ? 'Ocultar' : 'Publicar'), ' · ',
            el('button', { type: 'button', className: 'enlace borrar', onclick: () => borrar(p) }, 'Borrar')))))))
      : el('p', {}, 'Todavía no hay publicaciones. Lo que ya estaba escrito en la página sigue igual; lo nuevo aparece encima.'));
}

export async function iniciarEditor(cliente) {
  db = cliente;
  if (!$('#f-contenido')) {
    $('#contenido').replaceChildren(
      el('h3', { className: 'subtitulo' }, 'Contenido de la página'),
      el('p', {}, 'Agrega o cambia entradas del blog, eventos de la agenda y convocatorias. Lo que guardes aparece en la página al instante, sin tocar el código.'),
      formulario(),
      el('div', { id: 'contenido-lista' }));
    limpiar();
  }
  await listar();
}
