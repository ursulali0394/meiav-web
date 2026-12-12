// Contenido que se edita desde admin.html (tablas "publicaciones" y "bloques" en Supabase).
// Blog, agenda y convocatorias se agregan encima de lo que ya está escrito en index.html.
// Equipo, fichas y talleres reemplazan las tarjetas de index.html solo si hay alguna publicada.
// Textos y fotos fijos reemplazan el elemento con data-bloque correspondiente.
// Si Supabase no responde, la página queda como está.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { el } from './comun.js';
import { foto, video } from './medios.js';
import { BLOQUES, nodoBloque } from './bloques-lista.js';

const dia = (f) => new Date(f + 'T12:00:00');
const largo = (f) => {
  const t = dia(f).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const corto = (f) => dia(f).getDate() + ' ' + dia(f).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '');
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const enlace = (p, texto) => p.enlace && /^https:\/\//i.test(p.enlace)
  ? el('a', { className: 'mas', href: p.enlace, target: '_blank', rel: 'noopener noreferrer' }, p.enlace_texto || texto)
  : null;
const parrafos = (t) => (t || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => el('p', {}, x));
const lineas = (t) => (t || '').split('\n').map((x) => x.trim()).filter(Boolean);
const CATEGORIAS = { barro: 'Barro', hilo: 'Hilo', luz: 'Luz', dibujo: 'Dibujo y pintura' };
const categoria = (p) => (CATEGORIAS[p.etiqueta] ? p.etiqueta : '');
const clase = (...c) => c.filter(Boolean).join(' ');
// dataset no se puede asignar con el(): se pone después
const datos = (n, d) => Object.assign(n.dataset, d) && n;

function galeria(p) {
  const fotos = (p.galeria || []).filter(Boolean);
  if (!fotos.length) return null;
  return el('div', { className: 'galeria' }, ...fotos.map((r, i) =>
    el('a', { href: foto(r), target: '_blank', rel: 'noopener' },
      el('img', { src: foto(r), alt: `${p.titulo}, foto ${i + 1} de ${fotos.length}`, loading: 'lazy' }))));
}

function entradaBlog(p) {
  const texto = [
    el('p', { className: 'fecha' }, p.etiqueta && el('span', { className: 'etiqueta' }, p.etiqueta), p.fecha && largo(p.fecha)),
    el('h3', {}, p.titulo),
    p.detalle && el('p', {}, el('strong', {}, p.detalle)),
    ...parrafos(p.cuerpo),
    enlace(p, 'Ver más') && el('p', {}, enlace(p, 'Ver más')),
  ];
  return el('article', { className: 'post' },
    p.imagen
      ? el('div', { className: 'muestra' }, el('div', {}, ...texto), el('img', { src: foto(p.imagen), alt: p.titulo, loading: 'lazy' }))
      : el('div', {}, ...texto),
    p.video && video(p.video, p.titulo),
    galeria(p));
}

const fila = (p, chip, boton, nota) => el('li', {},
  chip && el('b', { className: 'chip' }, chip),
  el('div', {}, el('strong', {}, p.titulo), p.detalle && el('span', {}, p.detalle), nota && el('span', {}, nota)),
  enlace(p, boton));

const persona = (p) => el('article', { className: clase('tarjeta', categoria(p)) },
  p.imagen && el('img', { className: 'retrato equipo', src: foto(p.imagen), alt: 'Retrato de ' + p.titulo, loading: 'lazy' }),
  el('h3', {}, p.titulo),
  p.detalle && el('p', {}, p.detalle),
  p.cuerpo && el('details', {}, el('summary', {}, 'Ver perfil'), ...parrafos(p.cuerpo)));

const ficha = (p) => datos(el('article', { className: clase('tarjeta', categoria(p)) },
  p.detalle && el('p', { className: 'sobre' }, p.detalle),
  el('h3', {}, p.titulo),
  ...parrafos(p.cuerpo),
  el('p', {}, enlace(p, 'Descargar ficha')
    || el('span', { className: 'mas pronto', ariaDisabled: 'true' }, 'Descargar ficha ', el('small', {}, 'pronto')))), { tipo: categoria(p) });

