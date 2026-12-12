# Bitácora de cambios

Anotar aquí cada cambio, con la fecha más reciente arriba.

## 11 de diciembre de 2026 (editor ampliado)

- Blog: cada entrada puede llevar un video de YouTube o Instagram (se pega el enlace y se ve incrustado; no se sube video a Supabase) y una galería de hasta 20 fotos.
- El equipo de la Mesa, las fichas didácticas y los talleres pasan a ser tarjetas editables desde el panel. Botón «Copiar las tarjetas actuales» para traer lo que hoy está en la página antes de editar. El formulario «Solicitar un taller» toma la lista de talleres del panel.
- Nueva sección del panel «Textos y fotos fijos»: títulos y textos de portada, fichas, talleres, Quiénes somos y Teje con nosotros, el video de la portada (YouTube o Instagram) y algunas fotos. Lo que no se cambia queda como está en `index.html`, y si Supabase no responde la página se ve como siempre.
- Pendiente: correr `supabase/contenido_extra.sql` en Supabase (lo hace Ursula). Hasta entonces la página sigue igual y el panel avisa si falta.

## 11 de diciembre de 2026 (administradores)

- Sección «Administradores» en el panel: dar o quitar acceso por correo, sin entrar a Supabase. Se activa con `supabase/administradores.sql`.

## 11 de diciembre de 2026

- Se corrió `administradores.sql` en Supabase: funciones `admin_lista`, `admin_agregar` y `admin_quitar` creadas y comprobadas, para dar o quitar permisos de administrador por correo desde el panel.
- Se corrieron `admin.sql` y `contenido.sql` en Supabase (en ese orden). Cuenta administradora: meiavfusagasuga@gmail.com, creada desde Authentication > Users con confirmación automática. Comprobado: `publicaciones` vacía, una fila en `administradores` y bucket `contenido` creado.
- La tarea «Mantener Supabase activo» de GitHub Actions ya sale en verde (antes fallaba con 404 por falta de la tabla).
- Web migrada a la cuenta de Vercel de la Mesa (meiavfusagasuga@gmail.com). Dirección nueva: https://meiav.org (comprada en Vercel); mientras se activa también responde https://meiav-web-lemon.vercel.app.
- El repositorio pasó a ser público para que Vercel (plan Hobby) publique también los cambios de Alex.
- Actualizadas las direcciones en `README.md` y `supabase/LEEME.md`. En Supabase hay que poner `https://meiav.org` como Site URL y `https://meiav.org/cuenta.html` en Redirect URLs.
- Editor de contenido en el panel de administrador: entradas del blog, eventos de la agenda y convocatorias, con imagen y enlace opcionales, publicar u ocultar. Se activa con `supabase/contenido.sql`.
- La portada muestra ese contenido encima de lo que ya estaba; agenda y convocatorias vencidas se ocultan solas.
- Tarea en GitHub Actions que consulta Supabase cada 3 días para que no se pause.
- Corregido el correo del administrador en `admin.sql` (meiavfusagasuga@gmail.com).

## 10 de diciembre de 2026

- Panel de administrador en `admin.html` (con correo y contraseña): registrados, aprobación de cuentas, solicitudes, obras, investigaciones y visitas. Se activa con `supabase/admin.sql`.
- Contador de visitas propio (solo página y fecha).

## 9 de diciembre de 2026

