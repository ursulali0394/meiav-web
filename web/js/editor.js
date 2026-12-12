// Editor de contenido del panel (tabla "publicaciones"): blog, agenda, convocatorias,
// equipo de la Mesa, fichas didácticas y talleres.
// La seguridad está en supabase/contenido.sql y contenido_extra.sql: solo una cuenta administradora puede guardar.
import { $, el, aviso } from './comun.js';
import { foto, esDeLaPagina, leerVideo, video } from './medios.js';

const SECCIONES = {
  blog: 'Blog', agenda: 'Agenda', convocatorias: 'Convocatorias',
  equipo: 'Equipo de la Mesa', fichas: 'Fichas didácticas', talleres: 'Talleres',
};
const LISTAS = ['equipo', 'fichas', 'talleres']; // reemplazan las tarjetas de la página
const AYUDA = {
  blog: 'Fecha del evento o la noticia. Etiqueta: Noticia, Evento, Memoria…',
  agenda: 'La fecha sale en el recuadro amarillo; cuando pasa, el evento se oculta solo. En «Línea corta» pon hora y lugar.',
  convocatorias: 'La fecha es el cierre; cuando pasa, la convocatoria se oculta sola. En «Línea corta» pon quién convoca.',
  equipo: 'Cada persona es una tarjeta en «Las manos detrás de la Mesa». El orden va de menor a mayor.',
  fichas: 'Cada ficha es una tarjeta en «Saberes de aula». La tarjeta «Tu ficha puede estar aquí» queda siempre al final.',
  talleres: 'Cada taller es una tarjeta en «Oferta de talleres» y una opción en el formulario para solicitarlo. «Nuevo taller de la red» queda siempre al final.',
};
// Qué campos usa cada sección: [rótulo, nota opcional]
const CAMPOS = {
  blog: {
    titulo: ['Título'], fecha: ['Fecha'], etiqueta: ['Etiqueta (opcional)'],
    detalle: ['Línea corta (opcional)'], cuerpo: ['Texto (opcional)', 'Deja una línea en blanco entre párrafos.'],
    video: ['Video (opcional): enlace de YouTube o Instagram', 'Copia el enlace del video o del reel y pégalo aquí. No se sube el video: se ve desde YouTube o Instagram.'],
    imagen: ['Imagen principal (opcional, JPG, PNG o WEBP, hasta 5 MB)'],
    galeria: ['Galería (opcional): más fotos, hasta 20', 'Puedes elegir varias a la vez. Cada una hasta 5 MB.'],
    enlace: ['Enlace (opcional, debe empezar por https://)'], enlace_texto: ['Texto del botón del enlace (opcional)'],
  },
  agenda: {
    titulo: ['Título'], fecha: ['Fecha'], etiqueta: ['Etiqueta (opcional)', 'Sale en el recuadro si el evento no tiene fecha.'],
    detalle: ['Línea corta (opcional)'],
    enlace: ['Enlace (opcional, debe empezar por https://)'], enlace_texto: ['Texto del botón del enlace (opcional)'],
  },
  convocatorias: {
    titulo: ['Título'], fecha: ['Fecha de cierre'], detalle: ['Línea corta (opcional)'],
    enlace: ['Enlace a las bases (opcional, debe empezar por https://)'], enlace_texto: ['Texto del botón del enlace (opcional)'],
  },
  equipo: {
    titulo: ['Nombre'], categoria: ['Color de la tarjeta'], detalle: ['Rol (una línea)'],
    cuerpo: ['Perfil (sale al pulsar «Ver perfil»)', 'Deja una línea en blanco entre párrafos.'],
    imagen: ['Retrato (foto vertical, JPG, PNG o WEBP, hasta 5 MB)'], orden: ['Orden'],
  },
  fichas: {
    titulo: ['Título de la ficha'], categoria: ['Tipo (para los filtros)'], detalle: ['Línea de arriba', 'Ej.: Hilo · 2 sesiones'],
    cuerpo: ['Grados y áreas', 'Ej.: Grados 6.º a 11.º · Artes y Ciencias Sociales'],
    enlace: ['Enlace para descargar la ficha (https://)', 'Si lo dejas vacío, sale «Descargar ficha · pronto».'],
    enlace_texto: ['Texto del botón (opcional)'], orden: ['Orden'],
  },
  talleres: {
    titulo: ['Nombre del taller'], categoria: ['Tipo'], detalle: ['Talleristas'],
    cuerpo: ['Condiciones (una por línea)', 'Ej.: 2 sesiones de 4 horas'],
    imagen: ['Foto (JPG, PNG o WEBP, hasta 5 MB)'], grupo: ['Para quién (para los filtros)'], orden: ['Orden'],
  },
};
const CATEGORIAS = { '': 'Sin color', barro: 'Barro', hilo: 'Hilo', luz: 'Luz', dibujo: 'Dibujo y pintura' };
const PUBLICOS = { docentes: 'Docentes', estudiantes: 'Estudiantes', comunidad: 'Comunidad' };
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX = 5242880;
const MAX_GALERIA = 20;

