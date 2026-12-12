// Panel: textos y fotos fijos de la página (tabla "bloques", ver supabase/contenido_extra.sql).
// Lo que no se cambia queda como viene en index.html; «Volver al original» borra el cambio.
import { $, el, aviso } from './comun.js';
import { foto, esDeLaPagina, leerVideo } from './medios.js';
import { BLOQUES, valorOriginal } from './bloques-lista.js';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
let db = null;
let guardados = {}; // clave -> valor guardado en Supabase
let originales = {}; // clave -> lo que trae index.html

const nombreCampo = (clave) => 'b_' + clave.replace('.', '_');

function control(b) {
  const valor = guardados[b.clave] ?? (b.tipo === 'imagen' ? '' : originales[b.clave] ?? '');
  const name = nombreCampo(b.clave);
  if (b.tipo === 'parrafo') return el('textarea', { name, rows: 4, maxLength: 5000, value: valor });
  if (b.tipo === 'video') return el('input', { name, type: 'url', maxLength: 500, value: valor, placeholder: 'https://www.youtube.com/watch?v=… o https://www.instagram.com/reel/…' });
  if (b.tipo === 'imagen') {
    const actual = guardados[b.clave] || originales[b.clave];
    return el('span', {},
      actual && el('img', { src: foto(actual), alt: '', style: 'width:160px;max-height:120px;object-fit:cover;border-radius:8px;display:block;margin-bottom:6px' }),
      el('input', { name, type: 'file', accept: TIPOS.join(',') }));
  }
  return el('input', { name, maxLength: 5000, value: valor });
}

function formulario() {
  const f = el('form', { id: 'f-bloques', className: 'tarjeta' });
  let grupo = null;
  for (const b of BLOQUES) {
    if (b.grupo !== grupo) { grupo = b.grupo; f.append(el('h4', { style: 'margin-top:20px' }, grupo)); }
    const cambiado = b.clave in guardados;
    f.append(el('label', {},
      el('span', {}, b.nombre, cambiado && el('small', { className: 'nota' }, ' · cambiado ')),
      control(b),
      b.nota && el('small', { className: 'nota' }, b.nota),
      cambiado && el('button', { type: 'button', className: 'enlace', onclick: () => restablecer(b) }, 'Volver al original')));
  }
  f.append(el('p', {}, el('button', { type: 'submit', className: 'btn' }, 'Guardar textos y fotos')));
  f.addEventListener('submit', guardar);
  return f;
}

async function subir(archivo) {
  const ruta = 'bloques/' + crypto.randomUUID() + '.' + archivo.type.split('/')[1].replace('jpeg', 'jpg');
  const { error } = await db.storage.from('contenido').upload(ruta, archivo, { contentType: archivo.type });
  if (error) throw error;
  return ruta;
}
const quitarArchivo = async (ruta) => { if (ruta && !esDeLaPagina(ruta)) await db.storage.from('contenido').remove([ruta]); };

async function guardar(e) {
  e.preventDefault();
  const f = e.target;
  const boton = f.querySelector('[type=submit]');
  const poner = [];
  const quitar = [];
  const fotosViejas = [];
  const subidas = [];
  const ahora = new Date().toISOString();
  boton.disabled = true;
  try {
    for (const b of BLOQUES) {
      const campo = f[nombreCampo(b.clave)];
      if (b.tipo === 'imagen') {
        const archivo = campo.files[0];
        if (!archivo) continue;
        if (!TIPOS.includes(archivo.type) || archivo.size > 5242880) throw new Error(`«${b.nombre}» debe ser JPG, PNG o WEBP de máximo 5 MB.`);
        const ruta = await subir(archivo);
        subidas.push(ruta);
        poner.push({ clave: b.clave, valor: ruta, editado: ahora });
        if (guardados[b.clave]) fotosViejas.push(guardados[b.clave]);
        continue;
      }
      const v = campo.value.trim();
      if (b.tipo === 'video' && v && !leerVideo(v)) throw new Error(`El enlace de «${b.nombre}» no se reconoce. Debe ser de YouTube o de Instagram.`);
      const igualAlOriginal = !v || (b.tipo !== 'video' && v === originales[b.clave]);
      if (igualAlOriginal) { if (b.clave in guardados) quitar.push(b.clave); } else if (v !== guardados[b.clave]) poner.push({ clave: b.clave, valor: v, editado: ahora });
    }
    if (!poner.length && !quitar.length) return aviso('No hay cambios para guardar.');
    if (poner.length) { const { error } = await db.from('bloques').upsert(poner); if (error) throw error; }
    if (quitar.length) { const { error } = await db.from('bloques').delete().in('clave', quitar); if (error) throw error; }
    for (const r of fotosViejas) await quitarArchivo(r);
    aviso('Textos y fotos guardados. Ya se ven en la página.');
    await iniciarBloques(db, true);
  } catch (err) {
    for (const r of subidas) await quitarArchivo(r);
    const pista = /bloques|schema cache/i.test(err.message) ? ' (¿Ya se corrió supabase/contenido_extra.sql?)' : '';
    aviso('No se pudo guardar: ' + err.message + pista, true);
  } finally {
    boton.disabled = false;
  }
}

async function restablecer(b) {
  if (!confirm(`¿Volver «${b.grupo}: ${b.nombre}» a como venía en la página?`)) return;
  const { error } = await db.from('bloques').delete().eq('clave', b.clave);
  if (error) return aviso('No se pudo: ' + error.message, true);
  if (b.tipo === 'imagen') await quitarArchivo(guardados[b.clave]);
  aviso('Listo: «' + b.nombre + '» volvió al original.');
  await iniciarBloques(db, true);
}

export async function iniciarBloques(cliente, recargar = false) {
  db = cliente;
  const caja = $('#bloques');
  if (!caja) return;
  try {
    if (recargar || !Object.keys(originales).length) {
      const html = await (await fetch('index.html', { cache: 'no-store' })).text();
      const doc = new DOMParser().parseFromString(html, 'text/html'); // solo se lee, no se inserta
      originales = Object.fromEntries(BLOQUES.map((b) => [b.clave, valorOriginal(doc, b)]));
    }
    const { data, error } = await db.from('bloques').select('clave,valor');
    if (error) throw error;
    guardados = Object.fromEntries(data.map((r) => [r.clave, r.valor]));
    caja.replaceChildren(
      el('h3', { className: 'subtitulo' }, 'Textos y fotos fijos'),
      el('p', {}, 'Portada, títulos y textos de las secciones, y algunas fotos. Lo que no cambies queda como está. Los saltos de línea se respetan.'),
      el('details', { open: recargar }, el('summary', {}, 'Abrir el editor de textos y fotos'), formulario()));
  } catch (err) {
    caja.replaceChildren(el('p', { className: 'aviso-estado error' },
      'No se pudieron cargar los textos fijos. ¿Ya se corrió supabase/contenido_extra.sql? (' + err.message + ')'));
  }
}
