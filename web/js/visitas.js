// Contador de visitas propio: guarda solo la página y la fecha, una vez por pestaña
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const pagina = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
const local = ['localhost', '127.0.0.1'].includes(location.hostname);

if (SUPABASE_URL && SUPABASE_KEY && !local && !sessionStorage.getItem('visita:' + pagina)) {
  sessionStorage.setItem('visita:' + pagina, '1');
  fetch(SUPABASE_URL + '/rest/v1/visitas', {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ pagina }),
    keepalive: true,
  }).catch(() => {});
}