let db = null;
let editando = null; // publicación que se está editando, o null si es nueva
let todas = [];

const vacio = (v) => (typeof v === 'string' && v.trim() === '' ? null : typeof v === 'string' ? v.trim() : v);
const miniatura = (ruta) => el('img', { src: foto(ruta), alt: '', style: 'width:120px;height:90px;object-fit:cover;border-radius:8px;display:block;margin-bottom:6px' });

function campo(clave, control) {
  const n = el('label', {}, el('span', { className: 'rotulo' }), control, el('small', { className: 'nota' }));
  n.dataset.campo = clave;
  return n;
}

function formulario() {
  const f = el('form', { id: 'f-contenido', className: 'tarjeta hilo' },
    el('h3', { id: 'f-contenido-titulo' }, 'Nueva publicación'),
    el('label', {}, 'Sección', el('select', { name: 'seccion', required: true },
      ...Object.entries(SECCIONES).map(([v, t]) => el('option', { value: v }, t)))),
    el('p', { id: 'f-contenido-ayuda', className: 'nota' }),
    el('div', { id: 'f-contenido-copiar' }),
    campo('titulo', el('input', { name: 'titulo', required: true, maxLength: 200 })),
    campo('fecha', el('input', { name: 'fecha', type: 'date' })),
    campo('etiqueta', el('input', { name: 'etiqueta', maxLength: 40, placeholder: 'Noticia, Evento…' })),
    campo('categoria', el('select', { name: 'categoria' }, ...Object.entries(CATEGORIAS).map(([v, t]) => el('option', { value: v }, t)))),
    campo('detalle', el('input', { name: 'detalle', maxLength: 300, placeholder: 'Ej.: 3:00 p. m. · VIOS, Calle 17A # 13-15' })),
    campo('cuerpo', el('textarea', { name: 'cuerpo', rows: 7, maxLength: 10000 })),
    campo('video', el('input', { name: 'video', type: 'url', maxLength: 500, placeholder: 'https://www.youtube.com/watch?v=… o https://www.instagram.com/reel/…' })),
    el('div', { id: 'f-contenido-video' }),
    campo('imagen', el('input', { name: 'imagen', type: 'file', accept: TIPOS.join(',') })),
    el('div', { id: 'f-contenido-imagen' }),
    campo('galeria', el('input', { name: 'galeria', type: 'file', multiple: true, accept: TIPOS.join(',') })),
    el('div', { id: 'f-contenido-galeria', className: 'rejilla-mini' }),
    campo('enlace', el('input', { name: 'enlace', type: 'url', pattern: 'https://.*', placeholder: 'https://' })),
    campo('enlace_texto', el('input', { name: 'enlace_texto', maxLength: 60, placeholder: 'Ver más, Inscribirse, Ver bases…' })),
    campo('grupo', el('span', { className: 'casillas' }, ...Object.entries(PUBLICOS).map(([v, t]) =>
      el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'grupo', value: v }), t)))),
    campo('orden', el('input', { name: 'orden', type: 'number', step: 1, value: 0 })),
    el('label', { className: 'casilla' }, el('input', { name: 'publicado', type: 'checkbox', checked: true }), 'Publicado (si lo desmarcas, queda guardado pero no se ve en la página)'),
    el('p', {},
      el('button', { type: 'submit', className: 'btn' }, 'Guardar'),
      el('button', { type: 'button', className: 'enlace', id: 'f-contenido-cancelar', hidden: true, onclick: () => limpiar() }, 'Cancelar edición')));
  f.seccion.addEventListener('change', () => ajustar(f.seccion.value));
  f.video.addEventListener('change', verVideo);
  f.addEventListener('submit', guardar);
  return f;
}