- «Teje con nosotros»: botones «Crear mi cuenta» e «Iniciar sesión».
- Se quitó el formulario de «Teje con nosotros»: para unirse queda un solo camino, «Crear mi cuenta».
- Formularios de solicitud de taller e inscripción listos para guardar en Supabase; proyecto de Supabase creado y conectado en `web/js/config.js`.
- Sombra suave en el logo de la barra y en los logos en movimiento (PME y Alcaldía sin efectos).
- Rótulo de la portada en una línea, barra de menú crema con sombra y sombra sutil en los botones.
- Ícono en la tarjeta «Tu propuesta» de talleres, en el espacio de la foto.
- Título de la portada en cuatro líneas en mayúscula, como un solo bloque, con «Enseñamos» e «Investigamos» más grandes.
- Indicaciones de Mauricio (audios): las fichas didácticas descargables van primero; para inscribirse hay que subir al menos una ficha (reemplaza «una tarjeta al año»); evalúan miembros de la Mesa con un docente de la UPN; el repositorio empieza con las tesis de la Profesionalización.
- Diseño: textos agrupados y misma separación entre grupos, muestra centrada, Sumapaz en tono claro con los municipios en dos filas de cinco.
- Ajustes de diseño: encabezado equilibrado; Barro, Hilo y Luz en la barra azul; botones en lugar de enlaces; foto del laboratorio de fotobordado en «Lleva un taller»; espacios y tarjetas parejos; líneas punteadas delgadas y curvas como hilo; PME y Alcaldía fijos y demás logos en movimiento.
- Portada: se quitó el logo debajo del título y se agrandó el video.
- Secciones y botones del modelo sugerido incorporados con el nombre MEIAV: talleres, solicitud de taller, tarjetas didácticas, lo más reciente, La Mesa, únete, agenda, repositorio, convocatorias, Sumapaz y directorio. Título del modelo en la portada, logo debajo y video en el mismo lugar.
- Formularios visibles pero desactivados (falta la base de datos). Botones sin destino marcados «pronto».
- Confirmado: la socialización es el 10 de diciembre (se quitó la entrada del 22), las reglas de tarjetas siguen igual, la meta RedArtes sigue en pie y los convenios con los museos de Silvania y Pasca están en gestión.
- No se incluyeron teléfono ni correo del modelo.
- Biografías de todo el equipo, tomadas del chat «Mesa de Educadores».
- Fotos de las siete personas del equipo en sus tarjetas.
- Preparadas las cuentas con Supabase: registro, perfil público, portafolio y repositorio de investigaciones (falta crear el proyecto; ver `supabase/LEEME.md`).
- Video resumen en la portada (copia optimizada a 720p, 36 MB).
- Comentario del coordinador: el contenido debe ser más general y no centrado en los talleres; estos van en el blog como noticias o eventos.
- Portada y menú generales: La Mesa, Tarjetas didácticas, Territorio y Blog.
- Nuevo Blog con tres entradas: Muestra del 10 de diciembre (evento), «Barro, Hilo y Luz: así fue el encuentro» (programa, laboratorios, foro y galería) y Talleres para el aula y la comunidad.

## 7 de diciembre de 2026

- Primer borrador de la página a partir del documento de contexto de Alex.
- Logos oficiales en cabecera, portada y pie.
- Fotos de los invitados al foro: Ferney Pinzón Reyes y Alexandra Arévalo.
- VIOS agregado en "Apoyan".
- Textos actualizados con el paquete completo: la Mesa, qué buscamos, equipo, programación y citas.
- Muestra y socialización: jueves 10 de diciembre, 3:00 p. m., en VIOS · Piedra Grande.
- Galería con 58 fotos. Incluye fotos con niños (confirmado por Úrsula). Fuera la 09 y la 54, del montaje de una exposición que no salió de los laboratorios.
- Logo de CAMPUS con la palabra reconstruida. Pendiente cambiarlo por el original de la fundación.
- Repositorio privado en GitHub, con invitación a alex14bernal.
- Página publicada en https://meiav-web.vercel.app. Úrsula indicó que los logos de Alcaldía, Secretaría de Cultura y PME ya están listos.
- Cada cambio que se suba a la rama `main` se publica solo.
- Tres secciones tomadas del primer diseño: Oferta de talleres, Tarjetas didácticas (en construcción) y Territorio Sumapaz. Sin formularios ni contacto por ahora.

## Pendiente

- Relatoría.
- Redes sociales o correo de contacto de la Mesa.
- Confirmar duración, cupos y condiciones de los talleres.
- Confirmar con sus autores los títulos de ejemplo de las tarjetas didácticas.
- Logo oficial de CAMPUS.
- Fotos de la muestra del 10 de diciembre.
