import { $, el, aviso, conectar, urlArchivo, enlaceSeguro, tarjetaObra, tarjetaInvestigacion } from './comun.js';

const db = await conectar();
const id = new URLSearchParams(location.search).get('u');

if (db) {
  const { data: p, error } = id
    ? await db.from('perfiles').select('*').eq('id', id).maybeSingle()
    : { data: null };
  if (error || !p) aviso('No encontramos este perfil o todavía no está publicado.', true);
  else {
    document.title = p.nombre + ' · MEIAV';
    $('#ficha').replaceChildren(
      p.foto && el('img', { className: 'avatar', src: urlArchivo(db, 'portafolio', p.foto), alt: 'Foto de ' + p.nombre }) || '',
      el('p', { className: 'sobre' }, [p.disciplina, p.municipio].filter(Boolean).join(' · ')),
      el('h2', {}, p.nombre),
      el('p', { className: 'entrada' }, p.bio || ''),
      el('p', {}, enlaceSeguro(p.enlace, 'Sitio o red social') || ''));
    const [obras, inv] = await Promise.all([
      db.from('obras').select('*').eq('autor', id).order('creado', { ascending: false }),
      db.from('investigaciones').select('*').eq('autor', id).order('creado', { ascending: false }),
    ]);
    $('#obras').replaceChildren(...(obras.data ?? []).map((o) => tarjetaObra(db, o)));
    $('#investigaciones').replaceChildren(...(inv.data ?? []).map((i) => tarjetaInvestigacion(db, i)));
    $('#bloque-obras').hidden = !obras.data?.length;
    $('#bloque-investigaciones').hidden = !inv.data?.length;
  }
}