// Muestra solo los campos de la sección elegida, con sus rótulos
function ajustar(seccion) {
  const f = $('#f-contenido');
  const usados = CAMPOS[seccion];
  f.querySelectorAll('[data-campo]').forEach((n) => {
    const c = usados[n.dataset.campo];
    n.hidden = !c;
    n.querySelector(':scope > .rotulo').textContent = c ? c[0] : '';
    n.querySelector(':scope > .nota').textContent = c?.[1] ?? '';
  });
  $('#f-contenido-video').hidden = !usados.video;
  $('#f-contenido-imagen').hidden = !usados.imagen;
  $('#f-contenido-galeria').hidden = !usados.galeria;
  $('#f-contenido-ayuda').textContent = AYUDA[seccion];
  ofrecerCopia(seccion);
}

function verVideo() {
  const url = $('#f-contenido').video.value.trim();
  const caja = $('#f-contenido-video');
  if (!url) return caja.replaceChildren();
  const v = leerVideo(url);
  caja.replaceChildren(v
    ? el('div', { style: 'max-width:360px;margin-bottom:12px' }, el('p', { className: 'nota' }, 'Así se verá (video de ' + (v.sitio === 'youtube' ? 'YouTube' : 'Instagram') + '):'), video(url, 'Vista previa'))
    : el('p', { className: 'aviso-estado error' }, 'No se reconoce el enlace. Debe ser de un video de YouTube (youtube.com o youtu.be) o de una publicación o reel de Instagram.'));
}

// Para equipo, fichas y talleres: si todavía no hay ninguna, ofrecer copiar lo que hoy muestra la página
function ofrecerCopia(seccion) {
  const caja = $('#f-contenido-copiar');
  if (!LISTAS.includes(seccion) || todas.some((p) => p.seccion === seccion)) return caja.replaceChildren();
  caja.replaceChildren(el('p', { className: 'aviso-estado' },
    'Todavía no hay tarjetas de esta sección guardadas aquí, así que la página muestra las que vienen escritas en el código. ',
    'En cuanto se publique la primera, esas dejan de verse. Para no perderlas, cópialas primero y luego edítalas: ',
    el('button', { type: 'button', className: 'btn', onclick: () => copiarDePagina(seccion) }, 'Copiar las tarjetas actuales')));
}

const texto = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : null);
const categoriaDe = (n) => ['barro', 'hilo', 'luz', 'dibujo'].find((c) => n.classList.contains(c)) ?? null;

