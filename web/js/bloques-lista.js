// Textos y fotos fijos que se pueden cambiar desde el panel (tabla "bloques").
// Cada clave corresponde a un elemento de index.html con data-bloque="clave".
// Si la clave no tiene valor guardado, la página muestra lo que trae index.html.
//   texto: una línea · parrafo: texto largo · video: enlace de YouTube o Instagram · imagen: foto subida
export const BLOQUES = [
  { grupo: 'Portada', clave: 'portada.sobre', nombre: 'Línea pequeña de arriba', tipo: 'texto' },
  { grupo: 'Portada', clave: 'portada.lema1', nombre: 'Título, línea 1', tipo: 'texto' },
  { grupo: 'Portada', clave: 'portada.lema2', nombre: 'Título, línea 2', tipo: 'texto' },
  { grupo: 'Portada', clave: 'portada.lema3', nombre: 'Título, línea 3', tipo: 'texto' },
  { grupo: 'Portada', clave: 'portada.lema4', nombre: 'Título, línea 4', tipo: 'texto' },
  { grupo: 'Portada', clave: 'portada.texto', nombre: 'Texto de presentación', tipo: 'parrafo' },
  { grupo: 'Portada', clave: 'portada.video', nombre: 'Video (enlace de YouTube o Instagram)', tipo: 'video',
    nota: 'Si lo dejas vacío, se ve el video resumen del encuentro que ya trae la página.' },
  { grupo: 'Portada', clave: 'portada.poster', nombre: 'Imagen antes de darle play al video resumen', tipo: 'imagen',
    nota: 'Solo se usa con el video propio de la página; YouTube e Instagram ponen la suya.' },
  { grupo: 'Lo más reciente', clave: 'reciente.titulo', nombre: 'Título', tipo: 'texto' },
  { grupo: 'Fichas didácticas', clave: 'tarjetas.sobre', nombre: 'Línea pequeña de arriba', tipo: 'texto' },
  { grupo: 'Fichas didácticas', clave: 'tarjetas.titulo', nombre: 'Título', tipo: 'texto' },
  { grupo: 'Fichas didácticas', clave: 'tarjetas.entrada', nombre: 'Texto de entrada', tipo: 'parrafo' },
  { grupo: 'Fichas didácticas', clave: 'tarjetas.nota', nombre: 'Nota bajo las fichas', tipo: 'texto' },
  { grupo: 'Talleres', clave: 'talleres.titulo', nombre: 'Título', tipo: 'texto' },
  { grupo: 'Talleres', clave: 'talleres.entrada', nombre: 'Texto de entrada', tipo: 'parrafo' },
  { grupo: 'Talleres', clave: 'talleres.nota', nombre: 'Nota bajo los talleres', tipo: 'texto' },
  { grupo: 'Quiénes somos', clave: 'mesa.titulo', nombre: 'Título', tipo: 'texto' },
  { grupo: 'Quiénes somos', clave: 'mesa.texto1', nombre: 'Primer párrafo', tipo: 'parrafo' },
  { grupo: 'Quiénes somos', clave: 'mesa.texto2', nombre: 'Segundo párrafo', tipo: 'parrafo' },
  { grupo: 'Quiénes somos', clave: 'mesa.busca', nombre: 'Qué buscamos (cita)', tipo: 'parrafo' },
  { grupo: 'Teje con nosotros', clave: 'unete.texto', nombre: 'Texto', tipo: 'parrafo' },
  { grupo: 'Teje con nosotros', clave: 'unete.foto', nombre: 'Foto', tipo: 'imagen' },
];

// Elemento de la página que corresponde a una clave (un elemento puede tener varias claves)
export const nodoBloque = (doc, clave) => doc.querySelector(`[data-bloque~="${clave}"]`);

// Lo que trae index.html para esa clave (texto o ruta de la foto)
export function valorOriginal(doc, b) {
  const n = nodoBloque(doc, b.clave);
  if (!n) return '';
  if (b.tipo === 'imagen') return n.getAttribute(n.tagName === 'VIDEO' ? 'poster' : 'src') || '';
  if (b.tipo === 'video') return '';
  return n.textContent.replace(/\s+/g, ' ').trim();
}
