# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto sigue [Versionado Semántico](https://semver.org/lang/es/). Cómo se publica una versión: [docs/gestion-de-configuracion.md](docs/gestion-de-configuracion.md).

## [Unreleased]

## [1.7.0] - 2026-12-02

### Added

- Tras las elecciones, `lanuevahistoria.tech` muestra una página de agradecimiento a San Lorenzo, con el mensaje de Carlos y sus redes. Cualquier enlace del sitio anterior lleva a esta página.

## [1.6.0] - 2026-11-28

### Added

- Portada: nueva sección «Carlos en video», después de «Conoce a Carlos», con hasta 12 videos en tarjetas verticales: 3 a la vista en la computadora, 2 en tablet y 1 en el celular, que se pasan con las flechas o deslizando. Cada video se reproduce dentro de su tarjeta (uno a la vez) y se puede compartir. Se edita desde el modo edición, como los carruseles; sin videos, la sección no se muestra.
- Videos: cada video del sitio tiene un botón para compartirlo, abajo a la derecha de su portada. En el celular abre el menú de compartir del teléfono (WhatsApp, Facebook…); en la computadora copia el enlace. Un video subido en MP4 se comparte con su página; uno de YouTube, Facebook, TikTok o Vimeo, con su propio enlace.
- Videos: además de pegar un enlace, en el panel se puede subir un video MP4 de hasta 95 MB en las páginas de Carlos, las entrevistas, el carrusel de piezas de la portada y las evidencias de las obras. Se ve con su calidad original, toma solo su formato y una imagen del propio video como portada, y cada uno tiene su página para compartirlo en redes, con su imagen y su título en la vista previa.
- Guía animada: Carlos te enseña a usar la página en menos de 2 minutos, con su voz. Señala el menú, las propuestas, las preguntas, la accesibilidad, el contacto y cómo enviar una alerta o una sugerencia, y si no tienes sesión, cómo crear tu cuenta y el correo de confirmación que te llegará. En la primera visita a la portada te invita a verla, y después puedes abrirla con el botón amarillo junto al de accesibilidad. Puedes pausarla, silenciarla o saltarla en cualquier momento.
- Portada: botón «Avance de obras» junto a «¿Y tú, qué propones?», para ver cómo van los trabajos.
- Portada: nueva sección «Lo que San Lorenzo quiere saber», antes de las redes, con las 12 primeras preguntas de «Conoce más sobre mí» en tarjetas numeradas de dos columnas y el botón «Ver todas las preguntas». Su título y su texto se editan como los demás.
- «Conoce más sobre mí»: hasta 20 preguntas. Las 6 primeras siguen en «Una conversación con Carlos» y el resto va al final de la página, en «Más preguntas a Carlos».
- «Por qué quiero ser alcalde»: nueva sección «Entrevistas», con hasta 8 entrevistas en tarjetas que muestran la portada, el medio y el título, y se reproducen dentro de la tarjeta. Las verticales (TikTok, reels) muestran su portada completa y al reproducirse la tarjeta crece a formato vertical. En el panel, las entrevistas tienen su propia pestaña, «Entrevistas», junto a «Videos», donde se escribe el medio de cada una.

### Changed

- Panel y edición de la portada: las explicaciones largas de los campos pasan a un botón «?» junto al título, que las muestra al pulsarlo. Bajo el campo quedan solo los límites, las medidas y los formatos.
- Política de privacidad y Términos y condiciones: escritos en un lenguaje más simple y corto. No cambia qué datos se usan ni para qué.
- Publicar (desde el panel o desde el modo edición) pide tu contraseña, o un código enviado a tu correo si entras solo con Google, como al cambiar el rol de una cuenta.
- La sesión dura 7 días desde que inicias sesión, aunque sigas usando el sitio; después hay que volver a entrar.
- Si alguien usa una copia de tu sesión desde otro equipo, esa sesión se cierra y hay que volver a entrar en ella. Las de tus otros equipos siguen abiertas.
- Portada: las redes se muestran en una franja azul con el título, el texto y un botón redondeado por red, con el color de cada una. Ya no llevan la descripción ni el usuario de cada red.
- «Conoce más sobre mí»: las preguntas se ven como tarjetas numeradas que se abren al pulsarlas.
- Panel, «Conoce más sobre mí»: la pestaña «Entrevista» se llama ahora «Preguntas».

### Fixed

- Contador de visitas de la portada: las personas que comparten wifi o red móvil cuentan por separado, una persona que vuelve al sitio tras 30 minutos sin actividad cuenta otra visita, y una visita que no se pudo enviar se reintenta.
- Panel, Participación: al pulsar la foto de una alerta se abre en grande dentro de la página, como en el historial público, en lugar de abrir su dirección en otra pestaña.
- Los enlaces a páginas del sitio (respuestas del chat, botones de la portada) ya no aceptan direcciones internas que no son una página.