async function copiarDePagina(seccion) {
  if (!confirm(`¿Copiar al editor las tarjetas de «${SECCIONES[seccion]}» que hoy muestra la página? Quedan publicadas tal como están.`)) return;
  try {
    const html = await (await fetch('index.html', { cache: 'no-store' })).text();
    const doc = new DOMParser().parseFromString(html, 'text/html'); // solo se lee, no se inserta
    let filas = [];
    if (seccion === 'equipo') {
      filas = [...doc.querySelectorAll('#mesa .equipo-rejilla > article')].map((a) => ({
        titulo: texto(a.querySelector('h3')),
        detalle: texto(a.querySelector(':scope > p')),
        cuerpo: [...a.querySelectorAll('details p')].map(texto).join('\n\n') || null,
        imagen: a.querySelector('img')?.getAttribute('src') ?? null,
        etiqueta: categoriaDe(a),
      }));
    } else if (seccion === 'fichas') {
      filas = [...doc.querySelectorAll('[data-lista="tarjetas"] > article:not([data-fijo])')].map((a) => ({
        titulo: texto(a.querySelector('h3')),
        detalle: texto(a.querySelector('.sobre')),
        cuerpo: [...a.querySelectorAll(':scope > p:not(.sobre)')].filter((p) => !p.querySelector('.mas')).map(texto).join('\n\n') || null,
        enlace: [...a.querySelectorAll('a.mas')].map((x) => x.getAttribute('href')).find((h) => /^https:\/\//.test(h)) ?? null,
        etiqueta: a.dataset.tipo || categoriaDe(a),
      }));
    } else if (seccion === 'talleres') {
      filas = [...doc.querySelectorAll('[data-lista="talleres"] > article:not([data-fijo])')].map((a) => ({
        titulo: texto(a.querySelector('h3')),
        detalle: texto(a.querySelector(':scope > p > strong')),
        cuerpo: [...a.querySelectorAll('li')].map(texto).join('\n') || null,
        imagen: a.querySelector('img')?.getAttribute('src') ?? null,
        etiqueta: categoriaDe(a),
        grupo: a.dataset.tipo || null,
      }));
    }
    filas = filas.filter((x) => x.titulo).map((x, i) => ({ ...x, seccion, orden: (i + 1) * 10, publicado: true }));
    if (!filas.length) return aviso('No se encontraron tarjetas para copiar.', true);
    const { error } = await db.from('publicaciones').insert(filas);
    if (error) throw error;
    aviso(`Se copiaron ${filas.length} tarjetas. La página se ve igual que antes; ahora puedes editarlas aquí.`);
    await listar();
  } catch (err) {
    aviso('No se pudo copiar: ' + err.message + ' (¿Ya se corrió supabase/contenido_extra.sql?)', true);
  }
}

function limpiar() {
  const f = $('#f-contenido');
  editando = null;
  f.reset();
  f.publicado.checked = true;
  $('#f-contenido-titulo').textContent = 'Nueva publicación';
  $('#f-contenido-cancelar').hidden = true;
  for (const id of ['#f-contenido-imagen', '#f-contenido-galeria', '#f-contenido-video']) $(id).replaceChildren();
  ajustar(f.seccion.value);
}

function editar(p) {
  const f = $('#f-contenido');
  limpiar();
  editando = p;
  for (const n of ['seccion', 'titulo', 'fecha', 'etiqueta', 'detalle', 'cuerpo', 'video', 'enlace', 'enlace_texto', 'orden']) f[n].value = p[n] ?? '';
  f.categoria.value = CATEGORIAS[p.etiqueta] && p.etiqueta ? p.etiqueta : '';
  const grupo = (p.grupo || '').split(' ');
  f.querySelectorAll('[name=grupo]').forEach((c) => { c.checked = grupo.includes(c.value); });
  f.publicado.checked = p.publicado;
  $('#f-contenido-titulo').textContent = 'Editar: ' + p.titulo;
  $('#f-contenido-cancelar').hidden = false;
  ajustar(p.seccion);
  verVideo();
  if (p.imagen) {
    $('#f-contenido-imagen').replaceChildren(el('p', { className: 'nota' }, miniatura(p.imagen),
      el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'quitar_imagen' }), 'Quitar la imagen')));
  }
  $('#f-contenido-galeria').replaceChildren(...(p.galeria || []).map((r) => el('div', { className: 'nota' }, miniatura(r),
    el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'quitar_foto', value: r }), 'Quitar'))));
  f.scrollIntoView({ behavior: 'smooth' });
}

async function subir(archivo) {
  const ruta = crypto.randomUUID() + '.' + archivo.type.split('/')[1].replace('jpeg', 'jpg');
  const { error } = await db.storage.from('contenido').upload(ruta, archivo, { contentType: archivo.type });
  if (error) throw error;
  return ruta;
}
const borrarArchivos = async (rutas) => {
  const propias = rutas.filter((r) => r && !esDeLaPagina(r));
  if (propias.length) await db.storage.from('contenido').remove(propias);
};

