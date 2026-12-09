import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const $ = (s) => document.querySelector(s);

// Crea elementos sin usar innerHTML: lo que escriben las personas nunca se interpreta como código
export function el(etiqueta, props = {}, ...hijos) {
  const n = Object.assign(document.createElement(etiqueta), props);
  n.append(...hijos.filter((h) => h != null && h !== false && h !== ''));
  return n;
}

export function aviso(texto, esError = false) {
  const a = $('#aviso');
  a.textContent = texto;
  a.classList.toggle('error', esError);
  a.hidden = !texto;
  if (texto) a.scrollIntoView({ block: 'nearest' });
}

export async function conectar() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    aviso('Esta sección estará disponible muy pronto.');
    return null;
  }
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    return createClient(SUPABASE_URL, SUPABASE_KEY);
  } catch {
    aviso('No pudimos conectar. Revisa tu internet y recarga la página.', true);
    return null;
  }
}

export const urlArchivo = (db, bucket, ruta) => db.storage.from(bucket).getPublicUrl(ruta).data.publicUrl;
export const enlaceSeguro = (url, texto) =>
  url && /^https:\/\//i.test(url) ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texto) : null;

export function tarjetaObra(db, o, alBorrar) {
  const src = urlArchivo(db, 'portafolio', o.archivo);
  return el('article', { className: 'tarjeta hilo' },
    el('a', { href: src, target: '_blank', rel: 'noopener' }, el('img', { className: 'foto', src, alt: o.titulo, loading: 'lazy' })),
    el('h3', {}, o.titulo),
    o.descripcion && el('p', {}, o.descripcion),
    alBorrar && el('button', { type: 'button', className: 'borrar', onclick: alBorrar }, 'Borrar'));
}

export function tarjetaInvestigacion(db, i, alBorrar) {
  return el('article', { className: 'tarjeta barro' },
    el('h3', {}, i.titulo),
    el('p', { className: 'nota' },
      i.perfiles ? el('a', { href: 'perfil.html?u=' + encodeURIComponent(i.autor) }, i.perfiles.nombre) : null,
      i.anio ? (i.perfiles ? ' · ' : '') + i.anio : null),
    i.resumen && el('p', {}, i.resumen),
    el('p', {},
      i.archivo && el('a', { href: urlArchivo(db, 'investigaciones', i.archivo), target: '_blank', rel: 'noopener' }, 'Leer PDF'),
      i.archivo && i.enlace ? ' · ' : null,
      enlaceSeguro(i.enlace, 'Abrir enlace')),
    alBorrar && el('button', { type: 'button', className: 'borrar', onclick: alBorrar }, 'Borrar'));
}