## [1.5.0] - 2026-11-21

### Added

- Sugerencias y Alerta ciudadana: la caja del historial tiene dos pestañas, «Públicas» y «Mías». En «Públicas» se ven las sugerencias de todos los vecinos y las alertas que el equipo publicó, con el nombre de quien la envió (o «Anónimo») y la marca «Tuya» en las propias. Se ven también sin iniciar sesión.
- Panel, Participación: interruptores «Publicada en el sitio» (alertas) y «Mostrar el nombre», y un botón rojo para borrar una alerta o sugerencia, que pide tu contraseña.
- Botón flotante de WhatsApp abajo a la izquierda en las páginas públicas; aparece al pasar el primer banner.
- Panel, Redes sociales: WhatsApp acepta también el enlace de una comunidad (https://chat.whatsapp.com/…). En la portada, la tarjeta dice entonces «Únete a la comunidad».
- «Por qué quiero ser alcalde» y «Conoce más sobre mí»: hasta seis videos por página, uno debajo de otro, cada uno con su título y su texto.
- Portada: el carrusel de piezas admite también videos de Facebook, TikTok, YouTube o Vimeo, mezclados con las imágenes (hasta 4 imágenes y 4 videos). Cada video se ve con su portada y su título, y se reproduce dentro del carrusel; mientras suena, el carrusel no avanza. Al pegar el enlace se usa la imagen del video como portada.
- Obras en ejecución y páginas de cada propuesta: las evidencias del avance admiten también videos de Facebook, TikTok, YouTube o Vimeo (hasta 4 por obra), mezclados con las fotos. Cada video se ve en su formato con su pie, se reproduce dentro del carrusel y se detiene al pasar a otra foto. En el panel, las fotos y los videos se añaden desde un solo cuadro y se listan debajo, cada uno con su pie; un video se reproduce al pulsar su miniatura, y si su plataforma no deja mostrarlo, no se guarda y queda marcado en rojo.
- Portada, modo edición: el botón de la segunda diapositiva («Conoce a Carlos») se puede cambiar. Su texto se edita pulsándolo, y en «Cambiar imágenes» se elige a dónde lleva: una página del sitio o un enlace de Facebook, TikTok, Instagram o YouTube, que se abre en otra pestaña. Sin enlace, el botón se ve apagado.

### Fixed

- Panel, Participación: los interruptores «Mostrar el nombre» y «Publicada en el sitio» cambian al instante y la lista ya no salta ni pierde el lugar donde estabas. Si otra persona lo cambió mientras tanto, el interruptor vuelve a su posición y la lista se actualiza.
- Panel: al guardar con el teclado, el foco se queda en el botón pulsado.
- Celular con el texto aumentado al máximo: la cabecera ya no se sale de la pantalla cuando aparece la campana de avisos. El botón de la cuenta muestra solo su ícono.
- Panel, videos: al cambiar el enlace de un video, su portada ya no se queda con la imagen del video anterior. Al pegar un enlace se usa la imagen del video si su plataforma la ofrece, y al volver a un enlace anterior vuelve su imagen.
- Panel y modo edición: los botones para quitar se ven en rojo: los de las listas (preguntas, fotos, banners, personas) y «Quitar foto» de Biografía y Mi equipo y «Quitar» de la imagen para celular de un banner, que además llevan un tacho.
- Portada, modo edición: el carrusel principal ya no cambia de diapositiva mientras se edita uno de sus textos.
- Obras en ejecución y páginas de cada propuesta: las fotos del avance de una obra se abren en grande al pulsarlas, como las de las parroquias.
- Alerta ciudadana: la foto de una alerta del historial se abre en grande al pulsarla.
- Modo edición: la ventana para editar un carrusel de la portada y la de «Editar texto» en celular ya no se cierran al tocar fuera de ellas, así no se pierde lo escrito. Se cierran con «Cancelar» o la X.
- Portada (modo edición) y panel (Biografía, Obras, Mi equipo, parroquias y páginas de Carlos): mientras sube una foto, «Guardar borrador» sigue desactivado aunque se escriba, así ya no se guarda sin la foto nueva. Si se elige una foto mientras se guarda, se pide esperar y volver a elegirla. En la portada, la descripción del retrato escrita durante la subida ya no se borra.

### Changed

- Mi equipo: las fotos de cada parroquia cambian cada 3 segundos (antes, 5).
- Sugerencias: la idea pide al menos 10 caracteres (antes, 15).
- Registro, alertas, sugerencias y chat: la casilla de aceptación es más corta: «Tengo 16 años o más y acepto los Términos y condiciones y la Política de privacidad, incluida la publicación de mis sugerencias y de las alertas aprobadas.»
- Obras en ejecución, propuestas y Mi equipo: el pie de cada foto ya no la tapa. Si es largo, la franja azul de abajo se alarga y la foto queda donde estaba. En celular las fotos se pasan deslizando, sin flechas.
- Galerías: al ampliar una foto, su pie ocupa el ancho de la foto; en celular se muestran tres líneas y «Ver más…» abre el texto completo.
- Panel: los pies y las descripciones de las fotos admiten hasta 300 caracteres (antes 200).
- Términos y condiciones, Política de privacidad y casilla de aceptación: las sugerencias se publican con tu nombre y las alertas que el equipo apruebe se publican sin él salvo que el equipo elija mostrarlo. Antes del próximo envío se pide aceptar de nuevo.
- Panel, videos: la portada se quita con un botón rojo junto a su miniatura.
- «Por qué quiero ser alcalde» y «Conoce más sobre mí»: las tarjetas son ahora las de «Principios que nos definen» y «Valores que nos unen» del Partido Social Cristiano, seis en cada página. El título de cada grupo se cambia desde el modo edición.
- Portada: una imagen subida en la segunda diapositiva se ve completa, sin recortes, en celular y en escritorio. La imagen que viene con el sitio se ve igual que antes.
- Portada, modo edición: el carrusel de piezas admite hasta 4 imágenes (antes 8), y su botón dice «Cambiar imágenes y videos».
- Mi equipo: las parroquias se llaman «Ancón de Sardinas (Palmareal)», «5 de Junio», «Mataje» y «San Javier».

### Removed

- Panel, páginas de Carlos: la sección «Tarjetas».
- «Conoce más sobre mí»: el retrato de la cabecera y su sección en el panel. Las tarjetas ya no se crean ni se cambian desde el panel.

## [1.4.2] - 2026-11-10

### Changed

- Panel, Usuarios: el filtro por rol incluye «Analista».
- Galería de fotos de «Conoce más» y «Por qué quiero ser alcalde» y visor de fotos: cambian de foto al deslizar el dedo en horizontal, como los carruseles. Al desplazar la página hacia arriba o hacia abajo ya no cambian de foto sin querer.

### Fixed

- Modo edición, carruseles de la portada: después de subir imágenes, los botones «Cancelar» y «Guardar borrador» ya no se desplazan hacia arriba ni desaparecen al escribir las descripciones.
- Modo edición, carruseles de la portada: al guardar sin describir una imagen, cada descripción que falta se marca en rojo con «Completa este campo.», como en el panel.

## [1.4.1] - 2026-11-09

### Fixed

- Panel, Propuestas y Obras: al elegir otra propuesta u obra y volver, lo escrito sin guardar sigue ahí, como ya pasaba en Parroquias y en Acerca de Carlos. Si una foto termina de subir después de cambiar de obra, se queda en la obra donde se subió.
- Chat y alerta ciudadana: si la conexión falla y el envío se repite, ya no cuenta como otro envío para el límite de mensajes.
- Herramientas de accesibilidad: con «Fondo claro» o «Alto contraste», la cabecera naranja de «Mi cuenta» y del panel de administración pasa a fondo blanco, como en el resto de páginas.

## [1.4.0] - 2026-11-08

### Added

- Portada, primer banner en computadora: al pasar el mouse sobre Carlos, su figura se amplía un poco con una sombra, y el carrusel espera mientras el mouse sigue encima.

### Changed

- Modo edición, carrusel principal: el primer banner queda fijo, siempre en el primer lugar y sin opción de quitarlo. Los demás banners se pueden mover y quitar como antes.
- Portada, primer banner en celular: Carlos aparece recortado sobre el público, junto a los textos, en lugar de la foto con el fondo naranja.
- Modo edición, carrusel principal: el primer banner ya no ofrece «Imagen para celular», porque tiene su propia versión.

## [1.3.0] - 2026-11-07

### Added

- Panel, video de «Acerca de Carlos»: al guardar, si Facebook, YouTube o Vimeo no permiten mostrar el video en otros sitios (por la música, porque su dueño lo desactivó o porque es privado), no se guarda y el aviso explica qué hacer junto al enlace. Con un enlace de TikTok se recuerda que, si usa música con derechos, puede verse sin sonido.
- Para quien administra el sitio: campana de avisos a la derecha de «Mi cuenta», con el número de todo lo pendiente. Avisa de los videos publicados que ya no se pueden ver en el sitio y de las alertas ciudadanas y sugerencias nuevas o en revisión; cada aviso lleva directo a su lugar del panel, con el filtro puesto. Se pone al día sola.
- Al entrar al sitio, si algún video publicado ya no se puede ver, una notificación lo avisa con un botón que lleva al panel. Ahí la pestaña, la sección y el enlace del video aparecen marcados en rojo hasta corregirlo.
- Notificaciones al guardar un borrador o cambiar un estado o un rol en el panel, y al terminar una publicación (o si falla). Se cierran solas; una línea debajo muestra cuánto tiempo queda, y se detiene con el mouse encima.

### Changed

- Publicar: si un video del borrador no se puede ver en el sitio, no se publica ningún cambio hasta cambiarlo, y el aviso dice cuál es.
- Modo edición: sus avisos tienen el nuevo diseño, y al pulsar «Publicar» ya no se avisa en ese momento sino cuando la publicación termina.

## [1.2.0] - 2026-11-06

### Added

- En la portada, antes de «Propuestas», un carrusel con las fotos de Carlos y su equipo, con el público de fondo a los lados. Aparece cuando tiene imágenes y, al tocar una, se abre en grande.
- «Mi equipo» separa a las personas en Prefecto, Concejales urbanos y Concejales rurales. Cada concejal principal aparece con su suplente debajo (en celular, a su lado).
- Al pulsar la tarjeta del prefecto se abre su presentación y su trayectoria.
- Panel: el cargo de cada persona del equipo se elige de una lista (tipo y puesto), y el prefecto lleva presentación y trayectoria por puntos, con su vista previa.
- Modo edición: el carrusel del equipo se llena desde la portada con «Agregar imágenes». Solo admite imágenes horizontales.

### Changed

- Nuevo diseño de las tarjetas de «Mi equipo»: la persona recortada sobre un arco amarillo, con zoom al pasar el mouse. Las fotos se suben sin fondo (PNG o WebP).
- En la portada, «Chat» de la franja «Tu voz cuenta» lleva un borde dorado que se desvanece hacia la derecha, como una tarjeta junto a «Alerta ciudadana» y «Sugerencias».
- Campos de texto de la cuenta, la participación y el panel: el campo en el que escribes se resalta con un borde más grueso en lugar de un contorno separado, y un campo con error se marca en rojo, con su etiqueta y el mensaje debajo. Todos tienen el mismo aspecto: los nombres de los hitos de Obras se ven como campos y el cuadro de texto de las alertas y sugerencias es un poco más bajo.
- Panel: al guardar con datos vacíos se marcan todos los campos que faltan con «Completa este campo.» y el cursor va al primero; la marca se quita al escribir.
- Panel, cifras de cada propuesta: si falta espacio, la etiqueta ocupa su propia línea y la cifra va debajo junto a los botones, para que el texto no se corte; con un error, los campos y los botones no se descuadran. Con la letra agrandada desde el panel de accesibilidad, si la cifra no cabe junto a los botones, estos pasan a su propia línea y la cifra se lee entera.

### Fixed

- Panel: una foto de más de 40 megapíxeles se rechaza al elegirla, sin esperar a que se suba, y si eliges otra mientras una se está subiendo, te avisa que esperes en vez de subir las dos a la vez.
- En celular es más fácil tocar las migas de pan, los puntos de la biografía, los de los carruseles de la portada y el botón del menú: responden en una zona más amplia sin cambiar cómo se ven.
- Panel: si se pierde la conexión al buscar, filtrar o cambiar de página en Usuarios, o al cambiar de página o actualizar el historial de Publicaciones, ahora se muestra un aviso en lugar de quedarse sin responder.

## [1.1.0] - 2026-11-05

### Added

- Modelo 3D del coliseo en la página de la propuesta «Educación», con sus colores: techo y muros grises, franjas de ladrillo y el letrero «COLISEO» (1,06 MB).
- Modelo 3D del Centro Deportivo de Alto Rendimiento en la página de su propuesta: estadio, coliseo con piscinas, canchas, viviendas y la entrada con su letrero (30 MB).
- Los modelos 3D pesados se ven con el botón «Ver el modelo 3D · 30 MB»: la animación de carga muestra cuánto falta, y en las visitas siguientes el modelo aparece sin volver a descargarse.
- El modelo 3D del Centro de alto rendimiento se puede recorrer: se mueve con clic derecho o con dos dedos, se acerca hasta ver de cerca las piscinas, las canchas o las gradas, y un clic en el cielo vuelve al estadio. Gira más despacio y empieza con el predio más grande.
- Página «Mi equipo», en el menú y con el botón «Conoce a mi equipo» de la portada: el equipo con su foto, su nombre y quién es (sin foto se ve una silueta), y las 12 parroquias, cada una con su texto y sus fotos. Las fotos pasan solas en un carrusel y se ven en grande al pulsarlas.
- Panel: pestaña «Mi equipo» para editar el equipo (hasta 9 personas, con foto opcional) y el texto y las fotos (hasta 6) de cada parroquia.
- Se pueden subir fotos AVIF en el panel y en las alertas. Una foto HEIC del iPhone que no se puede subir avisa cómo hacerlo.
- Las imágenes de los dos carruseles de la portada se cambian desde el modo edición, con el botón «Cambiar imágenes» de cada uno: hasta 5 banners, cada uno con una imagen opcional para celular, el retrato de la segunda diapositiva y hasta 8 piezas de campaña. Se guardan como borrador y se ven al publicar.
- Nueva propuesta «Mercado local», una tienda en línea para los comercios, emprendimientos y oficios de San Lorenzo, con sus cifras y el avance de la obra. En lugar de un modelo 3D, su página lleva una tarjeta con el logo animado de Mercado Local que abre su sitio en otra pestaña.

### Changed

- En la portada, «¿Y tú, qué propones?» pasa a ser una franja a todo el ancho debajo de las ocho propuestas.
- En la biografía, un momento sin foto muestra «Aún no hay foto de este momento.» en lugar de «Foto pendiente».
- «Acerca de nosotros» pasa a llamarse «Acerca de mí», y «Conoce más sobre Carlos», «Conoce más sobre mí». Las direcciones de las páginas no cambian.
- La galería de «Conoce más sobre mí» con una sola foto la muestra en grande sin flechas ni miniaturas.
- Los correos de la cuenta usan el amarillo de la campaña, con el logo nítido y una cabecera nueva más liviana.
- El logo de la cabecera del sitio se ve nítido en celulares y conserva su placa amarilla en los modos de fondo claro y alto contraste.
- Panel y modo edición: al subir fotos, publicar, traer la imagen de un video o guardar los carruseles de la portada se ve la animación de carga, que queda a la vista aunque el formulario sea largo.
- El modelo 3D del Centro de alto rendimiento llega antes la primera vez que se abre, porque se guarda en la red de Cloudflare.
- Panel: la ayuda de la portada del video es más corta.

### Fixed

- En la portada, el espacio entre secciones también se reduce con la ventana justo a 1190 o 760 px de ancho, como a un píxel menos.
- El modelo 3D del Centro de alto rendimiento ya no muestra rayas grises en el borde de la pista al girarlo, y se mueve con más fluidez.
- Los modelos 3D se descargan comprimidos: el estadio ocupa 16 MB de datos en vez de 30, y el de paneles solares 80 KB en vez de 289.
- Una foto de más de 40 megapíxeles ya no se rechaza con «Sube una foto JPG, PNG o WebP»: el aviso dice cuánto mide y el máximo (por ejemplo, 8000 × 5000 px).
- El formulario de alertas ya no se traba al elegir una foto de muchos megapíxeles: avisa en el momento si supera los 40 y muestra una miniatura liviana.

### Security

- Panel, pestaña Usuarios: cambiar el rol de una cuenta, desactivarla o reactivarla pide confirmar con tu contraseña en una ventana. Si tu cuenta entra solo con Google, se confirma con un código que llega a tu correo.

## [1.0.0] - 2026-10-25

Primera versión numerada: recoge todo lo hecho desde el inicio del proyecto.

### Added

- Gestión de configuración: versiones semánticas, plantilla de PR, registro de decisiones (`docs/decisiones.md`) y guía de publicación (`docs/gestion-de-configuracion.md`).
- Reglas para agentes (`AGENTS.md` y `CLAUDE.md`) en el repositorio, con memoria local por equipo (`PROJECT_MEMORY.md`) y un mapa del código generado con Graphify.
- La portada del video de las páginas de Carlos se toma automáticamente de YouTube, Vimeo, Facebook o TikTok al pegar el enlace en el panel, en lugar de mostrar la imagen genérica de la campaña. Se puede cambiar por otra o pedirla de nuevo con «Usar la imagen del video».
- Participación ciudadana real, guardada en la base y solo con sesión iniciada:
  - **Alertas**: el tipo se elige con botones (agua, basura, alumbrado, baches, seguridad, otro). Para la foto hay una zona grande que en el celular ofrece cámara o galería; admite hasta 5 MB y se guarda sin datos de ubicación, en una carpeta privada que solo ven su autor y el equipo. Junto al formulario está el historial «Tus alertas» con el estado de cada una.
  - **Sugerencias**: el tema se elige con fichas.
  - **Chat**: responde con preguntas frecuentes editables desde el panel. Tiene micrófono (voz a texto) y «Leer en voz alta», que solo aparecen en los navegadores que lo permiten, y anota lo que no sabe responder.
  - Sin sesión, lo escrito y la foto se guardan; tras iniciar sesión (o crear la cuenta y entrar) se vuelve al formulario relleno. Reenviar no duplica nada.
- Panel:
  - pestaña **Participación** para revisar alertas y sugerencias y cambiar su estado (Recibida, En revisión, Atendida); si otra persona lo cambió antes, se avisa y no se pisa;
  - pestaña **Chat** con las preguntas frecuentes y las preguntas que quedaron sin respuesta;
  - sección **Redes sociales** con los enlaces de Facebook, TikTok y WhatsApp; WhatsApp se escribe como número.
- La página de cada propuesta muestra el avance de su obra (porcentaje, etapa, hitos y fotos; con modelo 3D, el modelo al lado de las fotos) en lugar de «Contenido en preparación» cuando hay una obra registrada.
- Despliegue de producción en `server-produccion/` (VPS con Docker detrás de Cloudflare): PostgreSQL, backend, publicador y nginx. Incluye la IP real del visitante (solo se acepta desde los rangos de Cloudflare), un límite de peticiones al acceso y los pasos completos en su README.
- Entorno local con Docker en `server-local/`: doble clic en `iniciar.cmd` comprueba los `.env`, instala o arranca Docker si hace falta, levanta PostgreSQL (con el usuario y la base de `DATABASE_URL`) y aplica las migraciones, levanta backend, sitio, publicador y Mailpit si el correo es local, y la primera vez pide el admin maestro. Ctrl+C lo detiene; cerrar la ventana lo deja encendido, y volver a abrirlo continúa donde estaba.
- Administración del contenido sin tocar el código. Todo cambio queda como borrador hasta que alguien pulsa «Publicar»; entonces el publicador (`bun run publicador`) recompila el sitio estático con el contenido publicado, que lee de la API, en pocos segundos; si la compilación falla, el sitio sigue con la versión anterior. En desarrollo basta recargar la página.
  - **Panel** en `/cuenta/panel/`: propuestas con sus cifras, línea de tiempo de la biografía con fotos, obras con hitos y fotos de evidencia, lista de textos del sitio, historial de publicaciones y usuarios. Se entra desde «Mi cuenta» con los permisos necesarios.
  - **Modo edición** sobre el propio sitio para los textos sueltos: contorno en cada texto editable, edición en línea en escritorio y en una hoja inferior en móvil. Solo lo descarga quien tiene permiso de edición. Los textos de los botones y los destinos de los enlaces no se editan.
  - **Roles**: un único admin maestro, que se crea y se transfiere solo por comando (`bun run admin:crear`, `bun run admin:transferir`); admin y coadmin editan y publican, y solo admin y maestro gestionan usuarios. En la gestión de usuarios hay filtros por texto, rol y estado, paginación, y activación o desactivación de cuentas (desactivar cierra sus sesiones).
  - **Fotos subidas**: se validan por contenido, se optimizan a WebP en tres anchos y se les quitan los metadatos EXIF, incluida la ubicación.
  - **Despliegue**: nginx sirve el sitio compilado, las fotos y la API; nuevo servicio `publicador` en Docker Compose.
- Franja de cifras (KPI) en la página de cada propuesta, con los datos que envió el cliente. Las de «Centro de alto rendimiento» son provisionales hasta que el cliente las confirme.
- Componente global de paginación para las listas del panel.
- Botón de pantalla completa en el visor 3D (API nativa; en iPhone, donde no existe, el visor ocupa la ventana y se cierra con el mismo botón o Escape). En pantalla completa el gesto vertical gira el modelo en vez de desplazar.
- Página «Obras en ejecución» en Ciudadanía: por cada propuesta muestra etapa, porcentaje de avance, nota, hitos y fecha de actualización. Los datos son de ejemplo y están marcados como provisionales; llegan por `contentRepository.getWorks()`. Cada obra ocupa una fila: la tarjeta de progreso y, al lado, un carrusel con las fotos de evidencia; en móvil las fotos quedan plegadas en un acordeón «Fotos del avance» bajo la tarjeta (en la semilla se toman de `src/assets/obras/<obra>-<n>.png`).
- Estructura inicial del repositorio (`frontend/`, `backend/`, `docs/`).
- Frontend (`frontend/`): migración completa del prototipo aprobado a Astro + Tailwind CSS v4, con paridad visual y funcional verificada (Playwright + comparación de capturas contra el prototipo).
- Capa de acceso a datos (`frontend/src/lib/data/`) con implementación local (mock) hoy y una implementación HTTP lista para conectarse al backend vía `PUBLIC_DATA_SOURCE`.
- `backend/README.md`: contrato de entidades y endpoints propuestos para cuando se implemente la API.
- Efecto de cortina de cristal en el carrusel de retrato: un panel translúcido sube y baja sobre la tarjeta, delimitado por una línea luminosa.
- Modelo 3D interactivo en la página de «Tecnologías emergentes» (`<model-viewer>`): se gira y se acerca, se carga solo al entrar en pantalla y respeta «Reducir movimiento» y el ahorro de datos del navegador. `bun run modelos` optimiza los `.glb` de `frontend/modelos-fuente/` hacia `frontend/public/models/`: el primero pasa de 2,69 MB a 282 KB (79 KB servido con gzip).
- Animaciones Lottie de la campaña con `lottie_light` (≈47 KB gzip, alojado en el sitio y cargado bajo demanda con reintento): la urna de «Lista 6» cubre los formularios de cuenta y ciudadanía mientras se envían o cargan datos, y la papeleta marcada acompaña la navegación entre páginas: se navega al completar una vuelta (≈0,9 s) mientras la página destino se precarga. El loader solo aparece si el envío tarda más de 200 ms. Con «Reducir movimiento» el loader queda en un fotograma fijo y la navegación no se retrasa; con ahorro de datos no se descargan.
- «Acerca de nosotros» pasa a desplegable en el menú, con tres páginas propias: Biografía, Por qué quiero ser alcalde y Conoce más sobre Carlos. La Biografía es una línea de tiempo de 6 hitos (a partir de la de la6.org) con años, textos y fotos provisionales. La portada de la sección enlaza esas tres páginas con un índice numerado. En la Biografía, la cinta del fondo queda fija mientras se recorre la línea de tiempo.

### Changed

- Todo inicio de sesión correcto (contraseña, Google o enlace por correo) lleva a la portada, o al formulario que quedó a medias.
- Los botones de guardar y publicar del panel, del perfil y del modo edición se ven grises y quedan desactivados mientras no hay cambios. Los formularios que validan al pulsar (acceso, registro, alertas…) siguen siempre activos.
- La franja de cifras (KPI) de cada propuesta queda centrada: antes `m-0` anulaba el centrado de `site-container`. Cada cifra va centrada en su columna, y con muchas cifras pasan a otra fila.
- En la página de una propuesta, «Conoce este eje» va primero y se retira la lista lateral «Explora las propuestas».
- Portada: el acceso a Alertas pasa a rojo y el de Sugerencias a amarillo; el del chat no cambia.
- Animaciones de carga más grandes: la del cambio de página pasa de 180 a 240 px (de 140 a 190 px en móvil) y la de envío o carga de datos, de 96 a 128 px.
- Los selectores llevan su propia flecha, con margen.
- El publicador acepta `SITE_DIR` para dejar el sitio en el volumen que sirve nginx.
- Cuando se activa el límite de intentos, el botón del formulario pasa a gris con un candado que se cierra y la cuenta atrás («Espera 0:59», «Espera 2 d 23 h»); al terminar vuelve a su estado. En el acceso, el aviso ofrece restablecer la contraseña con el correo ya escrito. Con «Reducir movimiento» el candado aparece cerrado, sin animación.
- Los correos de cuenta (confirmar el correo, restablecer la contraseña y terminar de entrar) son HTML con la marca: logo, foto de campaña, título como las cabeceras del sitio, botón y pie con #lanuevahistoria. Llevan las imágenes incrustadas y una versión de texto.
- Límite de intentos según OWASP: los fallos de contraseña tienen una sanción que crece (1 min, 5 min, 15 min, 1 h, 6 h y después 3 días) por correo+IP y por IP, guardada en la base para que sobreviva a reinicios. Quien acierta desde otra IP entra aunque haya un atacante bloqueado; las esperas son solo para ese correo desde esa IP, así que quien se olvidó la contraseña espera y entra. Quien llega al tope (3 días) se trata como atacante y su IP queda bloqueada para cualquier correo; si dos IPs llegan al tope con el mismo correo, el dueño entra con un enlace enviado a su correo. El aviso dice cuánto esperar y, en el primer bloqueo, sugiere restablecer la contraseña. Restablecerla levanta el bloqueo.
- «Iniciar sesión con Google» solo acepta correos de Gmail o Google Workspace; con una cuenta de Google hecha con otro correo se pide entrar con correo y contraseña. Desaparece la confirmación por correo de Google.
- El enlace de verificación del registro funciona en cualquier navegador sin volver a pedir la contraseña; los correos piden ignorarlos a quien no los solicitó.
- Recuperar, restablecer, añadir y cambiar la contraseña y subir fotos son seguros ante doble envío: no se mandan correos repetidos, repetir la misma operación responde como la primera y una foto idéntica se reutiliza. Con varias pestañas abiertas, renovar la sesión a la vez ya no cierra la sesión.
- Registro idempotente: enviar el formulario dos veces (doble clic, reintento, dos pestañas) crea una sola solicitud y manda un solo correo; pedir otro enlace pasado un minuto anula el anterior, así nunca hay dos válidos. Abrir otra vez un enlace de verificación ya usado confirma de nuevo en vez de dar «Enlace inválido».
- Publicar es idempotente: pulsar varias veces, o que varias personas publiquen a la vez, ya no crea publicaciones repetidas. Lo enviado a publicar deja de contar como pendiente en ese momento.
- Si dos personas editan lo mismo (un texto, una propuesta, una obra, la biografía, el rol o el estado de una cuenta), la segunda recibe un aviso y su guardado no pisa el de la primera. Repetir un guardado idéntico no falla.
- El avance de cada obra se calcula con sus hitos (completados ÷ total) en vez de escribirse a mano. La etapa es «Por iniciar» al 0 %, «Terminada» al 100 % y «En ejecución» en el resto; desaparece «Planificación». Con los datos de ejemplo, Agua potable pasa de 45 % a 60 %.
- Espaciado vertical más ajustado en todas las páginas interiores (propuestas, Ciudadanía, Obras, cuenta, «Acerca de nosotros», Biografía y 404): el contenido empieza a 24-32 px bajo la cabecera, las cabeceras naranjas bajan de 55-65 px a 40 px de relleno y los finales de página de 80-96 px a 56 px. El pie queda siempre al fondo de la ventana, sin alturas mínimas de relleno. Las secciones de la portada conservan sus 96 px.
- El botón azul de la cabecera pasa de «Reportar daño» a la cuenta: muestra «Iniciar sesión» o «Mi cuenta» según la sesión, y sale del menú para no repetirse. Reportar un daño sigue en Ciudadanía › Alerta ciudadana.
- Carrusel principal: los puntos pasan a una pastilla dentro del propio carrusel, con flechas de anterior y siguiente (a los lados en escritorio y junto a los puntos en móvil). Se retiran la franja superior «Carlos Astudillo · Candidato a alcalde» y la barra naranja de controles.
- El botón de accesibilidad pasa a la esquina inferior derecha y su panel se abre hacia arriba; queda por debajo de «Volver arriba» y en móvil el pie reserva espacio para que no se solapen.
- Los estilos se reparten en 14 archivos por componente (`base`, `header`, `hero`, `about`, `contact`…) en vez de un único `global.css` de 2439 líneas; `global.css` queda como punto de entrada con los `@import` y el `@theme`.
- Las cadenas de utilidades que se repetían en el markup se consolidan en las clases `.eyebrow`, `.button` y `.button-light`.

### Fixed

- Reintentar el envío de una sugerencia (por ejemplo, con mala conexión) ya no gasta el cupo de 5 envíos cada 10 minutos, tampoco si los reintentos llegan a la vez.
- En el panel, «Guardar borrador» sigue desactivado mientras se guarda aunque se siga escribiendo, se pulse Enter o se reordene el formulario, así que un doble clic ya no envía dos guardados.
- Publicar mientras otra persona guarda cambios ya no puede dejar en el sitio solo una parte de lo que esa persona guardó: el borrador se lee de una vez.

### Removed

- Documentos ya integrados en las páginas, los README y el plan previo a la publicación: borradores de aviso legal y términos, integraciones pendientes y plan de límite de intentos. También el plan de la franja de cifras en la portada, que se descartó en favor de las cifras de cada propuesta.
- Vercel (`frontend/vercel.json`) y Jenkins (`backend/Jenkinsfile`), junto con `backend/docker-compose.yml` y `backend/nginx.conf`: el despliegue vive ahora en `server-produccion/`.
- El campo «Nombre» de alertas y sugerencias, que ahora se toma de la cuenta.
- Las respuestas simuladas de alertas, sugerencias y chat.
- Dependencia `daisyui`: no se usaba ninguna de sus clases ni su mecanismo de temas; sus tokens de color pasaron a `@theme`.

[Unreleased]: https://github.com/exinoss/web-astudillo/compare/v1.7.0...HEAD
[1.7.0]: https://github.com/exinoss/web-astudillo/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/exinoss/web-astudillo/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/exinoss/web-astudillo/compare/v1.4.2...v1.5.0
[1.4.2]: https://github.com/exinoss/web-astudillo/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/exinoss/web-astudillo/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/exinoss/web-astudillo/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/exinoss/web-astudillo/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/exinoss/web-astudillo/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/exinoss/web-astudillo/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/exinoss/web-astudillo/releases/tag/v1.0.0
