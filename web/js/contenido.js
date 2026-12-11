// Contenido que se edita desde admin.html (tabla "publicaciones" en Supabase).
// Se agrega encima de lo que ya está escrito en index.html; si Supabase no responde, la página queda como está.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { el } from './comun.js';

const dia = (f) => new Date(f + 'T12:00:00');
const largo = (f) => {
  const t = dia(f).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const corto = (f) => dia(f).getDate() + ' ' + dia(f).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '');
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const imagen = (ruta) => SUPABASE_URL + '/storage/v1/object/public/contenido/' + ruta.split('/').map(encodeURIComponent).join('/');
const enlace = (p, texto) => p.enlace && /^https:\/\//i.test(p.enlace)
  ? el('a', { className: 'mas', href: p.enlace, target: '_blank', rel: 'noopener noreferrer' }, p.enlace_texto || texto)
  : null;
const parrafos = (t) => (t || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => el('p', {}, x));

function entradaBlog(p) {
  const texto = [
    el('p', { className: 'fecha' }, p.etiqueta && el('span', { className: 'etiqueta' }, p.etiqueta), p.fecha && largo(p.fecha)),
    el('h3', {}, p.titulo),
    p.detalle && el('p', {}, el('strong', {}, p.detalle)),
    ...parrafos(p.cuerpo),
    enlace(p, 'Ver más') && el('p', {}, enlace(p, 'Ver más')),
  ];
  return el('article', { className: 'post' }, p.imagen
    ? el('div', { className: 'muestra' }, el('div', {}, ...texto), el('img', { src: imagen(p.imagen), alt: p.titulo, loading: 'lazy' }))
    : el('div', {}, ...texto));
}

const fila = (p, chip, boton, nota) => el('li', {},
  chip && el('b', { className: 'chip' }, chip),
  el('div', {}, el('strong', {}, p.titulo), p.detalle && el('span', {}, p.detalle), nota && el('span', {}, nota)),
  enlace(p, boton));

async function cargar() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  const r = await fetch(SUPABASE_URL + '/rest/v1/publicaciones?select=*&publicado=eq.true&order=fecha.desc.nullslast,creado.desc',
    { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) return;
  const todas = await r.json();
  const de = (s) => todas.filter((p) => p.seccion === s);

  const blog = de('blog');
  document.querySelector('#blog .entrada')?.after(...blog.map(entradaBlog));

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
}

cargar().catch(() => {});