async function guardar(e) {
  e.preventDefault();
  const f = e.target;
  const seccion = f.seccion.value;
  const usados = CAMPOS[seccion];
  const boton = f.querySelector('[type=submit]');
  const archivo = usados.imagen ? f.imagen.files[0] : null;
  const nuevas = usados.galeria ? [...f.galeria.files] : [];
  if ([archivo, ...nuevas].some((a) => a && (!TIPOS.includes(a.type) || a.size > MAX))) {
    return aviso('Las fotos deben ser JPG, PNG o WEBP y pesar máximo 5 MB cada una.', true);
  }
  if (usados.video && f.video.value.trim() && !leerVideo(f.video.value)) {
    return aviso('El enlace del video no se reconoce. Debe ser de YouTube o de Instagram.', true);
  }
  const quitarFotos = [...f.querySelectorAll('[name=quitar_foto]:checked')].map((c) => c.value);
  const anteriores = editando?.galeria ?? [];
  const quedan = anteriores.filter((r) => !quitarFotos.includes(r));
  if (quedan.length + nuevas.length > MAX_GALERIA) return aviso(`La galería admite hasta ${MAX_GALERIA} fotos.`, true);

  // Solo se mandan los campos que usa la sección
  const datos = { seccion, publicado: f.publicado.checked, editado: new Date().toISOString() };
  for (const n of ['titulo', 'fecha', 'etiqueta', 'detalle', 'cuerpo', 'video', 'enlace', 'enlace_texto']) {
    if (usados[n]) datos[n] = vacio(f[n].value);
  }
  if (usados.categoria) datos.etiqueta = f.categoria.value || null;
  if (usados.grupo) datos.grupo = [...f.querySelectorAll('[name=grupo]:checked')].map((c) => c.value).join(' ') || null;
  if (usados.orden) datos.orden = Number.parseInt(f.orden.value, 10) || 0;
  const imagenAnterior = editando?.imagen ?? null;
  const subidas = [];

  boton.disabled = true;
  try {
    if (archivo) subidas.push(datos.imagen = await subir(archivo));
    else if (f.quitar_imagen?.checked) datos.imagen = null;
    if (usados.galeria) {
      for (const a of nuevas) subidas.push(await subir(a));
      datos.galeria = [...quedan, ...subidas.filter((r) => r !== datos.imagen)];
    }

    const { error } = editando
      ? await db.from('publicaciones').update(datos).eq('id', editando.id)
      : await db.from('publicaciones').insert(datos);
    if (error) {
      await borrarArchivos(subidas);
      throw error;
    }
    const sobran = [];
    if (imagenAnterior && datos.imagen !== undefined && datos.imagen !== imagenAnterior) sobran.push(imagenAnterior);
    if (usados.galeria) sobran.push(...quitarFotos);
    await borrarArchivos(sobran);
    aviso(editando ? 'Cambios guardados. Ya se ven en la página.' : 'Publicación guardada.' + (datos.publicado ? ' Ya se ve en la página.' : ''));
    limpiar();
    await listar();
  } catch (err) {
    const pista = /column|seccion_check|schema cache/i.test(err.message) ? ' (¿Ya se corrió supabase/contenido_extra.sql?)' : '';
    aviso('No se pudo guardar: ' + err.message + pista, true);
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
  await borrarArchivos([p.imagen, ...(p.galeria || [])]);
  if (editando?.id === p.id) limpiar();
  await listar();
}

async function listar() {
  const { data, error } = await db.from('publicaciones').select('*')
    .order('fecha', { ascending: false, nullsFirst: false }).order('creado', { ascending: false });
  const caja = $('#contenido-lista');
  if (error) {
    return caja.replaceChildren(el('p', { className: 'aviso-estado error' },
      'No se pudo cargar el contenido. ¿Ya se corrió supabase/contenido.sql? (' + error.message + ')'));
  }
  const posicion = Object.keys(SECCIONES);
  // Primero por sección; en equipo, fichas y talleres por su orden
  todas = data.sort((a, b) => posicion.indexOf(a.seccion) - posicion.indexOf(b.seccion)
    || (LISTAS.includes(a.seccion) ? (a.orden ?? 0) - (b.orden ?? 0) : 0));
  ofrecerCopia($('#f-contenido').seccion.value);
  const fecha = (f) => (f ? new Date(f + 'T12:00:00').toLocaleDateString('es-CO', { dateStyle: 'medium' }) : '');
  const extras = (p) => [p.video && 'video', p.galeria?.length && p.galeria.length + ' fotos'].filter(Boolean).join(', ');
  caja.replaceChildren(
    el('h3', { className: 'subtitulo' }, `Publicaciones (${todas.length})`),
    todas.length
      ? el('div', { className: 'desplaza' }, el('table', {},
        el('thead', {}, el('tr', {}, ...['Sección', 'Fecha u orden', 'Título', 'Estado', ''].map((t) => el('th', {}, t)))),
        el('tbody', {}, ...todas.map((p) => el('tr', {},
          el('td', {}, SECCIONES[p.seccion] ?? p.seccion),
          el('td', {}, LISTAS.includes(p.seccion) ? String(p.orden ?? 0) : fecha(p.fecha)),
          el('td', {}, p.titulo, extras(p) && el('small', { className: 'nota' }, ' (' + extras(p) + ')')),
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
      el('p', {}, 'Agrega o cambia entradas del blog (con video y galería), eventos de la agenda, convocatorias, el equipo de la Mesa, las fichas didácticas y los talleres. Lo que guardes aparece en la página al instante, sin tocar el código.'),
      formulario(),
      el('div', { id: 'contenido-lista' }));
    limpiar();
  }
  await listar();
}
