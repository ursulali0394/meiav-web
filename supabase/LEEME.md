# Cómo activar las cuentas

1. Crear un proyecto en https://supabase.com (plan gratuito).
2. SQL Editor: pegar todo `esquema.sql` y pulsar Run.
3. Authentication > URL Configuration:
   - Site URL: `https://meiav-web.vercel.app`
   - Redirect URLs: `https://meiav-web.vercel.app/cuenta.html`
4. Correos: el envío incluido en Supabase es solo para pruebas. Para que cualquiera pueda registrarse,
   configurar un SMTP propio en Authentication > Emails.
5. Project Settings > API: copiar la URL y la clave pública (anon o publishable) en `web/js/config.js`.
   Nunca la clave `service_role` ni la `secret`.

## Ver las solicitudes de talleres y las inscripciones
Table Editor > `solicitudes_taller` o `inscripciones` (se pueden descargar como CSV).
No llega aviso por correo: hay que entrar a revisar.
El plan gratuito pausa el proyecto tras una semana sin actividad; se reactiva desde el panel.

## Aprobar una cuenta
Table Editor > perfiles > cambiar `aprobado` a `true`.
