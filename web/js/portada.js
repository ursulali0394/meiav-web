// Filtros de talleres, tarjetas y repositorio
document.querySelectorAll('[data-filtros]').forEach((grupo) => {
  grupo.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    grupo.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === boton));
    document.querySelectorAll(`[data-lista="${grupo.dataset.filtros}"] > [data-tipo]`).forEach((t) => {
      t.hidden = !!boton.dataset.valor && !t.dataset.tipo.split(' ').includes(boton.dataset.valor);
    });
  });
});

// "Solicitar este taller" deja el taller elegido en el formulario
document.querySelectorAll('[data-taller]').forEach((a) => {
  a.addEventListener('click', () => { document.querySelector('#taller-interes').value = a.dataset.taller; });
});

// Directorio: búsqueda por texto y municipio (por ahora todos los perfiles son de Fusagasugá)
const limpio = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const buscar = document.querySelector('#buscar');
const municipio = document.querySelector('#municipio');
function filtrarDirectorio() {
  let visibles = 0;
  document.querySelectorAll('#directorio-lista .persona').forEach((p) => {
    p.hidden = !limpio(p.dataset.texto).includes(limpio(buscar.value.trim()))
      || !['', 'Fusagasugá'].includes(municipio.value);
    if (!p.hidden) visibles++;
  });
  document.querySelector('#directorio-vacio').hidden = visibles > 0;
}
buscar.addEventListener('input', filtrarDirectorio);
municipio.addEventListener('change', filtrarDirectorio);

// Si un enlace apunta a algo dentro de un desplegable, se abre
function abrirDestino() {
  const destino = location.hash && document.getElementById(location.hash.slice(1));
  if (!destino) return;
  for (let d = destino.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  destino.scrollIntoView();
}
window.addEventListener('hashchange', abrirDestino);
abrirDestino();
