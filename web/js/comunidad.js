import { $, el, aviso, conectar, urlArchivo, tarjetaInvestigacion } from './comun.js';

const db = await conectar();

if (db) {
  const [personas, inv] = await Promise.all([
    db.from('perfiles').select('id,nombre,disciplina,municipio,foto').eq('aprobado', true).order('nombre'),
    db.from('investigaciones').select('*, perfiles(nombre)').order('creado', { ascending: false }),
  ]);
  if (personas.error || inv.error) aviso('No pudimos cargar la comunidad. Recarga la página.', true);
  else {
    $('#personas').replaceChildren(...personas.data.map((p) =>
      el('article', { className: 'tarjeta' },
        p.foto && el('img', { className: 'avatar', src: urlArchivo(db, 'portafolio', p.foto), alt: '', loading: 'lazy' }),
        el('h3', {}, el('a', { href: 'perfil.html?u=' + encodeURIComponent(p.id) }, p.nombre)),
        el('p', {}, [p.disciplina, p.municipio].filter(Boolean).join(' · ')))));
    $('#investigaciones').replaceChildren(...inv.data.map((i) => tarjetaInvestigacion(db, i)));
    $('#sin-personas').hidden = personas.data.length > 0;
    $('#sin-investigaciones').hidden = inv.data.length > 0;
  }
}
