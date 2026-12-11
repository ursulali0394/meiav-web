# Cómo activar las cuentas

1. Crear un proyecto en https://supabase.com (plan gratuito).
2. SQL Editor: pegar todo `esquema.sql` y pulsar Run.
3. Authentication > URL Configuration:
   - Site URL: `https://meiav.org`
   - Redirect URLs: `https://meiav.org/cuenta.html`
4. Correos: el envío incluido en Supabase es solo para pruebas. Para que cualquiera pueda registrarse,
   configurar un SMTP propio en Authentication > Emails.
5. Project Settings > API: copiar la URL y la clave pública (anon o publishable) en `web/js/config.js`.
   Nunca la clave `service_role` ni la `secret`.

## Ver las solicitudes de talleres
Table Editor > `solicitudes_taller` (se pueden descargar como CSV).
No llega aviso por correo: hay que entrar a revisar.
El plan gratuito pausa el proyecto tras una semana sin actividad; se reactiva desde el panel.

## Aprobar una cuenta
Table Editor > perfiles > cambiar `aprobado` a `true`.

## Panel de administrador
Enlace: https://meiav.org/admin.html (no aparece en el menú; pide correo y contraseña).
Activarlo una sola vez:
1. Crear la cuenta del administrador en `cuenta.html` y confirmar el correo.
2. SQL Editor: pegar todo `admin.sql`, revisar el correo de la última instrucción y pulsar Run.

Muestra personas registradas (y permite aprobarlas), solicitudes de talleres, obras, investigaciones y visitas.
Las visitas se cuentan desde que se activa; solo guardan página y fecha.

## Editar el contenido (blog, agenda y convocatorias)
En el panel de administrador, sección «Contenido de la página». Lo que se guarda sale en la página al instante,
sin tocar el código. Lo nuevo aparece encima de lo que ya estaba escrito en `index.html`.
Los eventos de la agenda y las convocatorias cuya fecha ya pasó se ocultan solos.
Activarlo una sola vez (después de `admin.sql`): SQL Editor, pegar todo `contenido.sql` y pulsar Run.

## Que la base de datos no se pause
El plan gratuito pausa el proyecto tras 7 días sin actividad. En GitHub, `.github/workflows/mantener-supabase.yml`
hace una consulta cada 3 días. Para revisarlo: pestaña Actions del repositorio > «Mantener Supabase activo»
(el botón «Run workflow» lo corre a mano). Si sale en rojo, revisar que `contenido.sql` esté corrido.

## Agregar o quitar administradores
En el panel, sección «Administradores»: escribir el correo y pulsar «Dar acceso». La persona primero crea su
cuenta en `cuenta.html` y confirma el correo. Nadie puede quitarse a sí mismo.
Activarlo una sola vez (después de `admin.sql`): SQL Editor, pegar todo `administradores.sql` y pulsar Run.