function taller(p) {
  const pedir = datos(el('a', { className: 'mas', href: '#solicitar' }, 'Solicitar este taller'), { taller: p.titulo });
  pedir.addEventListener('click', () => { const s = document.querySelector('#taller-interes'); if (s) s.value = p.titulo; });
  return datos(el('article', { className: clase('tarjeta', categoria(p)) },
    p.imagen && el('img', { className: 'foto portadilla', src: foto(p.imagen), alt: '', loading: 'lazy' }),
    CATEGORIAS[p.etiqueta] && el('p', { className: 'sobre' }, CATEGORIAS[p.etiqueta]),
    el('h3', {}, p.titulo),
    p.detalle && el('p', {}, el('strong', {}, p.detalle)),
    lineas(p.cuerpo).length > 0 && el('ul', {}, ...lineas(p.cuerpo).map((l) => el('li', {}, l))),
    el('p', {}, pedir)), { tipo: p.grupo || 'docentes estudiantes comunidad' });
}

// Reemplaza las tarjetas de una rejilla, dejando las marcadas con data-fijo al final
function reemplazar(rejilla, tarjetas) {
  if (!rejilla || !tarjetas.length) return;
  rejilla.querySelectorAll(':scope > :not([data-fijo])').forEach((n) => n.remove());
  const fijo = rejilla.querySelector(':scope > [data-fijo]');
  if (fijo) fijo.before(...tarjetas); else rejilla.append(...tarjetas);
}

async function leer(ruta) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + ruta, { headers: { apikey: SUPABASE_KEY } });
  return r.ok ? r.json() : [];
}

function aplicarBloques(filas) {
  const valores = Object.fromEntries(filas.map((b) => [b.clave, b.valor]));
  // El video va al final: reemplaza el elemento y con eso la imagen previa deja de aplicar
  const orden = [...BLOQUES].sort((a, b) => (a.tipo === 'video') - (b.tipo === 'video'));
  for (const b of orden) {
    const v = valores[b.clave];
    const n = v && nodoBloque(document, b.clave);
    if (!n) continue;
    if (b.tipo === 'imagen') {
      if (n.tagName === 'VIDEO') n.poster = foto(v); else n.src = foto(v);
    } else if (b.tipo === 'video') {
      const r = video(v, n.getAttribute('aria-label') || 'Video', n.className);
      if (r) n.replaceWith(r);
    } else {
      const espacio = /\s$/.test(n.textContent) ? ' ' : '';
      n.replaceChildren(...v.split('\n').flatMap((l, i) => (i ? [el('br'), l] : [l])));
      if (espacio) n.append(espacio);
    }
  }
}

async function cargar() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  const [todas, bloques] = await Promise.all([
    leer('publicaciones?select=*&publicado=eq.true&order=fecha.desc.nullslast,creado.desc').catch(() => []),
    leer('bloques?select=clave,valor').catch(() => []),
  ]);
  aplicarBloques(bloques);

  const de = (s) => todas.filter((p) => p.seccion === s);
  const ordenadas = (s) => de(s).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.creado.localeCompare(b.creado));

  document.querySelector('#blog .entrada')?.after(...de('blog').map(entradaBlog));

  // Agenda: lo más próximo primero y sin eventos que ya pasaron
  const agenda = de('agenda').filter((p) => !p.fecha || p.fecha >= hoy)
    .sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'));
  document.querySelector('#agenda .filas')?.prepend(...agenda.map((p) => fila(p, p.fecha ? corto(p.fecha) : p.etiqueta, 'Más información')));

  // Convocatorias: la fecha es el cierre; las cerradas no se muestran
  const conv = de('convocatorias').filter((p) => !p.fecha || p.fecha >= hoy);
  if (conv.length) {
    document.querySelectorAll('#convocatorias [data-vacio]').forEach((li) => li.remove());
    document.querySelector('#convocatorias .filas')?.prepend(...conv.map((p) => fila(p, null, 'Ver bases', p.fecha && 'Cierra el ' + largo(p.fecha).toLowerCase())));
  }

  reemplazar(document.querySelector('#mesa .equipo-rejilla'), ordenadas('equipo').map(persona));
  reemplazar(document.querySelector('[data-lista="tarjetas"]'), ordenadas('fichas').map(ficha));
  const talleres = ordenadas('talleres');
  reemplazar(document.querySelector('[data-lista="talleres"]'), talleres.map(taller));
  const lista = document.querySelector('#taller-interes');
  if (talleres.length && lista) lista.replaceChildren(...talleres.map((p) => el('option', {}, p.titulo)));
}

cargar().catch(() => {});
