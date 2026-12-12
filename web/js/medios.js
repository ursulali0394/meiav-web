// Fotos y videos del contenido editable (portada y panel).
// Los videos no se suben: se pega el enlace de YouTube o Instagram y se incrusta.
import { SUPABASE_URL } from './config.js';
import { el } from './comun.js';

// Foto guardada en el bucket "contenido", o una de las que ya trae la página (assets/...)
export function foto(ruta) {
  if (!ruta) return '';
  if (/^assets\/[\w./-]+$/.test(ruta) && !ruta.includes('..')) return ruta;
  return SUPABASE_URL + '/storage/v1/object/public/contenido/' + ruta.split('/').map(encodeURIComponent).join('/');
}
export const esDeLaPagina = (ruta) => /^assets\//.test(ruta || '');

// Lee un enlace y devuelve de dónde es el video y su código, o null si no se reconoce
export function leerVideo(url) {
  let u;
  try { u = new URL(String(url).trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  const partes = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    let id = null;
    let vertical = false;
    if (host === 'youtu.be') id = partes[0];
    else if (partes[0] === 'watch') id = u.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(partes[0])) { id = partes[1]; vertical = partes[0] === 'shorts'; }
    return id && /^[\w-]{11}$/.test(id) ? { sitio: 'youtube', id, vertical } : null;
  }
  if (host === 'instagram.com') {
    const i = partes.findIndex((p) => ['p', 'reel', 'reels', 'tv'].includes(p));
    const id = i >= 0 ? partes[i + 1] : null;
    return id && /^[\w-]{5,40}$/.test(id) ? { sitio: 'instagram', id, tipo: partes[i] === 'reels' ? 'reel' : partes[i], vertical: true } : null;
  }
  return null;
}

// Arma el reproductor incrustado. La dirección del iframe se construye solo con el código validado.
export function video(url, titulo, clase = '') {
  const v = leerVideo(url);
  if (!v) return null;
  const src = v.sitio === 'youtube'
    ? 'https://www.youtube-nocookie.com/embed/' + v.id
    : 'https://www.instagram.com/' + v.tipo + '/' + v.id + '/embed/';
  return el('div', { className: ['incrustado', v.sitio, v.vertical ? 'vertical' : '', clase].filter(Boolean).join(' ') },
    el('iframe', {
      src,
      title: titulo || 'Video',
      loading: 'lazy',
      allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
      allowFullscreen: true,
      referrerPolicy: 'strict-origin-when-cross-origin',
    }));
}
