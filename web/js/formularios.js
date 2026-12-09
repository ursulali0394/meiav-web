// Formularios de la portada: se activan cuando Supabase está configurado en config.js
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

if (SUPABASE_URL && SUPABASE_KEY) {
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const db = createClient(SUPABASE_URL, SUPABASE_KEY);
    document.querySelectorAll('form[data-tabla]').forEach((form) => activar(db, form));
  } catch {
    document.querySelectorAll('form[data-tabla] .nota').forEach((n) => {
      n.textContent = 'No pudimos conectar. Revisa tu internet y recarga la página.';
    });
  }
}

function activar(db, form) {
  const campos = form.querySelector('fieldset');
  const nota = form.querySelector('.nota');
  campos.disabled = false;
  nota.textContent = '';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = {};
    // La casilla de autorización no tiene "name": es obligatoria y no se guarda aparte
    for (const [campo, valor] of new FormData(form)) datos[campo] = valor.trim() || null;
    campos.disabled = true;
    nota.textContent = 'Enviando…';
    try {
      const { error } = await db.from(form.dataset.tabla).insert(datos);
      if (error) throw error;
      form.reset();
      nota.textContent = '¡Recibido! La Mesa se pondrá en contacto contigo.';
    } catch {
      nota.textContent = 'No se pudo enviar. Revisa los datos e inténtalo de nuevo.';
    } finally {
      campos.disabled = false;
    }
  });
}
