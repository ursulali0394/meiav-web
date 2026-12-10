import { $, el, aviso, conectar, tarjetaObra, tarjetaInvestigacion } from './comun.js';

const db = await conectar();
let yo = null;
let recuperando = location.hash.includes('type=recovery');

const ver = (id) => ['#entrada', '#clave', '#panel'].forEach((s) => ($(s).hidden = s !== id));
const fallo = (error) => {
  if (error) aviso('No se pudo completar: ' + error.message, true);
  return Boolean(error);
};

// Un solo envío a la vez por formulario
function alEnviar(selector, accion) {
  $(selector).addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = e.target.querySelector('button[type=submit]');
    boton.disabled = true;
    aviso('');
    try { await accion(e.target, new FormData(e.target)); }
    catch (error) { fallo(error); }
    finally { boton.disabled = false; }
  });
}

async function subirArchivo(bucket, archivo) {
  const ext = archivo.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
  const ruta = `${yo.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from(bucket).upload(ruta, archivo, { contentType: archivo.type });
  if (error) throw error;
  return ruta;
}

async function borrar(tabla, bucket, fila) {
  if (!confirm(`¿Borrar «${fila.titulo}»? No se puede deshacer.`)) return;
  const { error } = await db.from(tabla).delete().eq('id', fila.id);
  if (fallo(error)) return;
  if (fila.archivo) await db.storage.from(bucket).remove([fila.archivo]);
  await cargarAportes();
}

async function cargarAportes() {
  const [obras, inv] = await Promise.all([
    db.from('obras').select('*').eq('autor', yo.id).order('creado', { ascending: false }),
    db.from('investigaciones').select('*').eq('autor', yo.id).order('creado', { ascending: false }),
  ]);
  if (fallo(obras.error || inv.error)) return;
  $('#mis-obras').replaceChildren(...obras.data.map((o) => tarjetaObra(db, o, () => borrar('obras', 'portafolio', o))));
  $('#mis-investigaciones').replaceChildren(...inv.data.map((i) => tarjetaInvestigacion(db, i, () => borrar('investigaciones', 'investigaciones', i))));
}

async function cargarPanel(usuario) {
  yo = usuario;
  ver('#panel');
  const { data, error } = await db.from('perfiles').select('*').eq('id', yo.id).single();
  if (fallo(error)) return;
  const f = $('#f-perfil');
  for (const campo of ['nombre', 'disciplina', 'municipio', 'bio', 'enlace']) f.elements[campo].value = data[campo] ?? '';
  $('#mi-perfil').href = 'perfil.html?u=' + yo.id;
  $('#pendiente').hidden = data.aprobado;
  $('#aportes').hidden = !data.aprobado;
  if (data.aprobado) await cargarAportes();
}

if (db) {
  ver(recuperando ? '#clave' : '#entrada');
  // Los botones de la portada llegan directo a crear cuenta o a ingresar
  if (['#f-registro', '#f-ingreso'].includes(location.hash)) $(location.hash).scrollIntoView();

  db.auth.onAuthStateChange((evento, sesion) => {
    if (evento === 'PASSWORD_RECOVERY') { recuperando = true; ver('#clave'); return; }
    if (recuperando) return;
    if (!sesion) { yo = null; ver('#entrada'); return; }
    // setTimeout: Supabase no permite hacer consultas dentro de este aviso
    if (yo?.id !== sesion.user.id) setTimeout(() => cargarPanel(sesion.user), 0);
  });

  alEnviar('#f-ingreso', async (form, d) => {
    const { error } = await db.auth.signInWithPassword({ email: d.get('correo'), password: d.get('clave') });
    fallo(error);
  });

  alEnviar('#f-registro', async (form, d) => {
    const { data, error } = await db.auth.signUp({
      email: d.get('correo'),
      password: d.get('clave'),
      options: {
        data: { nombre: d.get('nombre'), acepta_datos: 'true' },
        emailRedirectTo: location.origin + location.pathname,
      },
    });
    if (fallo(error)) return;
    form.reset();
    if (!data.session) aviso('Revisa tu correo y abre el enlace para confirmar la cuenta.');
  });

  $('#olvide').addEventListener('click', async () => {
    const correo = $('#f-ingreso').elements.correo.value;
    if (!correo) return aviso('Escribe tu correo en el formulario de ingreso y vuelve a pulsar.', true);
    const { error } = await db.auth.resetPasswordForEmail(correo, { redirectTo: location.origin + location.pathname });
    if (!fallo(error)) aviso('Si el correo tiene cuenta, te llegará un enlace para cambiar la contraseña.');
  });

  alEnviar('#f-clave', async (form, d) => {
    const { data, error } = await db.auth.updateUser({ password: d.get('clave') });
    if (fallo(error)) return;
    recuperando = false;
    aviso('Contraseña actualizada.');
    await cargarPanel(data.user);
  });

  alEnviar('#f-perfil', async (form, d) => {
    const cambios = {};
    for (const campo of ['nombre', 'disciplina', 'municipio', 'bio', 'enlace']) cambios[campo] = d.get(campo).trim() || null;
    const foto = d.get('foto');
    // La foto se sube solo con la cuenta aprobada
    if (foto?.size) {
      if (!$('#pendiente').hidden) throw new Error('Podrás subir tu foto cuando aprueben la cuenta.');
      cambios.foto = await subirArchivo('portafolio', foto);
    }
    const { error } = await db.from('perfiles').update(cambios).eq('id', yo.id);
    if (!fallo(error)) aviso('Perfil guardado.');
  });

  alEnviar('#f-obra', async (form, d) => {
    const archivo = await subirArchivo('portafolio', d.get('archivo'));
    const { error } = await db.from('obras').insert({ titulo: d.get('titulo').trim(), descripcion: d.get('descripcion').trim() || null, archivo });
    if (fallo(error)) return;
    form.reset();
    aviso('Obra publicada en tu portafolio.');
    await cargarAportes();
  });

  alEnviar('#f-investigacion', async (form, d) => {
    const pdf = d.get('archivo');
    const enlace = d.get('enlace').trim() || null;
    if (!pdf.size && !enlace) return aviso('Adjunta un PDF o pega un enlace.', true);
    const { error } = await db.from('investigaciones').insert({
      titulo: d.get('titulo').trim(),
      resumen: d.get('resumen').trim() || null,
      anio: Number(d.get('anio')) || null,
      archivo: pdf.size ? await subirArchivo('investigaciones', pdf) : null,
      enlace,
    });
    if (fallo(error)) return;
    form.reset();
    aviso('Investigación publicada en el repositorio.');
    await cargarAportes();
  });

  $('#salir').addEventListener('click', () => db.auth.signOut());
}
