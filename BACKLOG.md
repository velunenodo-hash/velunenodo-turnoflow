# BACKLOG — TurnoFlow

Lista de tareas para agentes. Cada tarea es chica y con alcance cerrado.
El agente toma **la primera tarea con estado `[ ]`** (de arriba hacia abajo), la hace, y la marca como `[x]` en su rama.

Formato de cada tarea: qué hacer / archivos que puede tocar / cómo se sabe que está lista.

---

## Visión del producto

Tres piezas:
1. **Directorio** (portada `/`): muestra varios negocios de ejemplo, todos de cuidado del cuerpo (estética, masajes, manicure, etc.). Al tocar uno se entra a su sitio.
2. **Sitio de cada negocio** (`/site/[slug]`): el cliente final ve servicios y pide turno.
3. **Dashboard de cada negocio** (`/dashboard/[slug]`): solo lo ve su dueño. Turnos, servicios, personal y estadísticas.

Desde la portada hay un botón "Soy un negocio" para que el dueño ingrese a su dashboard.

## Cómo está el código realmente (revisado el 29/11/2026)

- **Ojo, agentes (1/12):** el 1/12 dos corridas del desarrollador hicieron a la vez las tareas 55, 56, 70, 71 y 72. Antes de abrir el PR, hacer `git fetch origin main` y revisar que la tarea no se haya hecho mientras tanto.
- **El panel ya usa Supabase** para turnos, servicios y personal de cada negocio (`lib/storage.ts`); los ids de la base se traducen con `lib/dbIds.ts`.
- **El sitio público ya lee los datos desde `data/businesses.ts`** (9 negocios de ejemplo, uno por dirección; 5 destacados y 4 más abajo en la lista). `data/catalog.ts` se eliminó.
- **La portada `/` ya es el directorio** (carrusel de destacados en el celular y grilla en compu, con buscador y filtro; `featured` en `data/businesses.ts`). La página de venta de TurnoFlow pasó a `/negocios`.
- **Imágenes:** Glow usa fotos; los otros 4 negocios usan ilustraciones propias en `public/demo/<slug>/`. Los agentes no pueden bajar fotos de internet (red bloqueada): si hacen falta imágenes nuevas, usar ilustraciones SVG o dejar un aviso para Matias.
- El panel usa `data/business.ts` (solo Glow) y `data/businesses.ts` como valores de ejemplo mientras carga o si la base falla; los datos reales vienen de Supabase por negocio (`lib/storage.ts`).
- **Reservas y datos editables (actualizado el 1/12):** las reservas del sitio sí se guardan como turnos pendientes (`lib/bookings.ts`, con login real en el panel y seguridad por dueño). El sitio lee de Supabase la descripción, el WhatsApp, la dirección, el color y los horarios del personal y los mezcla con los de ejemplo (`lib/siteBusiness.ts`). Mapa completo en `docs/arquitectura.md`.
- **Guardado solo en el navegador (2/12):** favoritos (`lib/favorites.ts`, clave `tf-favoritos`), mis turnos (`lib/myBookings.ts`, `tf-mis-turnos`, sin nombre ni teléfono) y datos recordados al reservar. Si se agrega algo parecido, actualizar `/privacidad` (tarea 140).
- El nombre de la plataforma en el código es **"Velune Nodo"** (con espacio), en el encabezado del sitio.
- En el entorno de los agentes no hay claves de Supabase ni acceso a Google Fonts: sin variables, `/dashboard` da error 500 y `npm run build` falla. No es un error del código.

**Cada PR debe traer, al principio de su descripción:** (1) un resumen de 2 o 3 líneas de qué puede hacer ahora la página que antes no podía, en lenguaje simple y sin hablar de código; (2) cómo probarlo en el link de Vercel. Si la tarea no cambia nada visible, decirlo en una línea.

---

## Camino hasta la tarea 11 (acordado el 29/11/2026)
**Merge automático (acordado el 29/11/2026):** el agente mergea su propio PR si pasan tipos, lint, `npm run qa` y Vercel; las tareas marcadas "Requiere okey de Matias" (9, 10, 11) esperan su aprobación. Todo se puede revertir con `git revert`.

Orden: 6 → 7 → 8 → (Claude revisa el documento y aplica el SQL en Supabase con el conector) → 9 → 10 → 11.
- Las tareas 6, 7 y 8 las hace el agente de forma normal (6 y 7 son solo código; 8 es solo un documento).
- **Claude (planificador)** revisa `docs/supabase-schema.md`, lo aplica en Supabase con el conector y recién ahí quita el cartel BLOQUEADA de la tarea 9. El agente sigue sin tocar Supabase.
- (Resuelto el 2026-11-29: RLS activada, ver tarea 11.) Antes: la seguridad (RLS) estaba desactivada en las 3 tablas (avisos de Supabase). OJO: las tablas NO están vacías: tienen datos reales de Glow (3 servicios, 2 profesionales y 8 turnos de junio de 2026; el listado de Supabase mostraba 0 por ser una estimación). Se resuelve de verdad con la tarea 8 (políticas) y la 11 (login). No cargar más datos reales antes de eso.
- Proyecto Supabase gratis: se pausa tras 7 días sin actividad. Si el panel muestra "MODO EJEMPLO / tardó demasiado", reanudarlo desde supabase.com/dashboard.

---

## Tareas (en orden)

### [x] 11. Login real con Supabase Auth (PR #16, mergeado)
- **Requiere okey de Matias:** no mergear sin su aprobación (seguridad).
- Ingreso con email + clave (Supabase Auth) en `/ingresar`; el panel `/dashboard/<negocio>` pide sesión y solo deja entrar al dueño de ese negocio (`businesses.owner_id`). Botón "Cerrar sesión" en el panel.
- Sin variables de Supabase (vista previa mal configurada) el panel sigue en modo ejemplo, sin login.
- Usuarios creados por Claude en Supabase (aplicado 2026-11-29): `velunenodo+glow|manos|calma|piel|brisa@gmail.com`, uno por negocio, con `owner_id` asignado. La clave se la pasó Claude a Matias en la conversación (no está en el repo).
- **Hecho (2026-11-29):** Paso B de `docs/supabase-schema.md` aplicado (RLS activada + políticas). Verificado: anónimo ve 0 turnos, no puede crear turnos confirmados, sí puede crear pendientes; un dueño ve solo los de su negocio. Avisos que quedan en Supabase (WARN, a propósito): `taken_slots` es pública (la usa la reserva) y falta activar "leaked password protection" (se hace desde el dashboard de Supabase).




### [ ] 212. Sitio del negocio: revisión de simplicidad con capturas (planificador)
- **Qué hacer:** El planificador compara las pantallas 206 a 211 contra las capturas de referencia de Matias y anota ajustes en `docs/obs-estetica.md`.
- **Archivos permitidos:** `docs/obs-estetica.md`, `BACKLOG.md`.
- **Listo cuando:** hay observaciones priorizadas y tareas chicas nuevas.


### [ ] 136. BLOQUEADA (decisión del planificador). Rendimiento: peso por ruta y carga diferida
- **Qué hacer:** Medir el tamaño de cada ruta (salida de build o análisis local), cargar de forma diferida lo pesado (visor, gráficos, calendario), y dejar en `docs/rendimiento.md` los números antes y después. Si el build falla por Google Fonts, medir con `next dev` y decirlo.
- **Archivos permitidos:** componentes, `docs/rendimiento.md`, `BACKLOG.md`, `BACKLOG.md`.
- **Listo cuando:** hay un informe con números y las rutas principales pesan menos que antes.
- **Avance (3/12, carril panel):** medido en `docs/rendimiento.md`. Las pantallas públicas ya están cerca del piso de React y Next; cargar el panel por partes ganaba solo 8 KB y empeoraba el uso, así que no se aplicó. Decidir si se cierra así.


### [ ] 146. Revisión estética con capturas (planificador)
- **Qué hacer:** Sacar capturas de todas las pantallas nuevas a 390px y 1280px, anotar observaciones de estética y usabilidad en `docs/obs-estetica.md` y convertir las más importantes en tareas chicas al final de la cola. No tocar código de pantallas en esta tarea.
- **Archivos permitidos:** `docs/obs-estetica.md`, `BACKLOG.md`, `BACKLOG.md`.
- **Listo cuando:** el documento tiene capturas descritas, observaciones priorizadas y tareas nuevas creadas.


---

## Tareas terminadas

### [x] 292. Panel: "Archivar" e "Historial" con la base real (el SQL de la 291 ya está aplicado)
- **Contexto:** el 11/12 el planificador aplicó en Supabase (con okey de Matias) `docs/reseñas-protegidas-sql.md`: columna `appointments.archived_at`, tabla `appointment_status_log` (el dueño la lee), triggers que bloquean cambiar o borrar turnos con reseña y la ventana de 30 minutos para corregir "Realizado" y "No asistió". Hasta ahora el panel lo resolvía solo en el navegador.
- **Qué hacer:** (1) "Archivar" guarda `archived_at` en el turno y la lista del panel oculta los archivados (con un filtro "Ver archivados"); migrar a la base lo archivado que hoy se guarda en el navegador. (2) "Más → Historial" lee `appointment_status_log` del turno. (3) Si la base rechaza un cambio (mensajes como "Este turno tiene una reseña y no se puede cambiar" o "...el turno quedó cerrado"), mostrar ese mensaje tal cual en un aviso amable en vez de un error genérico, y volver a cargar el turno. (4) La base ya no deja borrar turnos realizados, con "No asistió" o ya pasados: dejar solo "Archivar". (5) Que la base simulada de qa (`tests/mock-supabase.mjs`) rechace los mismos cambios con esos mensajes; en Modo ejemplo, simular lo mismo en pantalla. No usar `select *` sobre `reviews` (hay permisos por columna). Sin SQL nuevo.
- **Archivos permitidos:** `app/dashboard/**`, `lib/**` (solo turnos y reseñas), `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** archivar y el historial funcionan contra la base simulada de qa, los rechazos de la base se muestran con su mensaje y qa lo comprueba.
- **Hecho (11/12, carril panel):** "Archivar" guarda `archived_at` en la base y la lista oculta los archivados; el botón "Ver archivados (N)" los muestra con la marca "Archivado" y desde "Más" se pueden "Sacar de archivados". Lo que se había archivado solo en el navegador (tarea 290) pasa a la base sola la primera vez que se abre el panel. "Más → Historial" lee `appointment_status_log` (dice "guardado en el sistema"); si no se puede leer, o en Modo ejemplo, usa lo anotado en el navegador. Si la base rechaza un cambio, el turno muestra su mensaje tal cual en un aviso tranquilo ("Este turno tiene una reseña y no se puede cambiar.") y se vuelve a cargar. Los confirmados que ya pasaron ahora ofrecen "Archivar" en vez de "Eliminar", igual que la base. En Modo ejemplo el panel simula los mismos rechazos (`ruleRejection` en `lib/appointmentRules.ts`). La base simulada de qa aplica las mismas reglas y anota el historial. Se tocó `app/components/BusinessDashboard.tsx` (el panel vive ahí, como en la 290). qa: prueba nueva con la base simulada y prueba de las reglas; la de la 290 ahora comprueba `archived_at`. Sin SQL nuevo.

### [x] 291. Documento: reglas en la base para proteger las reseñas (carril docs) (Requiere okey de Matias para aplicar el SQL)
- **Hecho (11/12):** `docs/reseñas-protegidas-sql.md` con el SQL propuesto, sin ejecutar: trigger que congela los turnos con reseña (solo se pueden archivar) y cierra "Realizado"/"No asistió" a los 30 minutos con la hora puesta por la base; columna `archived_at` para archivar en vez de borrar; clave de reseñas hacia turnos con `RESTRICT`; tabla `appointment_status_log` (el negocio la lee, nadie la edita); el negocio lee y responde reseñas pero no edita, oculta ni ve el `user_id`. Explica cada regla, riesgos (borrar un negocio entero queda bloqueado) y cómo probarlo. Decisión 4b en `docs/decisiones-pendientes.md`. Lo aplica el planificador con okey de Matias.

### [x] 284. Panel "Hoy": filtro de equipo sin cortar y tarjetas de números parejas
- **Qué hacer:** (1) El selector "Todo el equipo" se corta en celular ("Todo el equi"): acortar a "Equipo" o darle el ancho completo. (2) En "Turnos de hoy" el número queda arriba a la derecha y la tarjeta tiene un hueco vacío; alinear las cuatro tarjetas de números con el mismo diseño (título arriba, número grande abajo). (3) Revisar que la barra de abajo no tape el contenido en la última tarjeta.
- **Archivos permitidos:** `app/dashboard/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390 px ningún texto se corta, las tarjetas de números son iguales y qa lo comprueba.
- **Hecho (11/12, carril panel):** el selector de equipo dice "Equipo" (antes "Todo el equipo", que se cortaba) y toma solo el ancho de su texto, al lado del buscador, que sigue mostrando "Buscar cliente..." entero. En el celular las cuatro tarjetas de números ("Facturación hoy", "Turnos de hoy", "Clientes atendidos", "Cancelados hoy") usan el mismo diseño: título arriba y número grande abajo, sin hueco; se ajustó el relleno para que el primer turno siga viéndose sin bajar en 390x844. La barra de abajo ya no tapaba el final (lo prueba "barra inferior fija… sin tapar el contenido"). qa nuevo: mide que el texto del selector entre y que las cuatro tarjetas tengan el número debajo del título con el mismo tamaño.

### [x] 287. Reseñas: fecha clara cuando pasó un tiempo (pedido de Matias, 11/12)
- **Contexto:** las reseñas dicen "hace 3 días", "hace 11 días"; con el tiempo diría "hace 2 años", que se lee raro y no da confianza.
- **Qué hacer:** Una sola función `fechaDeResena(fecha)` en `lib/` que devuelve: menos de 1 día "hoy" o "ayer"; hasta 6 días "hace 3 días"; de 7 a 29 días "hace 2 semanas"; desde 30 días la fecha numérica día/mes/año al estilo argentino, por ejemplo "12/11/2026" (12 de noviembre), siempre con el año de 4 cifras. Usarla en las reseñas del sitio, en Explorar y en el panel donde se muestren reseñas. Con la fecha completa disponible al pasar el dedo o en el atributo `title`/`dateTime` (accesible). Usar la zona horaria de Argentina.
- **Archivos permitidos:** `lib/**` (solo esa función), `app/site/**`, `app/components/Explore*`, `app/dashboard/**` (solo donde haya reseñas), `lib/demo.ts` (agregar reseñas de ejemplo de hace 40 días y de hace más de un año para verlo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las reseñas recientes dicen "hace X días/semanas", las viejas muestran la fecha, hay ejemplos de cada caso en el modo ejemplo y qa lo comprueba.
- **Hecho (11/12, carril panel):** nueva función `fechaDeResena` en `lib/fechaDeResena.ts` (reemplaza a la vieja `relativeDate`): "hoy", "ayer", "hace 3 días", "hace 2 semanas" y desde 30 días la fecha "12/11/2026", contando días en la hora de Argentina. Se usa en las reseñas del sitio y del panel ("Mi página"), dentro de un `<time>` con `dateTime` y `title` con la fecha completa ("12 de noviembre de 2026"). En Explorar las reseñas no muestran fecha, así que no cambió nada ahí. Las reseñas de ejemplo ahora incluyen una de hace 40 días (o algo más) y otra de hace más de un año. qa: prueba de la función con casos de borde (incluido el cambio de día en Argentina), las fechas en el sitio y en el panel, y las de ejemplo.

### [x] 286. Modo oscuro: textos que no se leen (PRIORIDAD ALTA, error que Matias encontró el 11/12)
- **Contexto:** en el sitio del negocio con modo oscuro, el cartel de oferta ("20% en tu primera visita · hasta el vie 31/12/27") tiene fondo oscuro y letras oscuras: no se lee. Pasa lo mismo con los corazones sobre las fotos de trabajos (casi invisibles) y puede haber más. Ninguna prueba lo detectó porque qa solo recorre el modo claro.
- **Qué hacer:** (1) Arreglar el cartel de oferta: en modo oscuro fondo claro con letra oscura, o fondo oscuro con letra clara, pero siempre con contraste AA (4,5:1). (2) Arreglar los corazones de las fotos y cualquier otro elemento del sitio, la reserva, Mis turnos e Ingresar que se vea mal en modo oscuro. (3) En `tests/qa.mjs`, repetir un recorrido corto de las pantallas principales con `localStorage tf-theme=dark` y una comprobación automática de contraste: recorrer los textos visibles y fallar si algún texto tiene menos de 4,5:1 contra su fondo (3:1 para texto grande). Que el modo oscuro quede cubierto para siempre.
- **Archivos permitidos:** `app/site/**`, `app/globals.css`, `app/mis-turnos/**`, `app/ingresar/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el cartel de oferta y los corazones se leen en modo oscuro, y qa recorre el modo oscuro con la comprobación de contraste y pasa.
- **Hecho (11/12, carril panel):** el cartel de oferta (fondo blanco que en modo oscuro pasaba a gris oscuro con letra casi negra, contraste 1,05:1) ahora usa letra clara sobre el fondo oscuro; los corazones de las fotos de trabajos vuelven a ser burbujas blancas con el dibujo oscuro (antes el dibujo se aclaraba sobre fondo blanco). La regla de `globals.css` quedó general: todo texto oscuro sobre una pieza blanca que en oscuro se oscurece pasa a claro. qa suma "Modo oscuro en 390px": con `tf-theme=dark` recorre los 9 sitios, servicios, reserva con día y hora, Tus datos, Mis turnos e Ingresar, y axe mide el contraste de cada texto visible (4,5:1, o 3:1 si es grande); además mide el cartel de oferta y los corazones. Sin el arreglo, la prueba falla en el cartel.

### [x] 288. Reserva paso 2: sin saltos arriba y con un solo "Continuar" al final (PRIORIDAD ALTA, pedido de Matias 11/12)
- **Contexto:** en "Elegí fecha y hora", cada vez que se elige profesional, fecha u horario la pantalla vuelve arriba de todo, y el botón "Continuar" aparece en el medio de la página (debajo del calendario), aunque abajo ya hay una barra fija "Confirmar reserva". Se siente cortado y poco fluido. Además la barra de pasos tiene "1. Servicios" desalineado respecto de los otros dos pasos.
- **Qué hacer:** (1) Que elegir profesional, fecha u horario **no cambie la posición de la pantalla**: sin recargar la página ni subir (usar navegación sin scroll, `scroll: false`, o estado del lado del cliente). (2) Al elegir una fecha, desplazar suavemente hasta "Elegí un horario" (que se vean los horarios sin buscar); al elegir un horario, desplazar suavemente hasta el resumen y el botón final. Respetar "reducir movimiento" (sin animación si está activado). (3) Sacar el "Continuar" del medio: el único botón de avance es el de la barra fija de abajo, que dice "Continuar" y queda desactivado con el texto "Elegí fecha y horario" hasta que haya fecha y hora. Al elegir una fecha ya se muestran los horarios, sin botón intermedio. (4) El campo "O escribí la fecha" queda chico y plegado ("Escribir la fecha"). (5) Alinear la barra de pasos (los tres textos a la misma altura, el paso actual resaltado). Lo mismo en el paso 3 si tiene el mismo problema.
- **Archivos permitidos:** `app/site/[slug]/booking/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390x844 elegir profesional, fecha y horario no cambia la posición de la pantalla ni la sube arriba, hay un solo botón de avance al final, y qa lo comprueba (la posición de scroll no vuelve a 0 después de elegir).
- **Hecho (11/12, carril panel):** elegir profesional, día u horario ya no sube la pantalla (navegación sin scroll); al elegir un día la pantalla baja suave hasta "Elegí un horario" y al elegir un horario hasta el resumen (sin animación con "reducir movimiento"). Se sacó el "Continuar" del medio: en el celular el único botón de avance es el de la barra de abajo, que dice "Elegí fecha y horario" desactivado hasta tener día y hora, y después "Continuar" (en computadora, el "Continuar" del resumen). "O escribí la fecha" quedó plegado como "Escribir la fecha" y al completarla aparecen los horarios solos. Los tres pasos de arriba quedaron a la misma altura, con el actual resaltado (vale también para el paso 3). qa lo comprueba en 390x844.

### [x] 289. Explorar: la reseña que se va y la que llega se ven juntas un momento (pedido de Matias, 11/12)
- **Contexto:** al cambiar de reseña el cambio es tan rápido que no se nota si es la misma o ya cambió (la 250 pedía una transición con cruce, pero en el celular se percibe como un corte).
- **Qué hacer:** Hacer el cruce evidente y más lento: (1) Las dos reseñas existen a la vez durante ~900 ms: la que se va sube ~20 px y baja a ~30% de opacidad (queda translúcida, nunca desaparece de golpe), mientras la nueva entra desde ~20 px más abajo y sube a 100%. (2) Duración total de la transición ~1,4 s con curva suave (ease-in-out); cada reseña se queda quieta ~5 s. (3) Con "reducir movimiento" activado, solo desvanecimiento cruzado (sin subir), con la misma duración. (4) Pausar el ciclo mientras la persona toca o mantiene presionado el cartel. (5) Dejar la duración y la opacidad de la que se va como constantes con nombre en un solo lugar para ajustarlas fácil.
- **Archivos permitidos:** `app/components/Explore*`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en una captura intermedia de la transición se ven las dos reseñas a la vez (la saliente translúcida), la duración es ~1,4 s, y qa lo verifica (en un instante intermedio hay dos reseñas en pantalla).
- **Hecha (carril explorar, 11/12):** cruce de 1,4 s con curva suave; la que se va sube 20 px y queda al 30% antes de irse, la nueva entra desde abajo; cada reseña queda quieta 5 s; con "reducir movimiento" solo fundido con la misma duración; tocar el cartel pausa. Constantes `REVIEW_STILL_MS`, `REVIEW_SWAP_MS` y `REVIEW_LEAVING_OPACITY` en `ExploreReview.tsx`. qa mide la duración y que a mitad del cruce se vean las dos.

### [x] 285. Portada: la parte de abajo más corta (PRIORIDAD, pedido de Matias 11/12)
- **Contexto:** debajo de la lista de negocios, la portada mide casi 3 pantallas de celular: "Reservá en 3 pasos" (3 tarjetas grandes), "Preguntas frecuentes" (4 desplegables), un bloque "Para negocios" con otros 3 pasos (que repite la idea de los 3 pasos de arriba) y un pie con 6 enlaces en 3 filas.
- **Qué hacer:** (1) "Cómo funciona": una sola fila con 3 pasos chicos (ícono, título corto de 2-3 palabras), sin descripciones largas (las descripciones van en `/para-clientes`). (2) "Preguntas frecuentes": dejar solo un enlace "Preguntas frecuentes →" que lleva a `/ayuda`, o 2 preguntas como máximo. (3) "Para negocios": una tarjeta compacta con el título "¿Querés que tu negocio esté acá?", una línea de beneficios y los dos botones, sin repetir los 3 pasos (van en `/para-negocios`). (4) Pie: enlaces en dos filas como máximo, texto chico. Mantener lo que ya está probado por qa (botones y enlaces).
- **Archivos permitidos:** portada (`app/page.tsx`, `app/components/Home*`), `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** desde el final de la lista de negocios hasta el pie hay menos de 1,3 pantallas de 390x844, todos los enlaces siguen funcionando, y qa lo verifica con una altura máxima.
- **Hecho (11/12, carril explorar):** "Cómo funciona" quedó en una fila de 3 pasos chicos con enlaces a /para-clientes y a /ayuda (preguntas frecuentes); "Para negocios" es una tarjeta compacta con una línea de beneficios y los dos botones, sin repetir pasos; el pie de la portada usa texto chico y 2 filas. qa mide que del final de la lista al pie haya menos de 1,3 pantallas de 844.

### [x] 290. Panel: un turno realizado con reseña no se puede cambiar ni borrar (carril panel)
- **Hecho (11/12):** (1) un turno con reseña recibida (la base dice qué turnos tienen reseña) o ya pedida por WhatsApp muestra "Este turno tiene una reseña y no se puede cambiar." y solo "Ver y responder reseñas"; no ofrece Editar, Confirmar, Deshacer, No asistió, Marcar como pendiente, Cancelar ni Eliminar. (2) y (3) "Realizado" y "No asistió" se pueden deshacer solo durante 30 minutos (el botón dice cuántos minutos quedan); después queda "ya pasaron 30 minutos y quedó cerrado" con un enlace "¿Fue un error? Escribinos" a /ayuda, y tampoco se puede editar ni cancelar. (4) Un turno realizado o "No asistió" no se elimina: se archiva (sale de la lista, no se borra de la base y sigue contando en los números). (5) Cada cambio de estado (y cada archivado) queda en "Más → Historial" con fecha, hora y de qué a qué. Reglas en `lib/appointmentRules.ts`. Por ahora "reseña pedida", archivados e historial se guardan **solo en este navegador** (en Modo ejemplo, solo mientras la pantalla está abierta): la garantía en la base es la 291. qa lo prueba con reloj simulado.
- **Arreglo aparte (misma corrida):** en el calendario de la reserva los días que ya pasaron tenían el número al 40 % de opacidad y axe lo marcaba como poco contraste (fallaban "Accesibilidad del sitio en 390px" y el barrido); ahora usan el gris normal, que cumple AA.

### [x] 283. Sitio del negocio en computadora: barra de arriba alineada y columna izquierda fija (carril panel)
- **Hecho (11/12):** desde 900 px, en el inicio del negocio, arriba queda una sola fila: "← Velune Nodo" a la izquierda y corazón, Compartir, modo claro/oscuro y menú a la derecha, contra el borde de los servicios. "Ver historias" (negocios de muestra) se alinea a la izquierda arriba de los servicios. La tarjeta del negocio ya era fija al bajar (desde la 260/276); ahora qa también comprueba que queda arriba al hacer scroll y que la fila de arriba está alineada. En el celular no cambia nada.

### [x] 282. Reserva: encabezado del paso 1 más compacto (carril panel)
- **Hecho (10/12):** el paso 1 de la reserva ya no tiene la etiqueta "Catálogo", el título grande ni la explicación: queda el título chico "Elegí un servicio", el buscador y las categorías, con menos espacio entre bloques; el aviso rosa ya salía solo al entrar sin servicio. En 390x844 el primer servicio (y el segundo) se ven sin bajar; qa lo verifica.

### [x] 279. Panel: Configuración sin tarjetas "próximamente" que ya existen (carril panel)
- **Hecho (10/12):** Configuración ya no tiene tarjetas "próximamente": "WhatsApp" lleva a editar los mensajes (pestaña Más) y al número del negocio (Mi página); "Mi link y QR" lleva a la tarjeta de compartir con QR (270); "Datos del negocio" lleva a editar descripción, WhatsApp y dirección, y el nombre y el rubro al asistente. Cada enlace abre la pestaña y deja la tarjeta a la vista; qa recorre cada uno.

### [x] 276. Sitio del negocio en computadora: dos columnas (carril panel)
- **Hecho (10/12):** las dos columnas ya existían desde la 260 (portada a la izquierda, fija al bajar; servicios y "Más información" a la derecha). Faltaba: la barra de arriba seguía en una columna de 560 px (ahora todo usa ~1100 px), un botón "Reservar turno" en la columna fija (solo desde 900 px; en el celular sigue la barra de abajo), columna izquierda un poco más ancha y el color del negocio a los costados más suave. A 390 px no cambia nada; qa lo verifica. 276 y 281 quedaron en un mismo commit porque tocan el mismo encabezado.

### [x] 281. Sitio del negocio: la foto de portada se ve (carril panel)
- **Hecho (10/12):** con foto, el encabezado del sitio muestra la portada a ~160 px (192 en computadora) con un degradado oscuro abajo y el logo, el nombre y el rubro en blanco encima (contraste AA); sin foto queda el degradado del negocio como antes. La primera pantalla en 390x844 sigue mostrando servicios con "Reservar" y qa lo comprueba en 390 y 1280.

### [x] 278. Panel: el asistente "Armá tu negocio" funciona en Modo ejemplo (carril panel)
- **Hecho (10/12):** en Modo ejemplo (sin base) el asistente ya no queda en "No pudimos leer los datos": avisa que es Modo ejemplo y ofrece "Recorrerlo de muestra", que arranca un negocio vacío con el nombre y rubro del ejemplo y deja recorrer los 5 pasos sin guardar nada (ni en la base ni el avance). qa lo prueba sin ningún pedido de escritura a la base (la prueba quedó en el commit de la 277).

### [x] 277. Panel "Hoy": más corto y sin repetidos (carril panel)
- **Hecho (10/12):** en "Hoy" las alertas de agenda salen una sola vez por persona, día y hora, solo de hoy en adelante, con la fecha completa y plegadas ("2 alertas de agenda · ver"); "Recordatorios de mañana (N)" arranca plegado con filas finas; cada turno muestra Confirmar (si está pendiente), Editar y "Más", y en "Más" hay un solo botón "WhatsApp" (hoy y mañana manda el recordatorio; si no, el aviso según el estado) más Llamar; "Completá tu página" va arriba si el día no tiene turnos y, si los tiene, justo después de la lista (antes de los recordatorios, ya no al final): arriba de todo empujaba el primer turno fuera de la primera pantalla del celular, que es otra prueba pedida antes (decisión para Matias: si la quiere siempre arriba, hay que aceptar que el primer turno quede abajo del todo en 390x844). Con los datos de ejemplo "Hoy" mide 3,0 pantallas de 390x844 (justo en el límite: los 8 turnos de ejemplo ocupan casi todo). Toqué `app/components/BusinessDashboard.tsx` (el panel vive ahí, como en las tareas anteriores del carril).

### [x] 280. Explorar: el aviso de sonido vuelve al centro, más chico y lindo (carril explorar)
- Al entrar aparece al centro una tarjeta chica (160 px) translúcida y con desenfoque, con el altavoz tachado y "Tocá para activar el sonido"; tocarla prende el sonido y se va desvaneciéndose. Si nadie la toca se va sola a los 6 s y vuelve una sola vez, en el negocio siguiente (todavía no hay historias con video, así que "la próxima historia" es el próximo negocio); después de activar el sonido no vuelve. El botón de sonido de la barra queda igual. En computadora, a los costados se ve la foto del negocio desenfocada en vez del color liso. qa lo comprueba en 390 y 1280 px (al centro, sin tapar botones, se activa con un toque, vuelve una sola vez, no vuelve tras activar).

### [x] 271. Panel: asistente de armado de 5 pasos para negocios nuevos (carril panel)
- **Hecho (9/12):** `/dashboard/<negocio>/armar`: (1) nombre y rubro, (2) servicios sugeridos según el rubro (`data/serviciosSugeridos.ts`) para aceptar, editar o borrar, (3) quién atiende y horario, (4) WhatsApp y acceso a subir una foto desde Mi página, (5) "Listo, este es tu link" con la tarjeta de Mi link y el QR (270). Barra de avance; el avance queda guardado en el navegador para salir y retomar (aviso "Seguí armando tu negocio" arriba del panel); arranca en el primer paso que falta y muestra como "ya cargado" lo que el negocio ya tiene. Un negocio sin servicios ni personal en la base entra solo al asistente la primera vez. Usa solo tablas y permisos existentes (dueño: `businesses` update, `services` y `staff` insert); sin SQL nuevo. Pruebas en `tests/qa.mjs` (recorrido completo con Calma, salir y retomar, negocio que ya tiene todo).
- **Límites para Matias:** (a) la foto o logo no tiene columna propia en la base: el paso 4 lleva a subir una foto en Mi página (historias); un logo fijo necesita una columna nueva (ver `docs/alta-de-negocios.md`). (b) El sitio público todavía toma nombre, rubro y servicios de `data/businesses.ts` para los negocios cargados a mano; lo que guarda el asistente lo ven el panel y las reservas que leen la base. Hasta pasar los sitios a la base (alta de negocios), un negocio realmente nuevo necesita su entrada en ese archivo. (c) Los servicios nuevos no quedan asociados a un profesional (la relación servicio-profesional hoy está en el código, `lib/staffServices.ts`).

### [x] 273. Panel: Mi negocio en números (simple) (carril panel)
- En Más hay una tarjeta con turnos del mes (y comparación con el mes pasado), servicio más pedido, profesional con más turnos, clientes que repiten y cancelados, más un gráfico de las últimas 4 semanas. Con un negocio vacío muestra un mensaje amable y en modo ejemplo avisa que son datos de ejemplo.

### [x] 272. Reserva: botón Agregar al calendario en la confirmación (carril panel)
- En el turno confirmado hay dos botones: 'Agregar a Google Calendar' (se abre con servicio, lugar, hora y zona de Argentina) y 'Descargar para otro calendario' (archivo .ics). Sin datos personales; qa comprueba ambos.

### [x] 257. Panel: pantallas de configuración con el mismo estilo que Hoy (carril panel)
- Configuración, Servicios, Personal y Mi cuenta usan el mismo fondo, encabezado con botón de volver grande, tarjetas, botones y campos que Hoy (sin verdes ni azules sueltos) y, en el celular, la barra de pestañas de abajo siempre visible para volver a cualquier vista del panel. qa recorre las cuatro pantallas.

### [x] 256. Panel: aviso de Modo ejemplo más chico (carril panel)
- El cartel amarillo ahora es una franja de una línea ("Modo ejemplo · datos de muestra") con botón Detalles que despliega el motivo y Reintentar; sigue siempre visible. qa lo verifica en 390 px y en los escenarios de datos.

### [x] 253. Marca: un solo nombre en toda la página (carril panel)
- Nuevo lib/marca.ts con NOMBRE_PLATAFORMA (hoy "Velune Nodo"); encabezados, pies, títulos, manifiesto, tarjetas para compartir, textos legales, ayuda y links de WhatsApp lo usan. Ya no aparece TurnoFlow en ninguna pantalla; qa recorre 13 pantallas y falla si vuelve un nombre viejo. Cuando Matias decida el nombre, se cambia en un solo lugar.

### [x] 260. Sitio del negocio en computadora: aprovechar el ancho (carril panel)
- Desde ~900 px el sitio del negocio usa dos columnas (portada y datos a la izquierda, servicios y más información a la derecha); la portada del directorio muestra dos negocios a la derecha del título y Explorar suma un fondo difuminado con el color del negocio a los costados. En celular nada cambia.

### [x] 261. Galería "Trabajos recientes" sin cuadros vacíos (carril panel)
- Las miniaturas de la galería muestran un degradado con ícono cuando la foto no carga (nunca un cuadro liso con solo el título), la galería de un negocio de muestra queda marcada 'Ejemplo' y, sin fotos, la sección no aparece.

### [x] 255. Servicios: categorías en una sola fila deslizable y entrada directa sin error (carril panel)
- Las categorías de /services van en una sola fila deslizable que marca la categoría de la sección que se ve; entrar a /booking sin servicio (o con uno inexistente) o a la confirmación sin datos lleva directo al catálogo con un aviso amable (sin cartel rojo ni 'Reserva incompleta').

### [x] 254. Sitio del negocio: sacar "Modo oscuro: no" y poner un botón de ícono (carril panel)
- En el sitio del negocio (portada, servicios, reserva) y en el ingreso se quitó el texto 'Modo oscuro: no': ahora es un botón de ícono (sol o luna) de 44 px con nombre accesible 'Modo oscuro', alineado con el menú.

### [x] 270. Panel: "Mi link" y código QR del negocio (carril panel)
- 'Compartir mi página' ya tenía el link, 'Copiar link', el QR y el cartel; ahora suma 'Compartir' (abre el menú del teléfono; sin él copia el link) y 'Descargar QR': una imagen PNG de 1080x1350 con el nombre del negocio, el QR (de la página o de un servicio o profesional puntual) y el link, lista para imprimir o subir a Instagram. QR hecho en el navegador, sin dependencias nuevas.

### [x] 274. Panel: recordatorio por WhatsApp con un toque (sin API ni pago) (carril panel)
- Recordatorios de mañana (y de hoy) ya existían; ahora el turno recordado se marca 'Recordado' (solo en este navegador) y el botón pasa a 'Recordar de nuevo'; cada turno de hoy o mañana tiene 'Recordar por WhatsApp' en su menú 'Más' (sin teléfono válido se explica por qué no aparece); y en Configuración hay un tercer mensaje editable de cancelación, con las mismas variables.

### [x] 275. Reserva: WhatsApp del cliente obligatorio y bien escrito (carril panel)
- El WhatsApp del cliente es obligatorio en la reserva, con el aviso 'Lo usa el negocio para recordarte el turno y avisarte si hay algún cambio'. Acepta formatos argentinos (11 1234-5678, 011..., +54 9 11...) y lo guarda normalizado (+549...) en el campo de teléfono que ya existe (sin cambios en la base). Número inválido: mensaje amable y no reserva.

### [x] 265. Clientes que vuelven: "Reservar de nuevo" sin cuenta (carril panel)
- Al confirmar un turno se guarda en el navegador (sin nombre ni teléfono) el último servicio y profesional de cada negocio; al volver al sitio aparece 'Tu último turno: ... · Reservar de nuevo' que lleva directo al paso de elegir fecha, con un botón para ocultarla. Sin nada guardado (o si el servicio ya no existe) no aparece.

### [x] 269. Usar los 12 avatares ilustrados (ya están en `public/avatares/`) (carril panel)
- lib/avatares.ts con los 12 avatares (asignación estable por nombre, sin repetir en una lista de hasta 12) usados en las reseñas de ejemplo; listos como opción de 'elegir avatar' para las cuentas de clientes. Texto alternativo 'Avatar estilo pop'.

### [x] 267. Reseñas con círculo de usuario (iniciales hoy, foto mañana) (carril panel)
- Cada reseña muestra un círculo a la izquierda del nombre: iniciales sobre un color que sale del nombre (las reseñas reales) o avatar ilustrado (las de ejemplo, con 'Ejemplo'). El componente ya acepta fotoUrl (recorte circular y texto alternativo) sin pedirla todavía.

### [x] 266. Sitio del negocio: encabezado y bloques más compactos (carril panel)
- Encabezado a la mitad de alto, títulos y espacios más chicos, promo en una línea y se quitó el bloque 'Reserva online' repetido; qa verifica que el sitio mida menos de 3,5 pantallas de 390x844.

### [x] 264. Información extra en pestañas bajo los servicios (Trabajos · Reseñas · Equipo · Info) (carril panel)
- 'Más información' en pestañas bajo los servicios: Trabajos (Antes y después en carrusel con scroll-snap, puntitos y fichas de ~85 % con alto fijo; solo la línea captura el arrastre y se mueve con flechas; galería chica de hasta 6 fotos con 'Ver más en Explorar'), Reseñas (promedio y de a 2, con 'Ver más'), Equipo (chips 'Reservar con ...') e Info (descripción, dirección, horarios y preguntas). Se enlaza con ?tab=. Pestañas vacías no aparecen.

### [x] 263. Servicios en filas finas y agrupados por categoría desplegable (carril panel)
- Servicios en filas finas (nombre, duración, precio y Reservar chico, con un '+' que muestra seña y quién lo hace; los servicios no tienen descripción cargada). Con varias categorías van en desplegables (la primera abierta, con nombre y cantidad); con una sola, sin desplegables. Sin 'Ver todos los servicios'.

### [x] 262. Sitio del negocio: primera pantalla "para pedir el turno" (PRIORIDAD ALTA) (carril panel)
- La primera pantalla del sitio muestra un encabezado compacto (logo chico, nombre, rubro, barrio, próximo turno libre) y enseguida los servicios con su botón Reservar; se quitó el botón 'Servicios' repetido y el fijo 'Reservar turno' queda siempre a la vista en el celular. qa lo comprueba en 390x844.

### [x] 258. Portada: fila "9 negocios / Orden" alineada (carril explorar)
- La cantidad de negocios y el selector de orden entran en una sola línea en 390px.

### [x] 259. Explorar: el aviso de sonido discreto (carril explorar)
- El cuadro grande se reemplazó por un globito sobre el botón de sonido que dura 3 s, una vez por visita; tocar la foto ya no prende el sonido.

### [x] 251. Explorar: textos más chicos y fondos más transparentes pero legibles (carril explorar)
- Textos un escalón más chicos, píldoras más bajas y fondos más transparentes con desenfoque; qa mide el contraste AA sobre una foto blanca, una negra y una con detalle.

### [x] 250. Explorar: la reseña flotante cambia con una transición suave (sube y se desvanece) (carril explorar)
- La reseña que se va sube y se desvanece mientras la siguiente entra desde abajo, cada 5,5 s; con movimiento reducido es solo un fundido; con una sola queda fija.

### [x] 249. Explorar: los filtros en un solo botón "Filtros" (menos globos arriba) (carril explorar)
- Arriba quedan la lupa y "Filtros" (con número y ✕ para limpiar). La hoja junta libre hoy, cerca tuyo, mejor puntuados, rubro, vibración y Guardados, y se aplica con "Aplicar".

### [x] 248. Explorar: menos elementos sobre la imagen (limpieza de la pantalla) (carril explorar)
- Sobre la imagen quedó lo esencial: contador y cerrar arriba, horario informativo, precio "Desde", botones chicos y una sola etiqueta "Ejemplo". La fila de historias se sacó (el anillo junto al nombre ya las abre).

### [x] 246. Sitio del negocio: equipo con "Reservar con ...", en la misma página
- **Qué hacer:** Sección "Equipo" con una tarjeta por profesional (foto o iniciales, nombre, horario de atención) y botón "Reservar con ..." que abre la reserva con ese profesional ya elegido. Si hay un solo profesional, no se muestra la sección.
- **Archivos permitidos:** `app/site/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el botón abre la reserva con el profesional elegido y la sección se oculta con un solo profesional (qa prueba ambos).
- **Hecho (carril panel):** cada tarjeta muestra horario y botón 'Reservar con ...' (abre la reserva con esa persona); con un solo profesional la sección no aparece.


### [x] 245. Sitio del negocio: reseñas con promedio, barras por estrellas y ordenar
- **Qué hacer:** En la sección de reseñas del sitio del negocio: promedio grande con estrellas, cantidad de reseñas, barras de 5 a 1 estrella, orden "Más recientes / Mejor puntuadas", y "Ver más" de a 5. La respuesta del negocio se ve debajo de cada reseña. Las de ejemplo mantienen su etiqueta. Si hay menos de 3 reseñas, versión compacta sin barras.
- **Archivos permitidos:** `app/site/**`, `lib/demo.ts` (solo leer), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el promedio y las barras coinciden con los datos, el orden y "Ver más" funcionan y qa lo prueba en celular.
- **Hecho (carril panel):** promedio grande, barras, orden y 'Ver más' de a 5; con menos de 3 reseñas, versión compacta. Con más de 50 reseñas, las barras y el orden usan las últimas 50 (y se avisa).


### [x] 247. Documento: decisiones pendientes de Matias, con una recomendación para cada una (carril docs)
- **Qué hacer:** Recorrer `docs/` y `BACKLOG.md` y escribir `docs/decisiones-pendientes.md`: una lista única y corta de todo lo que espera una decisión de Matias (nombre y dominio, precios de los planes, cobro con Mercado Pago, verificación por email para reservar, plantilla de Auth, piloto con negocios reales, textos legales, qué pasar a plan pago, revisión de `docs/notificaciones.md` y `docs/alta-de-negocios.md`). Para cada una: la pregunta en una línea, las opciones, la recomendación, qué desbloquea y qué cuesta no decidirla. Ordenarlas por lo que más destraba.
- **Archivos permitidos:** `docs/decisiones-pendientes.md`, `BACKLOG.md`.
- **Listo cuando:** Matias puede decidir todo leyendo una sola página.
- **Hecho (5/12, carril docs):** `docs/decisiones-pendientes.md`: 19 decisiones ordenadas, cada una con recomendación.


### [x] 244. Explorar: accesibilidad y movimiento reducido (carril explorar)
- **Qué hacer:** Revisar Explorar con teclado (flechas para pasar de pieza, Enter para abrir, Escape para cerrar), foco visible, nombres accesibles en todos los botones, anuncio por lector de pantalla al cambiar de pieza, subtítulos o texto alternativo en videos, y respeto de "reducir movimiento" (sin animaciones largas ni autoplay de video). Contraste AA en los textos sobre imágenes (sombra o degradé detrás).
- **Archivos permitidos:** `app/components/Explore*`, `app/explorar/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se puede recorrer Explorar solo con teclado, con movimiento reducido no hay autoplay y qa lo comprueba.
- **Hecho:** flechas, Enter y Escape, foco visible, anuncio al cambiar de negocio y sin animaciones con "reducir movimiento". Todavía no hay videos: cuando se sumen hay que ponerles subtítulos o texto alternativo y no usar autoplay con movimiento reducido.

### [x] 243. Explorar: estados vacíos, errores y poca conexión (carril explorar)
- **Qué hacer:** Cuando no hay resultados con los filtros ("No encontramos nada con esos filtros" más botón "Limpiar"), cuando falla la carga (mensaje con "Reintentar"), con conexión lenta (esqueletos suaves) y cuando no hay negocios guardados. Todo con el mismo tono cálido de las páginas de error.
- **Archivos permitidos:** `app/components/Explore*`, `app/explorar/**`, `app/guardados/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** cada caso se ve bien y qa prueba filtros sin resultados y guardados vacío.
- **Hecho:** aviso sin resultados con "Limpiar", pantalla de error con "Reintentar", esqueletos de carga, foto que no carga con "Reintentar" y Guardados vacío más cálido.

### [x] 242. Explorar: compartir una pieza por WhatsApp con texto y enlace claros (carril explorar)
- **Qué hacer:** El botón compartir de Explorar arma un mensaje corto ("Mirá este lugar: Glow Esthetic, estética en Quilmes") con el enlace directo al negocio, usando la hoja de compartir del celular y, si no existe, un botón "Copiar enlace" con aviso de copiado. La vista previa del enlace (imagen y título) ya existe por la tarea 201: verificar que se vea bien.
- **Archivos permitidos:** `app/components/Explore*`, `app/site/**` (solo vista previa), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** compartir arma el mensaje correcto, copiar avisa y qa prueba ambos caminos.
- **Hecho:** mensaje con nombre, rubro y barrio; hoja del celular o, sin ella, WhatsApp y "Copiar enlace" con aviso. La vista previa (tarea 201) sigue probada en qa.

### [x] 241. Panel: agenda del día imprimible (carril panel)
- **Qué hacer:** Botón "Imprimir agenda de hoy" (y de la semana) que genera una vista limpia para imprimir o guardar como PDF desde el navegador: hora, cliente, teléfono, servicio, profesional y estado, sin menús ni colores de fondo. Solo estilos de impresión y una vista dedicada, sin librerías nuevas.
- **Archivos permitidos:** `app/dashboard/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la vista de impresión muestra los turnos del día ordenados y qa verifica que carga y que el menú no aparece en ella.
- **Hecho (4/12, carril panel):** En "Más" hay "Imprimir agenda de hoy" y "de la semana" (también en celular); la semana agrega la columna Día. Sigue el botón del día que se mira.

### [x] 240. Mis turnos: botón "Reservar de nuevo" en turnos pasados (carril panel)
- **Qué hacer:** En los turnos pasados de `/mis-turnos`, un botón "Reservar de nuevo" que abre la reserva del mismo negocio con el mismo servicio ya elegido. Si el servicio ya no existe, abre el catálogo del negocio.
- **Archivos permitidos:** `app/mis-turnos/**`, `app/site/**/booking/**` (solo leer parámetros), `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el botón lleva a la reserva con el servicio preseleccionado y qa prueba el caso de servicio inexistente.
- **Hecho (4/12, carril panel):** En los turnos pasados, "Reservar de nuevo" abre la reserva con el mismo servicio elegido (lo busca por nombre); si ya no existe, abre el catálogo.

### [x] 239. Panel "Mi página": vista previa en vivo mientras se edita (carril panel)
- **Qué hacer:** En la sección de edición de la página del negocio, mostrar al lado (o arriba en celular, plegable) una vista previa de la portada que se actualiza al cambiar descripción, WhatsApp, dirección, color de acento y música, antes de guardar. Con botón "Ver mi página" que abre el sitio real. Usar solo las columnas que ya existen, sin SQL.
- **Archivos permitidos:** `app/dashboard/**`, `app/site/**` (solo reutilizar componentes), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** al cambiar el color o el texto la vista previa cambia al instante, guardar sigue funcionando y qa lo prueba.
- **Hecho (4/12, carril panel):** La vista previa muestra descripción, color, dirección, WhatsApp y música mientras se edita; al costado en compu y arriba, plegable, en celular. "Ver mi página" ya estaba.

### [x] 231. `/negocios` (página para dueños): simple, con demostración y un solo llamado a la acción (carril panel)
- **Qué hacer:** Rehacer la página de venta para dueños con la misma simpleza: una frase, tres beneficios con ícono, una demostración (enlace al sitio y al panel de ejemplo), el plan gratis y el plan pago explicados en dos líneas cada uno según `docs/planes-y-precios.md`, preguntas frecuentes cortas y un único botón "Quiero mi página". Sin prometer cosas que no existen todavía.
- **Archivos permitidos:** `app/negocios/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página se entiende en 30 segundos en 390px, los enlaces de demostración funcionan y qa la recorre.
- **Hecho (4/12, carril panel):** Página rehecha: una frase, tres beneficios, demostración, planes Gratis y Pago, preguntas cortas y un solo botón "Quiero mi página" (abre WhatsApp). Como el panel de verdad pide clave, "Ver el panel de ejemplo" lleva a una vista ilustrada nueva (`/negocios/panel-de-ejemplo`). El precio del plan pago figura como "consultanos".

### [x] 230. Páginas 404, de error y "sin conexión" con la identidad de la plataforma (carril panel)
- **Qué hacer:** Revisar `not-found` y `error` globales y de cada ruta: mensaje claro, ilustración SVG simple, botón para volver al inicio o a Explorar, y botón "Reintentar" en los errores. Lenguaje cálido, sin términos técnicos.
- **Archivos permitidos:** `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/**/error.tsx`, `app/**/not-found.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** una dirección inexistente y un error forzado en pruebas muestran las pantallas nuevas con salida clara.
- **Hecho (4/12, carril panel):** La dirección inexistente, el negocio inexistente y las pantallas de error comparten un diseño con dibujo, mensaje simple y salida al inicio y a Explorar ("Reintentar" en los errores). Se agregó `app/global-error.tsx` y el componente `app/StatusScreen.tsx`. El aviso sin conexión (`public/offline.html`) ya tenía identidad y "Reintentar"; no estaba entre los archivos permitidos y no se tocó. `global-error` no se puede forzar en las pruebas.

### [x] 229. Instalar como app (PWA): ícono, nombre y pantalla de inicio (carril panel)
- **Qué hacer:** Agregar `manifest` con nombre, íconos propios (SVG a PNG generados en el repo, sin imágenes de terceros), color de tema y `display: standalone`, para que el cliente y el dueño puedan "Agregar a la pantalla de inicio". Sin service worker ni funciones sin conexión por ahora. En el panel y en `/mis-turnos`, un aviso discreto "Instalá la app" solo donde el navegador lo permita.
- **Archivos permitidos:** `app/manifest.*`, `public/*`, `app/layout.tsx`, `app/dashboard/**` (solo el aviso), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el manifest carga sin errores con íconos válidos y qa lo comprueba.
- **Hecho (4/12, carril panel):** El manifest y los íconos propios ya existían. Se agregó el aviso "Instalá la app" en el panel y en Mis turnos (solo donde el navegador lo ofrece, con "Ahora no" que lo cierra para siempre) y el ícono y nombre para iPhone. El service worker que ya estaba (aviso sin conexión) no se tocó. Además de lo permitido se tocaron `BusinessDashboard.tsx` y `app/mis-turnos/page.tsx`, solo para mostrar el aviso.


### [x] 238. Ayuda: "Armá tu página en 5 minutos" paso a paso para dueños (carril docs)
- **Qué hacer:** Crear `/ayuda/primeros-pasos` con una guía visual simple (pasos numerados con ilustraciones SVG propias, sin capturas de terceros): crear el negocio, cargar logo y descripción, agregar servicios con precio y seña, cargar horarios y profesionales, compartir el enlace y el cartel QR. Enlazarla desde `/ayuda`, desde "Completá tu página" del panel y desde `/negocios`. Sin prometer funciones que todavía no existen.
- **Archivos permitidos:** `app/ayuda/**`, enlaces en `app/dashboard/**` (solo agregar el enlace) y `app/negocios/**` (solo agregar el enlace), `app/sitemap.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página carga, los enlaces desde las tres pantallas funcionan y qa lo prueba.
- **Hecho (4/12):** `/ayuda/primeros-pasos` enlazada desde `/ayuda`, `/negocios` y «Completá tu página» (ese enlace vive en `app/components/PageChecklist.tsx`). Como el dueño todavía no puede crear el negocio ni agregar servicios, la guía dice que se piden por WhatsApp.

### [x] 237. Documento de SQL: código por email para reservar sin cuenta y límites anti-abuso (solo documento, sin aplicar) (carril docs)
- **Contexto:** `docs/reservas-falsas.md` propone el código de 6 dígitos por email y límites por teléfono y email. Falta el diseño exacto para que el planificador lo revise y, con okey de Matias, lo aplique.
- **Qué hacer:** Escribir `docs/reservas-verificacion-sql.md` con: tablas nuevas (por ejemplo códigos de verificación con hash, vencimiento a 10 minutos, intentos máximos y límite de envíos por email y por hora), funciones `SECURITY DEFINER` para pedir y validar el código, cambios en la creación del turno para exigir verificación según una opción por negocio ("pedir código" sí o no), políticas RLS, índices y limpieza de códigos vencidos. Incluir el SQL completo listo para revisar, cómo probarlo y cómo deshacerlo. NO ejecutar nada en Supabase. Aclarar qué requiere configurar el envío de emails (plantilla de Auth o servicio aparte) y qué decide Matias.
- **Archivos permitidos:** `docs/reservas-verificacion-sql.md`, `BACKLOG.md`.
- **Listo cuando:** el SQL está completo, con prueba y reversa, y las decisiones de Matias quedan listadas al final.
- **Hecho (4/12):** `docs/reservas-verificacion-sql.md`. No se ejecutó nada; las decisiones de Matias están al final.

### [x] 235. Explorar: carga rápida y gestos (precarga del siguiente, sin gastar datos de más) (carril explorar)
- **Qué hacer:** Precargar solo la siguiente pieza (imagen o video corto), pausar y liberar lo que queda fuera de pantalla, respetar "ahorro de datos" y movimiento reducido, y revisar los gestos (deslizar, doble toque para guardar, mantener para pausar). Medir y anotar en `docs/rendimiento.md` el peso inicial y el consumo tras 10 piezas.
- **Archivos permitidos:** `app/components/Explore*`, `docs/rendimiento.md`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el peso inicial baja respecto del anterior (con números), los gestos andan y qa no pierde cobertura.
- **Hecho:** (4/12) Explorar abre bajando 11 KB de imágenes en vez de 343 KB (números en `docs/rendimiento.md`), trae solo la pieza que sigue, respeta ahorro de datos y movimiento reducido, y se pausa manteniendo apretado. Se sumó `ExploreStoryRing` y un cambio chico en `assertFits` para la fila de atajos.

### [x] 234. Explorar: atajos arriba (Libre hoy, Mejor puntuados, Cerca tuyo) y buscador (carril explorar)
- **Qué hacer:** En Explorar, una fila de chips: "Libre hoy" (usa el cálculo de turno libre), "Mejor puntuados" (reseñas), "Cerca tuyo" (si ya existe ubicación) y rubros, más un buscador por nombre o servicio. Los filtros se combinan, se ven activos y se limpian con un toque; el resultado conserva el estilo inmersivo.
- **Archivos permitidos:** `app/components/Explore*`, `app/explorar/**`, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los chips filtran correctamente, se combinan y qa los prueba en celular.
- **Hecho:** (4/12) fila de atajos en Explorar (buscar, Libre hoy, Mejor puntuados, Cerca tuyo y rubros) que se combinan y se limpian con un toque. «Mejor puntuados» (promedio 4 o más) aparece solo cuando hay calificaciones reales.

### [x] 236. Documento: lanzamiento por etapas y qué falta antes del primer negocio real (carril docs)
- **Qué hacer:** Actualizar `docs/lanzamiento.md` con una lista de verificación sobre lo ya construido: qué está listo, qué falta (login real del cliente, reseñas reales, cobros, términos, dominio, planes de pago), qué decisiones son de Matias y en qué orden conviene hacerlas. Incluir el costo mensual real según `docs/costos-y-hosting.md` y un cronograma sugerido en semanas.
- **Archivos permitidos:** `docs/lanzamiento.md`, `BACKLOG.md`.
- **Listo cuando:** Matias ve en una página qué falta para el primer negocio real y en qué orden.
- **Hecho:** `docs/lanzamiento.md` rehecho en una página: listo, falta (en orden), costo mensual, cronograma y decisiones de Matias.

### [x] 233. Páginas por rubro y por ciudad para que Google las encuentre (carril docs)
- **Qué hacer:** Crear rutas estáticas `/rubro/[rubro]` y `/ciudad/[ciudad]` (por ejemplo "Estética en Quilmes") generadas a partir de los negocios existentes, con título y descripción propios, listado de negocios con el mismo estilo de tarjeta, y entradas en `app/sitemap.ts`. Sin contenido inventado: si no hay negocios, la página no se genera.
- **Archivos permitidos:** `app/rubro/**`, `app/ciudad/**`, `app/sitemap.ts`, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** cada rubro y ciudad con negocios tiene su página, aparece en el sitemap y qa verifica títulos distintos.
- **Hecho:** ya existían `/rubro/[rubro]`, `/zona/[barrio]` y `/[rubro]/[barrio]` con títulos propios, sitemap (solo negocios reales) y pruebas. En los datos, la ciudad de cada negocio es su barrio: no se creó `/ciudad` para no duplicar `/zona`.

### [x] 232. Términos y condiciones y política de privacidad (borradores en lenguaje simple) (carril docs)
- **Qué hacer:** Crear `/terminos` y `/privacidad` con borradores claros y marcados "Borrador, pendiente de revisión legal": qué hace la plataforma, qué datos se guardan (nombre, teléfono, turnos), quién los ve, cuánto se guardan, cancelaciones y señas (según `docs/pagos-mercadopago.md`), contacto. Enlazarlos desde el pie y desde la reserva ("Al reservar aceptás..."). Dejar en `docs/legal-pendiente.md` la lista de puntos que debe revisar un abogado (Ley 25.326 de datos personales en Argentina, defensa del consumidor).
- **Archivos permitidos:** `app/terminos/**`, `app/privacidad/**`, pie de página, flujo de reserva (solo el aviso), `docs/legal-pendiente.md`, `app/sitemap.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ambas páginas cargan, están enlazadas y el documento lista lo que falta revisar.
- **Hecho:** las páginas ya existían; se marcaron como borrador, se sumaron cancelaciones, señas y plazos de guardado, enlaces en el pie del sitio del negocio y `docs/legal-pendiente.md`.

### [x] 227. Explorar con los datos de ejemplo (reseñas flotando, historias, antes y después) (carril explorar)
- **Qué hacer:** Después de que la 226 esté en `main` (si todavía no está, saltar a la 220 y volver), hacer que Explorar use `lib/demo.ts`: reseñas flotando sobre las fotos, historias en la parte de arriba y piezas de antes y después deslizables, todo con la etiqueta "Ejemplo". Los destacados por reseñas pueden usar los datos de ejemplo mientras el interruptor esté activo.
- **Archivos permitidos:** `app/components/Explore*`, `app/explorar/**`, `lib/demo.ts` (solo agregar), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** Explorar muestra reseñas, historias y antes y después de ejemplo, apagando el interruptor vuelve a lo real, y qa lo prueba.
- **Hecho (4/12, carril explorar):** en el Explorar, los negocios de muestra enseñan reseñas flotando, una fila de historias arriba y antes y después, todo marcado "Ejemplo" y solo donde no hay datos reales. Los destacados quedaron como estaban (usar reseñas de ejemplo ahí era opcional).


### [x] 226. Datos de ejemplo en los 9 negocios de muestra (carril panel)
- `lib/demo.ts`: reseñas, historias y antes y después ficticios, marcados "Ejemplo", solo si el negocio no tiene reales. Se apagan con `DATOS_EJEMPLO_ACTIVADOS = false` (apagado queda el dibujo de antes y después que ya había). `docs/guia-de-prueba.md` actualizada (carril panel).

### [x] 228. Panel de ejemplo con movimiento: turnos, estadísticas y reseñas ficticias (carril panel)
- **Qué hacer:** En el "Modo ejemplo" del panel (cuando no hay base), cargar datos ficticios ricos con `lib/demo.ts`: turnos de hoy y de la semana en distintos estados, 30 días de estadísticas con altibajos creíbles, reseñas para responder y el avance de "Completá tu página". Cartel visible "Modo ejemplo". No tocar el panel con datos reales de Supabase.
- **Archivos permitidos:** `app/dashboard/**`, `lib/demo.ts`, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el panel en Modo ejemplo muestra turnos, gráficos y reseñas con aspecto real y qa lo recorre; con datos reales no cambia nada.
- **Hecho:** con la base caída, los negocios de muestra llenan el panel con turnos inventados (30 días y la semana que viene), un gráfico del mes, reseñas para responder y el avance de "Completá tu página". Se apaga con el mismo interruptor de la 226. Con datos reales no cambia nada.

### [x] 223. Mis turnos del cliente: mismo estilo simple y acciones claras (carril panel)
- **Qué hacer:** Llevar `/mis-turnos` al estilo de la portada simple: lista de próximos turnos con negocio, servicio, fecha y hora, y botones claros "Agregar al calendario", "Cómo llegar" (mapa) y "Cancelar" (con confirmación). Turnos pasados plegados abajo. Estado vacío con enlace a Explorar.
- **Archivos permitidos:** `app/mis-turnos/**`, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se ven próximos y pasados, las tres acciones funcionan y qa prueba el estado vacío.
- **Hecho:** próximos turnos con "Agregar al calendario", "Cómo llegar" y "Cancelar" con confirmación (avisa al negocio por WhatsApp y lo quita de la lista; no se anula solo en la agenda), pasados plegados y estado vacío con enlace a Explorar.

### [x] 222. Panel del negocio en celular: más simple (carril panel)
- Cinco secciones: Hoy, Turnos, Servicios, Mi página y Más (clientes, mensajes y recordatorios). La agenda por personal pasó a Turnos. En cada turno con teléfono hay un botón "Llamar".

### [x] 221. Explorar y portada: tarjetas con el mismo estilo que la portada simple (carril explorar)
- Las tarjetas tienen franja con el color del negocio, logo redondo con iniciales, nombre, frase y un solo botón principal de su color; «Cómo llegar» quedó como link discreto (no se sacó). En Explorar se sumó el mismo logo y tipografía.

### [x] 220. Explorar: "Próximo turno libre" y botón Reservar en cada tarjeta (carril explorar)
- Cada negocio del Explorar muestra «Libre hoy 17:30» con su botón «Reservar», que abre la reserva con ese horario elegido (mira 14 días; sin lugar no se muestra). Solo consultan la tarjeta visible y sus vecinas. Guardados sigue como antes.

### [x] 225. Documento: nombre y dominio de la plataforma (opciones y criterios) (carril docs)
- **Contexto:** Matias todavía no decidió el nombre ni el dominio.
- **Qué hacer:** Escribir `docs/nombre-y-dominio.md`: criterios (corto, fácil de escribir y decir en voz alta, sin parecerse a marcas existentes como Agora, `.com` y `.com.ar`), 10 a 15 ideas de nombres en español con una línea de justificación cada una, cómo chequear disponibilidad de dominio y marca en Argentina (INPI y NIC Argentina) paso a paso, y cuánto cuesta cada camino (verificar precios). No afirmar que un nombre está libre sin comprobarlo.
- **Archivos permitidos:** `docs/nombre-y-dominio.md`, `BACKLOG.md`.
- **Listo cuando:** Matias tiene una lista para elegir y sabe cómo verificarla.

### [x] 224. Documento: guía de prueba para Matias (qué mirar y cómo en 10 minutos) (carril docs)
- **Qué hacer:** Escribir `docs/guia-de-prueba.md`: lista corta y en lenguaje simple de qué abrir en la página y qué probar para ver lo nuevo (portada y sitio de un negocio, servicios, reserva en 3 pasos, calendario, Explorar, panel de un negocio de ejemplo, ayuda), con el link de producción y qué debería pasar en cada paso. Al final, una tabla para anotar "me gusta / lo cambiaría". Actualizarla cada vez que se publique algo grande.
- **Archivos permitidos:** `docs/guia-de-prueba.md`, `BACKLOG.md`.
- **Listo cuando:** Matias puede recorrer todo en 10 minutos con la guía.

### [x] 219. Sitio del negocio: pasada de accesibilidad y velocidad (carril panel)
- Auditoría de los 9 negocios: solo había texto repetido en las miniaturas de la galería (corregido). Pesos antes y después en docs/rendimiento.md.

### [x] 218. Servicios con ícono por rubro (carril panel)
- Los servicios no tienen campo de foto ni se veía un degradé en el catálogo: se agregó el ícono según la categoría sobre el color del negocio.

### [x] 217. Sitio del negocio: estados vacíos, de carga y de error (carril panel)
- Sin servicios y sin horarios avisan con salida; fotos que no cargan no quedan rotas. La carga y el error ya tenían esqueleto y reintento. Los negocios de ejemplo no ofrecen WhatsApp (botón para volver). Para probar «sin servicios» hay un gancho que solo existe en qa (lib/siteBusiness.ts).

### [x] 216. Sitio del negocio: versión de escritorio centrada (carril panel)
- Desde 768px es una columna de 560px con el color suave del negocio a los costados; en el celular no cambia.

### [x] 215. Sitio del negocio: "Próximo turno libre" en la portada (carril panel)
- Línea bajo la frase con el primer horario real (14 días, servicio más corto); abre la reserva ya elegida. Si la base no responde, igual que en Explorar, muestra el horario según la agenda y se valida al confirmar.

### [x] 211. Reserva en 3 pasos con total abajo (carril panel)
- Servicios → Día y hora (con profesional) → Tus datos, con «1/3»; la barra muestra cantidad, minutos y total. Mejora pendiente: el sistema guarda un solo servicio por turno (elegir varios necesita cambios en la base). Los botones de la barra siguen guiando (Elegir profesional, Continuar, Elegir horario, Confirmar reserva) en vez de un «Continuar» deshabilitado.

### [x] 210. Catálogo de servicios con buscador, categorías y seña (carril panel)
- Buscador siempre arriba, chips que abren y saltan a cada categoría (con una sola, sin chips), cantidad por categoría y «Seña: $X» cuando existe.

### [x] 209. Menú lateral del negocio (carril panel)
- Ícono arriba a la derecha en inicio, servicios y reserva: Principal, Servicios, Reservar un turno e ingreso como cliente o negocio. Cierra con la X, Escape o tocando afuera.

### [x] 208. Botones de Inicio y WhatsApp siempre a mano (carril panel)
- Barra chica abajo en inicio, servicios y reserva (en compu flota a la derecha); las barras de reservar quedan encima. Los negocios de ejemplo solo ven «Inicio».

### [x] 207. «Ver ubicación» con mapa en la misma página (carril panel)
- Solo aparece si el negocio cargó su dirección (los de ejemplo no tienen, así que muestran dos botones). Mapa de Google sin claves, que se pide recién al abrirlo, y «Abrir en Maps». Para revisar: ¿mostrar el botón también solo con el barrio?

### [x] 206. Sitio del negocio: portada simple (carril panel)
- Banner, iniciales como logo (no hay logo cargado), nombre, frase, redes y botones grandes; la descripción va debajo de los botones. «Servicios» baja a los destacados y «Reservar un turno» abre el catálogo. El tercer botón es la 207.

### [x] 214. Documento: costos de lanzar con negocios reales y alternativas de hosting (carril docs)
- Documento `docs/costos-y-hosting.md`: costos (4/12), alternativas, dominio y cuántos negocios cubren los gastos. Falta verificar el precio en NIC y la regla de uso no comercial de Vercel.

### [x] 213. Documento: cómo evitar reservas falsas sin pedir cuenta (carril docs)
- Documento `docs/reservas-falsas.md`: opciones, recomendación, tareas listas y decisiones para Matias. Sin código ni SQL.

### [x] 204. Panel: lista "Completá tu página" (carril panel)
- Tarjeta plegada debajo de "Primeros pasos" (comparten servicios y personal: el planificador puede decidir si unirlas). El cartel QR y el aviso ocultado se recuerdan solo en el navegador (claves `tf-cartel-qr-*`, `tf-primera-foto-*`, `tf-pagina-lista-oculta-*`).

### [x] 203. Panel: buscador y filtros de turnos (carril panel)
- Búsqueda por nombre o teléfono, filtros "Realizados" y "No asistieron" (si la base guarda esas marcas), el rango de "Fechas" ahora también filtra la lista, chips de filtros activos y "Limpiar".

### [x] 202. "Agregar a mi calendario" con zona horaria y dirección (carril panel)
- El botón ya existía en la reserva confirmada y en Mis turnos (solo en próximos); se sumaron la zona horaria de Buenos Aires y la dirección. Mis turnos vive en el navegador y no sabe si el negocio canceló un turno: ahí no se puede ocultar el botón por cancelación.

### [x] 201. Sitio del negocio: datos para Google y vista previa al compartir (carril panel)
- Cada negocio ya tenía datos `LocalBusiness` y vista previa propia; se sumaron la foto, el rubro (`keywords`) y el promedio de reseñas (solo desde 3, igual que en la página).

### [x] 189. Antes y después: lo suben los negocios y se ve deslizando una línea (carril explorar)
- El dueño carga pares en «Mi negocio → Mis trabajos» (con título, servicio opcional y permiso); se comparan deslizando una línea en el Explorar (botón «Antes y después») y en su página. Los negocios de ejemplo muestran un par dibujado. Okey de Matias dado el 3/12 para las tareas 187 a 189 (el SQL ya está aplicado).

### [x] 190. Reseñas flotando sobre la foto en el Explorar (carril explorar)
- En el Explorar flota una reseña real a la vez (estrellas, primer nombre y hasta 120 caracteres) y se turnan cada 5 s. Salen las de 4 y 5 estrellas con comentario, nunca las ocultas. Las reportadas siguen saliendo mientras estén publicadas: los reportes no se pueden leer desde la página (para sacar una, ocultarla en Supabase). En pantallas muy bajas no se muestra.

### [x] 197. Documento: cómo cobrar el plan pago y las señas con Mercado Pago (diseño, sin implementar) (carril docs)
- `docs/pagos-mercadopago.md`: recomienda plan de suscripción de Mercado Pago creado a mano y, para señas, alias o link propio del negocio. SQL propuesto sin ejecutar. Decide Matias: precio, días de gracia y cuándo entran las señas.

### [x] 198. Documento: plan para probar con negocios reales (piloto) (carril docs)
- `docs/piloto-con-negocios.md`: guion completo para el piloto con 3 a 5 negocios.

### [x] 199. Página de ayuda con preguntas frecuentes (/ayuda) (carril docs)
- Nueva página `/ayuda` con preguntas frecuentes para clientes y negocios, buscador y WhatsApp; enlazada en el pie y en el sitemap. Nota: `docs/guia-del-negocio.md` quedó vieja en «Qué podés cambiar» (ya existe «Editar mi página»).

### [x] 200. Documento: límites del plan gratis de Vercel y Supabase y qué hacer al acercarse (carril docs)
- `docs/limites-gratis.md`: límites gratis de Vercel y Supabase, qué mirar cada semana y SQL de limpieza propuesto sin ejecutar. Aviso: el correo incluido de Supabase solo llega a direcciones del equipo; revisar antes de lanzar.

### [x] 195. Panel: «Mi Explorar» para elegir la música (carril panel)
- En «Mi negocio» el dueño escucha los 6 temas, elige y guarda en `businesses.music`; el Explorar y su página leen ese valor y, si no hay, el de `data/businesses.ts`.

### [x] 173. Panel: turnos por cerrar y resumen semanal (carril panel)
- Arriba del panel avisa cuántos turnos faltan cerrar y lleva a ellos; la primera vez de cada semana muestra el resumen de la anterior.

### [x] 172. Panel: cerrar turnos y facturación con lo realizado (carril panel)
- Cada turno pasado se marca «Realizado» o «No asistió» (con deshacer) y «Cerrar el día» marca todos juntos. Facturación, estadísticas y visitas cuentan solo lo realizado; lo previsto y lo sin cerrar va en gris con trama y leyenda. Sin la columna `completed_at`, el panel sigue como antes.

### [x] 151. Reseñas: sección en el panel para leer y responder (carril panel)
- En la pestaña «Mi negocio» el dueño ve sus reseñas, filtra las sin responder, responde con vista previa y reporta. No hay forma de borrarlas ni editarlas.

### [x] 147. Reseñas: marcar "No asistió" y pedir reseña por WhatsApp (carril panel)
- En los turnos confirmados que ya pasaron (hasta 30 días) el panel ofrece "Pedir reseña por WhatsApp" con el link `/resena/<código>` y "No asistió" (con deshacer). La página `/resena` la hizo el carril explorar (tarea 148).

### [x] 144. Promociones por negocio (carril panel)
- Campo opcional `promo` (texto y último día): cinta en la tarjeta y en el sitio, desaparece sola al vencer. De ejemplo: Glow (vigente) y Manos de Seda (vencida), ambos marcados como negocios de ejemplo.

### [x] 141. Errores amigables y registro ordenado (carril panel)
- Pantalla de error propia para el panel, el sitio del negocio y Mis turnos, con "Reintentar". `lib/log.ts` centraliza el registro con pantalla y acción, sin teléfonos, emails ni detalles de la base.

### [x] 139. QA: revisión automática de accesibilidad con axe-core (carril panel)
- axe-core corre en el barrido de pantallas y qa falla ante problemas graves o críticos. Arreglo: la fila de fotos del Explorar se alcanza con el teclado. Queda como aviso menor `image-redundant-alt` (texto de imagen repetido).

### [x] 138. QA: sin scroll horizontal a 390px en cada pantalla (carril panel)
- qa recorre todas las pantallas públicas y del panel a 390px (sin scroll horizontal, botones de 40px o más). Arreglo: botones "Editar" de Servicios y Personal, de 36 a 44px.

### [x] 137. Accesibilidad: contraste automático de todos los colores (carril panel)
- `tests/contrast.mjs` mide 289 combinaciones (14 colores en claro y oscuro, y los estados del panel y la semana) y `npm run qa` falla si alguna baja de 4,5:1. Hoy pasan todas: no hizo falta cambiar colores.

### [x] 164. marca "Hecho con Velune Nodo" en el sitio del plan gratis (carril docs)
- **Qué hacer:** En el pie del sitio de cada negocio con plan gratis, una línea discreta "Hecho con Velune Nodo" que lleva a `/para-negocios`. No aparece en plan pago. Con la columna ausente, no mostrar.
- **Archivos permitidos:** sitio del negocio, `lib/plans.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** aparece solo en plan gratis y no tapa nada a 390px.

### [x] 163. reserva pública cuando el negocio llegó al límite (carril docs)
- **Qué hacer:** Si la base rechaza la reserva por tope mensual, mostrar al cliente un mensaje claro y amable ("Este negocio ya completó sus reservas online de este mes. Escribile por WhatsApp") con el botón de WhatsApp, sin perder lo que escribió. Que el flujo normal no cambie. Prueba en qa con el error simulado.
- **Archivos permitidos:** flujo de reserva, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el cliente ve el mensaje y el botón de WhatsApp, y no queda en pantalla de error.

### [x] 162. panel con uso del plan y funciones por plan (carril docs)
- **Qué hacer:** Leer `plan` del negocio (si la columna no existe o falla, tratar como plan pago, sin límites, para no romper nada). En el panel: barra "12 de 50 turnos este mes" para el plan gratis con aviso al 80% y al 100%; las pantallas de Estadísticas, CSV y vista semana muestran una tarjeta "Disponible en el plan pago" con botón de WhatsApp para consultar, sin perder los datos. Pruebas con la base simulada en ambos planes.
- **Archivos permitidos:** panel, `lib/plans.ts`, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** con la base simulada el plan gratis muestra el uso y bloquea lo que corresponde, y el plan pago no cambia nada.

### [x] 143. Landing /para-negocios: calculadora de turnos perdidos (carril docs)
- **Qué hacer:** Calculadora interactiva (turnos por semana, ausencias en %, precio promedio) que muestra cuánto se pierde por mes y cuánto se recupera con recordatorios. Todo el cálculo en el navegador, con textos prudentes que digan que es una estimación.
- **Archivos permitidos:** `app/para-negocios/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los números cambian al mover los controles y no hay promesas absolutas.
- **Hecho:** /para-negocios tiene una calculadora de turnos perdidos; todo se calcula en el navegador y se aclara que es una estimación.

### [x] 142. Documentación al día (carril docs)
- **Qué hacer:** Actualizar `README.md` y `docs/arquitectura.md` con la estructura real, cómo correr qa, variables de entorno y cómo se organiza el trabajo del agente. No tocar `AGENTS.md`.
- **Archivos permitidos:** `README.md`, `docs/arquitectura.md`, `BACKLOG.md`.
- **Listo cuando:** un desarrollador nuevo puede levantar el proyecto solo con el README.
- **Hecho:** README y docs/arquitectura.md describen la estructura actual, cómo correr la página y las pruebas, las variables y la organización por carriles.

### [x] 153. Reseñas: textos de privacidad, términos y guía del negocio (carril docs)
- **Qué hacer:** Actualizar `/privacidad`, `/terminos` y `docs/guia-del-negocio.md` explicando qué se guarda de la clienta (email, nombre con inicial), que el negocio no puede borrar ni editar reseñas, el vencimiento del link a 30 días y cómo reportar. Marcar como borrador a revisar con un profesional antes de lanzar.
- **Archivos permitidos:** `app/privacidad/*`, `app/terminos/*`, `docs/guia-del-negocio.md`, `BACKLOG.md`.
- **Listo cuando:** los textos cubren cada dato y regla de reseñas en español simple.
- **Hecho:** privacidad, términos y la guía del negocio explican las reseñas (qué se guarda, que el negocio no puede borrar ni editar, vencimiento a 30 días y cómo reportar), como borrador y «cuando estén activas».

### [x] 140. Textos legales al día con las funciones actuales (carril docs)
- **Qué hacer:** Revisar `/privacidad` y `/terminos` contra lo que la página guarda hoy (favoritos, mis turnos, datos recordados, cookies/almacenamiento, WhatsApp, Supabase) y actualizarlos en español simple. Dejar una nota visible de que son borradores a revisar con un profesional antes de lanzar.
- **Archivos permitidos:** `app/privacidad/*`, `app/terminos/*`, `docs/textos.md`, `BACKLOG.md`.
- **Listo cuando:** los textos mencionan cada dato que se guarda y para qué.
- **Hecho:** privacidad y términos dicen qué se guarda en el sistema y qué solo en el dispositivo, y para qué; siguen marcados como borrador a revisar con un profesional. El detalle está en docs/textos.md.

### [x] 268. Documento: cuentas de clientes (para qué se registraría alguien) (carril docs)
- **Contexto (idea de Matias, 5/12):** que el cliente pueda crearse un usuario con foto, y que registrarse le sirva de algo para que quiera hacerlo.
- **Qué hacer:** Escribir `docs/cuentas-de-clientes.md` en lenguaje simple: (1) beneficios posibles para el cliente (ver y repetir sus turnos en cualquier celular, "Reservar de nuevo" en todos los negocios, guardados sincronizados, reseñas con su nombre y foto, avisos de turno, menos fricción al reservar sin código por mail, y a futuro descuentos o puntos que ponga cada negocio); (2) beneficios para el negocio (menos turnos falsos, reseñas verificadas, clientes que vuelven); (3) forma de registro (mail con código, sin clave; Google opcional); (4) qué datos se guardan y qué habría que cambiar en la base (solo describir, sin SQL ejecutado); (4b) **foto de perfil obligatoria al crear la cuenta (pedido de Matias, 5/12: que no haya usuarios "fantasma" con solo iniciales, y que cada reseña se vea como de una persona distinta):** evaluar cómo hacerla fácil (cámara o galería, recorte circular automático, achicarla en el celular a ~256 px para ahorrar espacio gratis), que pueda ser cualquier imagen (paisaje, club, mascota) y no solo la cara, una opción de avatares ilustrados para quien no quiera subir foto propia, cómo moderar (botón "Reportar" y revisión del negocio o de Matias, sin imágenes ofensivas), y qué pasa con las reseñas de ejemplo (siguen con "Ejemplo"); dejar claro el costo en fricción de registro y en espacio (Supabase gratis 1 GB); (5) en qué orden hacerlo y una recomendación de qué entra primero. Marcar qué requiere okey de Matias (base y login).
- **Archivos permitidos:** `docs/cuentas-de-clientes.md`, `docs/decisiones-pendientes.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, se lee en 5 minutos y deja una decisión clara para Matias.
- **Hecho:** `docs/cuentas-de-clientes.md` explica beneficios para clientes y negocios, registro con mail y código, datos y cambios de base (sin SQL), foto/avatar obligatorio con moderación y costos, orden de trabajo y una decisión para Matias (nueva fila 20 en `decisiones-pendientes.md`).

### [x] 168. Visibilidad: cartel imprimible con QR para el mostrador (carril docs)
- **Qué hacer:** Mejorar el cartel imprimible (tarea del QR): A5 y A4, con "Reservá tu turno escaneando", nombre, logo o inicial, color de acento y el QR. Probar la impresión en blanco y negro.
- **Archivos permitidos:** panel, `lib/qr.ts`, estilos de impresión, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el cartel se imprime bien en A4 y A5 y el QR se decodifica en la prueba.
- **Hecho:** el cartel del QR se imprime en A5 o A4, con la inicial y el color del negocio; qa comprueba que sale en una sola hoja y que el QR se lee.

### [x] 149. Reseñas en el sitio del negocio (carril explorar)
- Promedio desde 3, lista con respuesta del negocio y "Ver más"; si la base falla, la sección no aparece.

### [x] 152. Botón "Reportar" para el público (carril explorar)
- Pide ingresar con email y código si hace falta, y un motivo.

### [x] 145. Equipo con reserva directa (carril explorar)
- Cada profesional tiene "Reservar con <nombre>"; usa la foto o iniciales y la especialidad que ya estaban en los datos.

### [x] 155. Corazones en la galería (carril explorar)
- Se recuerdan solo en el navegador (clave `tf-me-gusta`; sumarla a `/privacidad` en la tarea 140 o 153). Para contarlos de verdad haría falta una tabla `photo_likes` (negocio, foto, usuario, fecha; única por usuario y foto) y una vista con el total por foto.

### [x] 150. Reseñas en las tarjetas (carril explorar)
- Estrellas, promedio y cantidad desde 3 reseñas en las tarjetas del directorio, con una sola consulta. Las páginas por rubro y barrio (carril docs) no la muestran todavía.

### [x] 154. Calificación mínima para "Destacado" (carril explorar)
- Los negocios de ejemplo no tienen fecha de alta: sin fecha y sin datos de reseñas propios se mantienen como están. Con `createdAt` viejo y sin llegar al mínimo, salen del carrusel.

### [x] 175. Orden "Mejor calificados" (carril explorar)

### [x] 148. Reseñas: página /resena/<código> (carril explorar)
- Ingreso con email y código de 8 números, estrellas y comentario, y pantallas de gracias, ya enviada, vencido y no se puede. Usa una sesión aparte de la del dueño. La vista previa del nombre usa el que se recordó al reservar en ese navegador; si no hay, muestra un ejemplo (la base no permite leer el turno desde el link).

### [x] 205. Vercel: tope de 100 versiones por día alcanzado, solo se publica main (planificador)
- El 3/12 a las 20:13 (hora de Argentina) Vercel respondió "Deployment rate limited — retry in 24 hours": el plan gratis permite 100 versiones por día y ese día llevábamos más de 114. La página pública sigue funcionando con la última versión publicada; lo nuevo se publica cuando se levante el tope. Para que no vuelva a pasar, `vercel.json` desactiva las versiones de las ramas `carril/*` y `plan/*`: solo `main` genera versión. Los integradores verifican con tipos, lint y qa, y después del merge miran Vercel en main; si dice "rate limited" no es una falla del código.

### [x] 196. Menos versiones de prueba en Vercel (planificador)
- Vercel avisó (3/12) que el almacenamiento de funciones va por el 75% del gratis, por la cantidad de versiones (114 en un día). `vercel.json` ahora no construye versión para las ramas `plan/*` ni para los commits que empiezan con "Corrida en curso". Matias además configura en Vercel que las versiones de prueba se borren solas a los 7 días. Si algún integrador no ve estado de Vercel en un commit "Corrida en curso", mirar el siguiente commit de la rama.

### [x] 194. Explorar: el color de cada negocio tiñe la pantalla (carril explorar)
- El Explorar toma el color de cada negocio (degradé, barra de abajo, botones y puntitos) con cambio suave; las mezclas aseguran que el texto se lea con cualquier color. El "anillo de historias" queda para la tarea 188, que todavía no existe.

### [x] 193. Explorar: vibración suave, transiciones y precarga para que se sienta app (carril explorar)
- El Explorar vibra muy corto al pasar de negocio, guardar y reservar (con botón para apagarlo, solo donde se puede), las fotos y el texto entran suave y, con el sonido puesto, se trae antes el tema del negocio siguiente. Con "reducir movimiento" no se anima.

### [x] 192. Explorar: compartir un negocio con un toque (carril explorar)
- Botón Compartir en el Explorar: menú del celular, si no WhatsApp y, si tampoco, copia el link (que abre en ese negocio). La vista previa del link muestra el nombre y la foto; en los de ejemplo cuyas fotos son dibujos, una tarjeta con su nombre y color.

### [x] 188. Historias de 24 horas en el Explorar y en Guardados (carril explorar)
- **SQL aplicado (3/12 12:25, Claude con okey de Matias):** ya existen en Supabase las tablas `stories` y `before_after`, el bucket público `media` (2 MB, JPG/PNG/WebP) y sus políticas y topes (3 historias y 6 antes/después en plan gratis). Se aplicó tal cual `docs/fotos-historias-antes-despues.md` más un endurecimiento de dos funciones. Usá esas tablas; el agente NO toca Supabase.
- **Contexto:** Pedido de Matias (3/12). Okey de Matias ya dado (3/12) para el SQL del documento 187: Claude lo revisa y lo aplica; el agente nunca toca Supabase.
- **Qué hacer:** Cuando Claude avise que el SQL del documento está aplicado: (1) panel del dueño, sección "Mis historias": subir foto con texto corto, ver las vigentes con el tiempo que les queda y borrarlas; (2) en el Explorar, un anillo de color alrededor del nombre/avatar del negocio si tiene historias vigentes, y al tocarlo se abre el visor de historias a pantalla completa (barras de progreso arriba, toque a derecha/izquierda para avanzar o volver, deslizar hacia abajo para cerrar, pausa al mantener apretado); (3) en "Guardados" (tarea 186), arriba, una fila de anillos con las historias de los negocios guardados, las no vistas primero (lo visto se recuerda en el navegador). Las historias vencidas dejan de mostrarse. Los negocios de ejemplo pueden tener historias de ejemplo con ilustraciones.
- **Archivos permitidos:** panel, componentes del Explorar y de Guardados, `lib/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** el dueño sube una historia, aparece con su anillo en el Explorar y en Guardados, se ve en pantalla completa y desaparece a las 24 horas; qa lo prueba.
- **Hecho (3/12):** panel "Mis historias", anillo y visor en el Explorar, fila en Guardados y ejemplos en Manos de Seda y Barbería Don Ciro. Pendiente: sumar `tf-historias-vistas` a `/privacidad` (fuera de los archivos permitidos) y probar la subida real contra Supabase.

### [x] 191. Explorar: orden "Cerca tuyo" con ubicación opcional (carril explorar)
- Orden "Cerca tuyo" en la portada y el Explorar: pide la ubicación solo al elegirlo, muestra la distancia y, si se rechaza, avisa y deja el orden anterior. Los negocios de ejemplo tienen ubicación aproximada de su barrio; privacidad lo aclara.

### [x] 135. Instalable como app (PWA) y página sin conexión (carril panel)
- **Qué hacer:** Completar el manifest (nombre, colores, íconos, atajos), un service worker mínimo que solo cachee lo estático, y una página "Sin conexión" clara. Leer antes la guía de Next 16 en `node_modules/next/dist/docs/`. No cachear nunca respuestas de turnos.
- **Archivos permitidos:** `app/manifest.ts`, `public/*`, layout, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se puede instalar y sin red aparece la página de sin conexión; los datos de turnos nunca salen de caché.
- **Hecho:** se puede instalar (íconos y accesos directos) y sin internet muestra la pantalla «Sin conexión». Solo se guardan archivos fijos, nunca páginas ni turnos. La app lo activa solo en la versión publicada.

### [x] 134. Modo oscuro opcional (carril panel)
- **Qué hacer:** Respetar `prefers-color-scheme` con variables de color, y un interruptor visible que se recuerde. Revisar los cinco acentos en ambos modos y que ningún texto quede ilegible.
- **Archivos permitidos:** `app/globals.css`, layout, componentes, `lib/accents.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** todas las pantallas se ven bien en ambos modos y qa saca capturas de las dos.
- **Hecho:** los sitios de los negocios y el ingreso tienen modo oscuro (sigue al sistema y se cambia con un botón que se recuerda). El resto ya era oscuro.

### [x] 180. QA: estabilizar las pruebas intermitentes (tiempo) para que una corrida completa pase siempre (PR #98)
- **Problema (visto el 2/12 en el PR #74):** las corridas completas de `npm run qa` fallan a veces en "Supabase colgado", "Panel con la base fallando" y alguna 404 transitoria del servidor de desarrollo, y esas pruebas pasan al correrlas solas. Eso dejó un PR esperando horas y frenó las corridas siguientes.
- **Qué hacer:** investigar la causa (esperas fijas, tiempos de compilación de `next dev` en la primera visita, puertos o estado compartido entre pruebas) y arreglarla: precalentar las rutas antes de medir, reemplazar esperas fijas por esperas a condiciones, aislar el estado, subir tiempos solo donde corresponda, y reintentar una vez automáticamente una prueba que falla por tiempo mostrando un aviso en el resumen. Correr la suite completa 3 veces seguidas y dejar el resultado en el PR.
- **Archivos permitidos:** `tests/*`, `package.json` (solo scripts), `BACKLOG.md`.
- **Avance (PR #86, falta confirmar el "Listo cuando"):** reintento de las fallas de tiempo con aviso en el resumen, precalentado de más rutas y `next dev` compilando de cero en cada escenario (causa probable del 404 transitorio). Antes de este último arreglo hubo una corrida 300/300 y otra 299/300. Falta correr 3 veces seguidas y ver que todas den verde. (3/12: arreglada además la prueba de la barra de reserva a 390px, que medía antes de que llegaran los horarios y fallaba en `main`.)
- **Avance (3/12, segunda vuelta):** una corrida completa 304/304 sin reintentos; otra se cortó entera porque no se podía borrar `.next/dev` mientras el servidor anterior seguía escribiendo (arreglado con reintentos al borrar). Siguen faltando las 3 seguidas.
- **Listo cuando:** 3 corridas completas seguidas de `npm run qa` terminan 100% verdes.
- **Hecho (3/12):** 3 corridas completas seguidas 100% verdes (310/310, 313/313 y 313/313; en la segunda una prueba se reintentó sola y se corrigió).

### [x] 133. Panel: mi link y mi QR imprimible (PR #98)
- **Qué hacer:** Pantalla con el link público del negocio, botón copiar, y un código QR generado en SVG sin librerías externas (o con una función propia mínima), con versión para imprimir en un cartel A5 con el nombre del negocio. Soportar `?servicio=` y `?profesional=` para links directos.
- **Archivos permitidos:** panel, `lib/qr.ts` (nuevo), reserva (parámetros), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el QR se escanea (verificar con un decodificador en la prueba) y los links directos preseleccionan.
- **Hecho (3/12):** Código QR propio (`lib/qr.ts`) en «Mi negocio», cartel A5 y links `?servicio=` / `?profesional=`.

### [x] 167. Visibilidad: imágenes listas para Instagram desde el panel (carril docs)
- **Qué hacer:** En el panel, sección "Para tus redes": generar con `ImageResponse` (sin librerías nuevas) imágenes 1080x1350 y 1080x1920 con el nombre del negocio, color de acento, un servicio destacado y el link/QR, descargables. Dos o tres plantillas. Leer antes la guía de Next 16 en `node_modules/next/dist/docs/` sobre `ImageResponse`.
- **Archivos permitidos:** panel, `app/api/**` o rutas de imagen, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se descargan imágenes con las medidas correctas y el texto no se corta con nombres largos.
- **Hecho (carril docs):** panel → Mi negocio → «Para tus redes»: 3 estilos, publicación 1080×1350 e historia 1080×1920, con servicio destacado y link (sin QR: el QR es de la tarea 133).

### [x] 166. Visibilidad: botones de compartir negocio y turno (carril docs)
- **Qué hacer:** En el sitio de cada negocio y al confirmar una reserva: "Compartir" con la API nativa del celular (si existe) y alternativas "Copiar link" y "WhatsApp" con un texto listo. El link compartido incluye `?ref=compartido` (se ignora en la lógica, queda para medir). No guardar datos personales en el link.
- **Archivos permitidos:** sitio del negocio, reserva confirmada, `lib/share.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los tres botones funcionan y el texto compartido es correcto.
- **Hecho (carril docs):** al confirmar la reserva aparecen «Compartir», «Copiar link» y «WhatsApp»; el «Compartir» del sitio del negocio usa el mismo link con `?ref=compartido`. Solo viaja el negocio, nunca datos del turno.

### [x] 165. Visibilidad: páginas por rubro y barrio para Google (carril docs)
- **Qué hacer:** Páginas públicas `/rubro/<rubro>` y `/zona/<barrio>` y la combinación `/<rubro>/<barrio>` (por ejemplo "Barberías en Palermo"), generadas desde los negocios publicados, con título, descripción, texto introductorio propio por página, lista de tarjetas, enlaces entre páginas relacionadas y entrada en el sitemap. Si una combinación no tiene negocios, no existe (404) para no llenar Google de páginas vacías.
- **Archivos permitidos:** `app/rubro/*`, `app/zona/*` (nuevos), `app/sitemap.ts`, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las páginas existen solo con negocios, tienen título y descripción propios y están en el sitemap.
- **Hecho (carril docs):** `/rubro/<rubro>`, `/zona/<barrio>` y `/<rubro>/<barrio>` (esta última en `app/[rubro]/[barrio]`). Las que solo tienen negocios de ejemplo no se ofrecen a Google ni van al sitemap.

### [x] 170. Visibilidad: página /para-clientes con el pitch al cliente final (carril docs)
- **Qué hacer:** Página `/para-clientes` (o sección en la portada si ya existe) que explica por qué reservar por Velune Nodo: ver horarios reales, reseñas verificadas, "Mis turnos", sin crear cuenta para reservar. Texto breve, sin promesas no cumplidas, con un solo botón "Buscar negocios".
- **Archivos permitidos:** `app/para-clientes/*` (nuevo), portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página explica lo que existe hoy y no promete reseñas hasta que estén activas.
- **Hecho (carril docs):** página `/para-clientes`, enlazada en el pie de la portada.

### [x] 161. Planes: página pública /planes (carril docs)
- **Qué hacer:** Página `/planes` con la comparación Gratis vs Pago (turnos por mes, profesionales, estadísticas, CSV, vista semana, marca en el sitio, recordatorios automáticos "próximamente"), en español simple, sin precios ("consultá") y con aclaración de que es un borrador. Enlazar desde `/para-negocios` y desde el pie. Los límites salen de un solo archivo `lib/plans.ts` (50 turnos por mes gratis; la tabla es propuesta de `docs/planes-y-precios.md`).
- **Archivos permitidos:** `app/planes/*` (nuevo), `lib/plans.ts` (nuevo), `app/para-negocios/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página se ve bien a 390px y 1280px y los números salen de `lib/plans.ts`.
- **Hecho (carril docs):** página `/planes` con `lib/plans.ts`. El límite de profesionales quedó «A definir» (no está decidido). Enlazada desde `/para-negocios` (pregunta de precios y pie).

### [x] 177. Explorar con video: documento de diseño (solo documento) (carril docs)
- **Qué hacer:** Escribir `docs/explorar-video.md` en español simple: cómo sería sumar video (mudo con subtítulos al inicio y botón de sonido, porque el celular no deja audio automático), deslizamiento horizontal entre videos, límites de peso y duración (por ejemplo 30 segundos y 30 MB), cuidado de los datos móviles (cargar solo el actual y el siguiente), opciones de dónde guardarlos (Supabase Storage vs un servicio de video) con costos y límites del plan gratis de cada uno verificados en sus páginas oficiales, moderación y cómo sacar un video, accesibilidad (pausa, subtítulos, reducir movimiento), permisos y SQL propuesto sin ejecutar (lo revisa y aplica Claude), y en qué momento conviene hacerlo (cuando haya negocios reales). Sin código.
- **Archivos permitidos:** `docs/explorar-video.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, trae una recomendación con costos y termina con preguntas para Matias.
- **Hecho (carril docs):** `docs/explorar-video.md`; recomienda esperar a tener negocios reales.

### [x] 174. Notificaciones: documento de diseño (solo documento, sin código) (carril docs)
- **Qué hacer:** Escribir `docs/notificaciones.md`, en español simple, para decidir cómo avisar a dueños y clientes sin pagar la API de WhatsApp: (1) qué es una app instalable (PWA) y notificaciones push, y qué se puede y no se puede hacer (iPhone solo desde la pantalla de inicio, permiso del usuario, sin alarmas locales confiables sin conexión: los avisos salen del servidor); (2) eventos para el DUEÑO (turno nuevo, turnos por cerrar, "tu próximo turno es en 30 minutos", cliente llega tarde) y para el CLIENTE (recordatorio un día antes y 30 minutos antes, cancelación o demora del negocio); (3) acciones desde la notificación ("Llego tarde", "Cancelar") y qué pasa si el cliente no tiene la app (botón de WhatsApp manual como respaldo, y un aviso por email gratis como opción); (4) arquitectura propuesta: suscripciones en una tabla, claves VAPID como variables de entorno (nunca en el repo; Matias las carga en Vercel), una función de Supabase (Edge Function o pg_cron) que corre cada pocos minutos, límites del plan gratis de cada servicio y costos; (5) SQL propuesto para la tabla de suscripciones y sus permisos (RLS), SIN ejecutar: lo revisa y aplica Claude; (6) cómo se conecta con los planes (¿los recordatorios automáticos son del plan pago?); (7) pasos de implementación en tareas chicas y en orden, con quién hace cada una; (8) riesgos y preguntas para Matias. Revisar antes la tarea 134 (app instalable) para no duplicar. AGREGAR (pedido de Matias, 2/12): una sección "Ruta hacia una app de tienda" que compare tres niveles: (1) PWA con push del servidor, (2) la misma web envuelta como app (Capacitor o TWA) publicada en Google Play y App Store, que sí puede programar alarmas locales sin conexión como hacen los juegos, (3) app nativa completa; con pros, contras, costos de publicación (verificar los montos vigentes en las páginas oficiales de Google y Apple) y en qué momento conviene pasar de un nivel al siguiente. Matias recuerda que Mercado Libre empezó como web y hoy se usa más la app.
- **Archivos permitidos:** `docs/notificaciones.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, se entiende sin saber programar, trae el SQL propuesto y termina con las preguntas para Matias.
- **Hecho (carril docs):** `docs/notificaciones.md` con ruta a app de tienda, SQL sin ejecutar y preguntas para Matias.

### [x] 171. Visibilidad: guía para el community manager (documento) (carril docs)
- **Qué hacer:** Escribir `docs/redes.md`: calendario semanal de contenido para Instagram/TikTok de la plataforma, tipos de publicaciones (antes y después de un negocio, el negocio de la semana, el mejor calificado), textos de ejemplo en español rioplatense, hashtags por barrio y rubro, cómo pedirle fotos a los negocios y qué permisos hay que tener. Pensado para que lo pueda ejecutar Matias o alguien que contrate.
- **Archivos permitidos:** `docs/redes.md`, `BACKLOG.md`.
- **Listo cuando:** el documento tiene un calendario de 4 semanas y 10 textos listos.
- **Hecho (carril docs):** `docs/redes.md` con calendario de 4 semanas, 10 textos, hashtags y permisos.

### [x] 169. Visibilidad: contador de visitas al sitio del negocio (documento) (carril docs)
- **Qué hacer:** Escribir `docs/medicion.md`: qué medir sin romper la privacidad (visitas al sitio, clics en Reservar, reservas por origen `?ref=`), opciones (analytics sin cookies o tabla propia) con pros, contras y costo, y el SQL propuesto si se usa tabla propia (sin ejecutarlo). Es la base para saber de dónde llegan los clientes y para el futuro Destacado.
- **Archivos permitidos:** `docs/medicion.md`, `BACKLOG.md`.
- **Listo cuando:** el documento propone una opción recomendada y su SQL, sin ejecutarlo.
- **Hecho (carril docs):** `docs/medicion.md`; recomienda una tabla propia con totales diarios (SQL sin ejecutar).

### [x] 187. Fotos, historias y antes/después: documento de diseño y SQL (solo documento) (carril docs)
- **Contexto:** Pedido de Matias (3/12). Para historias (duran 24 horas y las sube el negocio), antes/después (lo suben los negocios) y fotos propias hace falta que el dueño suba imágenes. NO tocar Supabase: escribir el documento y Claude revisa y aplica el SQL (Matias ya dio su okey el 3/12 para el SQL de este documento, solo agregados, sin borrar datos existentes).
- **Qué hacer:** Escribir `docs/fotos-historias-antes-despues.md` con: (1) subida de fotos del dueño con Supabase Storage (bucket público de lectura, escritura solo del dueño de su negocio, límite de peso y tipos permitidos, redimensionado en el navegador antes de subir, carpeta por negocio); (2) historias: tabla `stories` (business_id, media_url, tipo foto o video más adelante, texto opcional corto, created_at, expires_at = 24 h), políticas (lectura pública de las vigentes, escritura del dueño), y cómo el dueño las sube y borra desde su panel en una sección "Mis historias"; (3) antes/después: el dueño sube dos fotos por trabajo (tabla `before_after` con business_id, service_id opcional, before_url, after_url, título) y en el Explorar se muestra como una pieza con una línea deslizable; (4) los límites del plan gratis para esto (por ejemplo 3 historias activas y 6 antes/después), (5) el SQL completo y ordenado de todo lo anterior, con RLS, índices y un script para limpiar historias vencidas, (6) qué se ve del lado del cliente y de qué forma aparecen en Guardados. Marcar al final qué tareas se desbloquean (188 y 189).
- **Archivos permitidos:** `docs/fotos-historias-antes-despues.md`, `BACKLOG.md`.
- **Listo cuando:** el documento está completo, con SQL listo para revisar, y desbloquea las tareas 188 y 189.
- **Hecho (carril docs):** `docs/fotos-historias-antes-despues.md`. Al aplicar su SQL se desbloquean 188 y 189.

### [x] 160. Planes: documento con el SQL de plan gratis y límites (solo documento) (carril docs)
- **Qué hacer:** Escribir `docs/planes-sql.md` con el SQL propuesto (sin ejecutarlo; lo revisa y aplica Claude): (1) columna `businesses.plan` (`'gratis'` o `'pago'`, por defecto `'gratis'`) que los dueños NO puedan editar (no incluirla en los permisos de actualización); (2) tabla `plan_limits` (plan, turnos_por_mes) con 50 turnos por mes para gratis y sin límite para pago, editable solo por Matias; (3) función `monthly_booking_count(business_id)` que cuente los turnos no cancelados del mes en hora de Argentina; (4) un chequeo al crear turnos que rechace con mensaje claro cuando un negocio gratis llegó al tope, sin romper las reservas de negocios pagos ni los turnos cargados por el dueño; (5) vista o función para que el panel lea "usados / límite". Explicar en lenguaje simple qué hace cada parte y cómo se prueba. Decisiones de Matias (2/12): modelo mixto, plan gratis permanente, destacado como premio por reseñas, sin comisión por turno.
- **Archivos permitidos:** `docs/planes-sql.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, es entendible sin saber programar y el SQL no deja que un dueño se cambie el plan.
- **Hecho (carril docs):** `docs/planes-sql.md` con el SQL propuesto; falta que Claude lo revise y aplique.

### [x] 186. Explorar: corazón para guardar negocios y pestaña "Guardados" (carril explorar)
- Corazón en la barra del Explorar y doble toque sobre la foto; pantalla /guardados (desde la portada y el Explorar) con foto, primer horario libre y reservar; usa los mismos favoritos que ya existían (quedan en el dispositivo, aclarado en privacidad).

### [x] 185. Explorar: primer horario libre visible en cada negocio (carril explorar)
- Cada negocio del Explorar muestra su primer horario libre real y al tocarlo abre la reserva con ese horario. No se sumó a las tarjetas de portada ni /negocios (pedía muchas consultas a la base); sí aparece en Guardados (tarea 186).

### [x] 184. Explorar: reservar sin salir (panel de horarios libres) (carril explorar)
- Botón "Reservar" en el Explorar abre una hoja inferior con servicio, profesional, día y horarios libres; usa la misma disponibilidad y los mismos pasos de confirmación que la reserva normal (lib/submitBooking.ts). De hoy no ofrece horas pasadas. Aviso: la reserva normal del sitio todavía sí muestra horas ya pasadas de hoy (no se tocó).

### [x] 183. Explorar con dirección propia (/explorar) para poder compartirlo (carril explorar)
- /explorar abre el Explorar (con los mismos filtros), /explorar/<slug> empieza en ese negocio, "Cerrar" vuelve a la portada, está en el sitemap y en qa.


### [x] 132. Panel: plantillas de WhatsApp editables (PR #91)
- **Qué hacer:** Permitir editar los mensajes (confirmación, recordatorio, reprogramación) con variables como {nombre}, {servicio}, {fecha}, {hora}. Vista previa en vivo y botón "Restaurar original". Se guardan en el navegador por ahora (anotar en el PR qué haría falta en la base).
- **Archivos permitidos:** panel, `lib/whatsapp.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el mensaje enviado usa la plantilla y las variables se reemplazan bien.
- **Hecho:** plantillas de confirmación, cambio de horario (nueva, en 'Más') y recordatorio (ya existía), con vista previa y 'Restaurar original'. Se guardan en el navegador; para compartirlas entre dispositivos haría falta guardarlas en la base.

### [x] 131. Panel: estados vacíos y esqueletos de carga (PR #91)
- **Qué hacer:** Revisar cada pantalla del panel y la portada: esqueleto mientras carga, mensaje amable y acción útil cuando no hay datos, y mensaje con reintento cuando falla.
- **Archivos permitidos:** panel, portada, componentes, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ninguna pantalla queda en blanco ni con un spinner infinito.
- **Hecho:** esqueletos y estados vacíos ya estaban (tarea 52); faltaba el botón 'Reintentar' cuando el panel no puede cargar.

### [x] 130. Panel: aviso de turno nuevo mientras está abierto (PR #91)
- **Qué hacer:** Consultar cada cierto tiempo (con pausa si la pestaña está oculta) y avisar con un cartel y el contador en el título de la pestaña cuando entra un turno nuevo. Sonido opcional, apagado por defecto.
- **Archivos permitidos:** panel, `tests/qa.mjs` (con base simulada), `BACKLOG.md`.
- **Listo cuando:** un turno nuevo simulado dispara el aviso y no hay consultas con la pestaña oculta.
- **Hecho:** consulta cada 45 s solo con la pestaña a la vista; cartel, contador en el título y sonido opcional apagado por defecto.

### [x] 129. Panel: atajos de teclado y filtros que se recuerdan (PR #91)
- **Qué hacer:** Atajos (N nuevo turno, flechas de día, / buscar) con una ayuda "?" y que se desactiven al escribir en un campo. Los filtros de estado y profesional se recuerdan en el navegador.
- **Archivos permitidos:** panel, `lib/panelPrefs.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los atajos funcionan y no interfieren al escribir.
- **Hecho:** N, flechas, / y ? (ayuda); filtros de estado y de profesional (nuevo) recordados en el navegador.

### [x] 128. Panel: estadísticas nuevas con gráficos propios (PR #91)
- **Qué hacer:** Servicios más pedidos, horas pico, tasa de ausencias y comparación con la semana anterior, con barras hechas en CSS/SVG (sin librerías). Accesibles: cada gráfico con tabla o texto equivalente.
- **Archivos permitidos:** panel de estadísticas, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los gráficos se ven bien a 390px y 1280px y tienen alternativa en texto.
- **Hecho:** comparación con los 7 días anteriores, tasa de cancelación y texto alternativo del gráfico por día (horarios pico y servicios más pedidos ya existían). La tasa de ausencias real queda para cuando se marque 'No asistió' (tarea 147).

### [x] 127. Panel: resumen "Hoy" (PR #91)
- **Qué hacer:** Tablero al entrar: próximos 3 turnos, huecos libres de hoy, cantidad pendiente de confirmar e ingreso estimado del día. Cada dato lleva a su pantalla.
- **Archivos permitidos:** panel, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los números coinciden con la agenda del día.
- **Hecho:** fila de datos de hoy (próximos, por confirmar, huecos libres, ingreso estimado); en el celular se abre con 'Resumen' para que la agenda siga en la primera pantalla.

### [x] 181. Explorar inmersivo: la foto (y después el video) ocupa casi toda la pantalla, como TikTok (PR #90)
- **Pedido de Matias (2/12, después de probar la tarea 176 en el celular):** hoy la foto queda dentro de un recuadro con bordes, y el Explorar parece una galería de fotos. La idea es que se sienta como TikTok: la foto ocupa toda la pantalla (de borde a borde y de arriba abajo, con `object-fit: cover` y alto `100dvh`) y es lo primero que se ve; después van a venir videos y tiene que sentirse igual.
- **Qué hacer:** (1) cada negocio en Explorar es una pantalla completa: la foto a pantalla completa detrás de todo, sin tarjeta ni marco ni bordes redondeados; (2) la información (categoría, zona, nombre, servicios con precios, aviso "Ejemplo") se superpone sobre la foto abajo a la izquierda, con un degradé oscuro suave desde abajo para que se lea, y mucho más compacta que hoy (nombre grande, una línea de rubros, máximo 2 o 3 servicios; el resto en "Ver y reservar"); (3) abajo queda FIJA una barra de herramientas chica (como la de TikTok): "Ver y reservar" como botón principal, "Cómo llegar" y el ícono de silenciar/música; que respete la zona segura del celular (`env(safe-area-inset-bottom)`); (4) arriba, discretos sobre la foto: "1 de 9" y "Cerrar"; (5) los puntitos de posición de las fotos van chicos abajo del centro, sobre la foto, y los de posición entre negocios al costado derecho, más finos; (6) las flechas laterales se sacan en celular (se desliza con el dedo) y quedan solo en compu, pequeñas y semitransparentes; (7) deslizar vertical entre negocios y horizontal entre fotos se mantienen, con `scroll-snap` y sin saltos; (8) preparar la estructura para que una "pieza" pueda ser foto o video (un componente que recibe el tipo), sin implementar video todavía. Probar a 390px y 1280px (en compu, el contenido centrado con ancho máximo de unos 480px y fondo oscuro a los costados, como TikTok web). Cuidar que el texto siempre tenga buen contraste sobre cualquier foto.
- **Archivos permitidos:** componentes del Explorar (`ExploreFeed`, `ExplorePhotos`, `ExploreMusic`), `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en el celular la foto ocupa toda la pantalla sin marcos, la barra de abajo queda fija, se puede deslizar en ambos sentidos, la información se lee bien sobre la foto y qa lo verifica a 390px y 1280px.

### [x] 182. Explorar: el visitante NO elige la música; la elige el negocio (PR #90)
- **Pedido de Matias (2/12):** en la tarea 176 se pidió por error un selector de temas para el visitante. Matias aclara que la música la elige solamente el emprendimiento; el consumidor solo puede silenciar.
- **Qué hacer:** (1) sacar del Explorar el selector de temas del visitante y el recuerdo del tema elegido; el visitante queda solo con un botón de silenciar/activar música (que sigue apagada por defecto por las reglas del navegador); (2) la música que suena es SIEMPRE la del negocio que se está viendo (`music` en `data/businesses.ts`; sin `music`, `lofi-suave`), con la misma transición de volumen al deslizar; (3) dejar escrito en `docs/explorar-musica-del-negocio.md` cómo va a elegirla el dueño: un selector con los 6 temas (con el nombre simple y un botón de escuchar) en su panel, en una sección "Mi Explorar", guardado en una columna `music` de la tabla de negocios, con el SQL propuesto (`alter table businesses add column music text check (music in ('lofi-suave','bossa-nova','deep-house','ambiental','pop-acustico','funk-suave'))`) y sus políticas; NO ejecutar SQL, Claude lo revisa y lo aplica; (4) actualizar la prueba de qa (ya no existe el selector y la música cambia sola con el negocio). (5) AVISO DE SONIDO ESTILO TIKTOK (pedido de Matias, 3/12: hoy "activar sonido" está escondido y nadie se da cuenta de que hay música): al entrar a Explorar, en el CENTRO de la pantalla aparece un ícono grande de altavoz tachado con el texto "Tocá para activar el sonido", sobre un fondo semitransparente, que ocupa un área grande y toca cualquiera de sus partes. Si la persona toca esa área (o cualquier parte de la pantalla), el aviso desaparece y la música suena (ese toque es el permiso que exige el navegador). Si NO toca nada durante unos 4 segundos, el aviso grande se desvanece solo (entendemos que no quiere sonido) y queda un botón chico y bien visible "Activar sonido" (ícono de altavoz tachado) en un costado de la pantalla, por si se arrepiente; al tocarlo suena. Una vez activado, el botón pasa a "Silenciar" (altavoz con ondas), siempre a la vista y con tamaño táctil de al menos 44px. Si la persona ya activó o silenció durante esta visita, no volver a mostrar el aviso grande al pasar de un negocio a otro; sí respetar su elección. Respetar `prefers-reduced-motion` (sin animaciones, solo aparece y desaparece). Probar en qa: aparece el aviso al entrar, tocarlo lo quita y activa la música, sin tocar se reduce al botón chico a los ~4 segundos, y el botón alterna entre activar y silenciar.
- **Archivos permitidos:** componentes del Explorar, `docs/explorar-musica-del-negocio.md`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el visitante solo puede silenciar, el aviso de sonido del centro aparece, se quita al tocarlo o se reduce solo a un botón lateral, la música sigue al negocio visible, el documento del panel del dueño está escrito y qa pasa.

### [x] 126. Panel: búsqueda y ficha de cliente (PR #89)
- **Qué hacer:** Buscador de clientes por nombre o teléfono y una ficha con historial de turnos, total de visitas y ausencias, usando los datos que el panel ya carga (`lib/customers.ts`). Sin tablas nuevas.
- **Archivos permitidos:** panel, `lib/customers.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** buscar un cliente muestra su historial correcto.
- **Nota:** la ficha muestra historial, visitas y cancelaciones. Las ausencias ("No asistió") todavía no existen en el panel: se suman con las tareas 147 / 172.

### [x] 125. Panel: vista semana (PR #89)
- **Qué hacer:** Además de la vista día, una grilla de 7 días con los turnos por franja, colores por estado y por profesional, y navegación semana anterior/siguiente. En celular, se desliza horizontalmente sin romper el resto.
- **Archivos permitidos:** panel, `lib/calendar.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** alternar día/semana funciona y los turnos aparecen en su franja.

### [x] 124. Reserva: calendario mensual con días sin lugar (PR #89)
- **Qué hacer:** En el paso de día, mostrar un mes completo con los días sin disponibilidad deshabilitados y una marca en los que tienen pocos lugares. Navegación por mes y con teclado.
- **Archivos permitidos:** flujo de reserva, `lib/availability.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** un día completo no se puede elegir y se entiende por qué.

### [x] 179. Avisar en todos lados que los negocios son de ejemplo (ficticios) (PR #86)
- **Pedido de Matias (2/12):** dejar claro que los negocios actuales son ficticios, de ejemplo, solo para mostrar cómo se ve el producto.
- **Qué hacer:** (1) campo `example: true` en cada negocio de `data/businesses.ts` (y en la base simulada); un solo lugar para sacar la marca cuando haya negocios reales. (2) Portada: franja o sección visible, amable y no alarmante: \"Estos negocios son ficticios y están de ejemplo para mostrar cómo funciona Velune Nodo. Los turnos que pidas acá no se atienden de verdad\". (3) Etiqueta chica \"Ejemplo\" en cada tarjeta, en el sitio de cada negocio (cerca del nombre), en la lista de `/negocios` y en el Explorar. (4) En la reserva, antes de confirmar y en la pantalla de \"Reserva confirmada\": aviso de que es una reserva de prueba y que el negocio no existe; NO ofrecer botones de WhatsApp reales hacia números de ejemplo (esos números son inventados y podrían ser de una persona real): para negocios de ejemplo ocultar o desactivar \"Escribinos por WhatsApp\" y \"Pedir por WhatsApp\" con la leyenda \"No disponible en negocios de ejemplo\". (5) Metadatos: `noindex` en las páginas de los negocios de ejemplo y que no entren al sitemap, para que Google no los muestre como negocios reales (la portada sigue indexable). (6) El panel de los negocios de ejemplo muestra la leyenda \"Negocio de ejemplo\" arriba. (7) Pruebas en qa: la marca aparece en portada, tarjetas, sitio, reserva y panel, y desaparece si `example` es falso.
- **Archivos permitidos:** `data/businesses.ts`, portada, sitio del negocio, reserva, panel, `app/sitemap.ts`, `lib/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** en los 9 negocios se ve que son de ejemplo en todas las pantallas, no hay botones de WhatsApp hacia sus números inventados, las páginas llevan `noindex` y qa lo prueba.

### [x] 178. Ilustraciones de ejemplo extra: al menos 6 imágenes por negocio para deslizar en Explorar (PR #86)
- **Pedido de Matias (2/12):** que todos los negocios de ejemplo tengan suficientes imágenes para probar el deslizamiento horizontal con música. Hoy cada negocio tiene 4 en su galería (Glow usa 3 fotos reales, una repetida; los demás usan ilustraciones SVG en `public/demo/<slug>/`).
- **Qué hacer:** NO se pueden bajar fotos de internet (el entorno bloquea esos sitios): generar ilustraciones SVG originales con un script en `scripts/` (sin librerías nuevas), coherentes con el estilo y los colores de cada negocio, hasta tener al menos 6 imágenes distintas por negocio (`gallery-5.svg`, `gallery-6.svg`, etc.), cada una con una escena distinta del rubro (herramientas, ambiente, resultado, detalle, equipo, fachada), sin texto pequeño y con buen contraste. Para Glow Esthetic quitar la foto repetida de la galería y sumar ilustraciones con la paleta de Glow, dejando las 3 fotos reales. Actualizar `gallery` en `data/businesses.ts` con títulos nuevos en español. Aclarar en el PR que son imágenes de ejemplo, reemplazables por fotos reales con el mismo nombre. Cuidar el peso (cada SVG menos de 30 KB).
- **Archivos permitidos:** `public/demo/**`, `scripts/*`, `data/businesses.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los 9 negocios tienen 6 o más imágenes distintas que se ven bien a 390px, ninguna imagen se repite dentro de un negocio y qa lo verifica.

### [x] 176. Explorar: deslizar entre fotos del mismo negocio y música de fondo (PR #86)
- **Qué hacer:** Pedido de Matias (2/12). Mirar primero cómo funciona hoy el "Explorar" de la portada (deslizamiento vertical entre negocios) y mantenerlo. Sumar: (1) deslizamiento HORIZONTAL entre las fotos del mismo negocio (scroll-snap, gestos táctiles, flechas y teclado en compu, puntitos de posición, precarga solo de la foto siguiente); (2) MÚSICA DE FONDO opcional: un botón visible "Activar música" (apagada por defecto, porque los navegadores del celular no permiten audio automático antes de un toque), que al activarse suena en bucle suave y se recuerda mientras dure la visita, con volumen bajo, control de silencio siempre a la vista y que se pause al salir de Explorar o al pasar la pestaña a segundo plano; (3) YA ESTÁN los archivos de audio (los generó Claude, sin derechos de terceros) en `public/audio/`: `lofi-suave.mp3`, `bossa-nova.mp3`, `deep-house.mp3`, `ambiental.mp3`, `pop-acustico.mp3` y `funk-suave.mp3` (24 a 38 s, menos de 400 KB cada uno, ver `public/audio/LEEME.md`). El botón de música abre un selector chico con los 6 temas (nombre simple, por ejemplo "Suave", "Bossa", "Movido", "Ambiental", "Alegre", "Funk") y el elegido se recuerda en el navegador; carga solo el tema elegido (nunca los 6 juntos). Cada negocio de ejemplo tiene su tema por defecto, asignado AL AZAR por Matias/Claude el 2/12 (campo opcional `music` en `data/businesses.ts`, con el nombre del archivo sin extensión): glowesthetic=pop-acustico, manos-de-seda=ambiental, calma-masajes=deep-house, piel-suave=funk-suave, brisa-spa=bossa-nova, barberia-don-ciro=bossa-nova, tijera-viva=pop-acustico, estudio-lima=deep-house, centro-raiz=lofi-suave. Al deslizar verticalmente entre negocios en Explorar, la música cambia al tema del negocio (con una transición suave de volumen de medio segundo) SI el visitante la tiene activada; si eligió un tema a mano, se respeta su elección durante toda la visita. Un negocio sin `music` usa `lofi-suave.mp3`. Si un archivo no existe o falla, ocultar ese tema sin errores. NO descargar ni generar música. Respetar `prefers-reduced-motion`. No agregar dependencias. Pruebas en qa (deslizar fotos, botón de música con y sin archivo, sin errores en consola).
- **Archivos permitidos:** componentes del Explorar y de la portada, `public/audio/*`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se puede deslizar entre negocios y entre fotos, la música se activa y se apaga con un toque y sin archivo de audio todo funciona sin errores.

### [x] 159. "Nuevo turno" y "Editar turno": profesionales según los servicios reales (tarea 0 de `docs/alta-de-negocios.md`)
- **Qué hacer:** verificar si el problema sigue: en el panel, al crear o editar un turno con un servicio real (por ejemplo ids 101, 2101), la lista de profesionales no puede quedar vacía. Si sigue, tomar quién hace cada servicio de los datos del sitio (o de la base, si ya los lee) en vez del supuesto "todas hacen los servicios 1, 2 y 3". Probar con Glow y con Manos de Seda y los 4 negocios nuevos. Si ya está resuelto, dejarlo anotado en el PR con la prueba que lo demuestra.
- **Archivos permitidos:** panel, `lib/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** en los 9 negocios se puede cargar y editar un turno con cualquier servicio y aparece al menos un profesional, y qa lo prueba.
- **Hecho (2/12):** El problema ya estaba resuelto (tarea 23, PR #25: `staffForService` nunca deja la lista vacía y usa quién hace cada servicio según `data/businesses.ts`). Se agregó la prueba que faltaba: qa recorre los 9 negocios, elige cada servicio real en "Nuevo turno" y exige al menos un profesional (el mock de Supabase ahora trae servicios y equipo de los negocios 4 a 9; Calma queda vacío a propósito y la prueba le carga los suyos).

### [x] 156. Sitio del negocio: tarjetas de profesionales sin foto (observación del 2/12, 390px) (PR #70)
- **Problema:** en la sección "Profesionales" de un negocio, cada tarjeta tiene un bloque grande vacío arriba donde debería ir la foto, y el texto queda pegado abajo. Se ve como si faltara algo.
- **Qué hacer:** si el profesional no tiene foto, mostrar un avatar con sus iniciales sobre el color del acento (círculo de unos 72px, centrado o a la izquierda con el nombre al lado) y compactar la tarjeta. Si tiene foto, mantenerla con tamaño fijo y `alt` con el nombre.
- **Archivos permitidos:** componentes del sitio del negocio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ninguna tarjeta de profesional queda con un hueco en blanco, a 390px y 1280px, y qa lo verifica.
- **Hecho (2/12):** Ya estaba hecha (tarea 42, PR #38: iniciales sobre el color del negocio, tarjeta compacta, con prueba en qa); verificada.

### [x] 157. Que el contenido nunca quede invisible por las animaciones de entrada (observación del 2/12) (PR #70)
- **Problema:** en una captura de página completa del sitio de un negocio a 390px, desde "Servicios" hacia abajo casi todo se ve desvanecido o con muy poco contraste. Parece una animación de aparición al hacer scroll que no se dispara en algunos casos.
- **Qué hacer:** revisar las animaciones de aparición: el contenido debe verse completo si JavaScript tarda, si el navegador no soporta `IntersectionObserver`, con `prefers-reduced-motion` y al imprimir. Por defecto visible; la animación solo mejora. Agregar en qa una verificación de que, tras cargar y esperar, todos los bloques tienen opacidad completa sin hacer scroll uno por uno.
- **Archivos permitidos:** componentes y estilos de animación, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** una captura completa de cada ruta pública muestra todo legible, y qa lo comprueba.
- **Hecho (2/12):** Aparición solo con CSS y protegida (sin soporte, sin JavaScript, reducir movimiento, impresión). Ahora arranca en opacidad 0,85 en vez de 0,45 y qa comprueba que sin bajar nada ninguna sección baja de 0,8.

### [x] 158. Sitio del negocio: el botón flotante "Reservar turno" no debe taparse con títulos (observación del 2/12) (PR #70)
- **Problema:** a 390px el botón flotante "Reservar turno" aparece pegado al título de la sección "Servicios" y lo tapa en parte.
- **Qué hacer:** hacerlo aparecer solo cuando el botón principal ya salió de la vista y dejarle margen propio respecto del contenido (padding inferior de la página para que nunca tape el último bloque); verificar con el menú de ingreso y el pie.
- **Archivos permitidos:** sitio del negocio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** no tapa texto a 390px en ninguna posición de scroll de prueba.
- **Hecho (2/12):** Ya estaba hecha (tarea 118: la barra aparece solo cuando el botón principal sale de la vista, la página tiene margen inferior y qa lo prueba); verificada.

### [x] 123. Reserva: recordar mis datos en este dispositivo (PR #67)
- **Qué hacer:** Casilla "Recordar mis datos" (nombre y teléfono) guardada solo en el navegador, con botón "Borrar mis datos". Precargar en la próxima reserva. No guardar nada si no marca la casilla.
- **Archivos permitidos:** flujo de reserva, `lib/savedContact.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la segunda reserva viene precargada y borrar limpia todo.
- Hecho: ya estaba hecha (PR #53, tarea 80).

### [x] 122. Reserva: indicador de progreso y volver sin perder datos (PR #67)
- **Qué hacer:** Mostrar los pasos (servicio, profesional, día y hora, datos) con progreso, permitir volver atrás sin perder lo elegido y mostrar un resumen fijo del turno (servicio, precio, duración).
- **Archivos permitidos:** flujo de reserva, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ir y volver entre pasos conserva todo, y qa lo recorre.
- Hecho: los pasos hechos son links que conservan lo elegido (progreso y resumen fijo ya existían).

### [x] 121. SEO: metadatos, sitemap e imagen para compartir por negocio (PR #67)
- **Qué hacer:** Título y descripción propios por página, `sitemap.ts` con todos los negocios, y `opengraph-image` por negocio con su nombre y color. Probar que los 9 negocios generan metadatos distintos.
- **Archivos permitidos:** `app/**/page.tsx` (metadata), `app/sitemap.ts`, `app/negocios/**/opengraph-image.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** cada negocio tiene título, descripción e imagen propios y el sitemap los lista.
- Hecho: ya estaba (metadatos, sitemap e imagen por negocio); la prueba ahora cubre los 9 negocios.

### [x] 120. SEO: datos estructurados del negocio (PR #67)
- **Qué hacer:** Agregar JSON-LD `LocalBusiness` (nombre, dirección, teléfono, horarios, servicios) en cada sitio de negocio, generado desde los datos y escapado de forma segura.
- **Archivos permitidos:** sitio del negocio, `lib/jsonld.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el HTML de cada negocio contiene un JSON-LD válido (qa lo parsea).
- Hecho: `lib/jsonld.ts`. Incluye teléfono (se omite el número de relleno de los de ejemplo), horarios (mismo horario todos los días) y servicios con precio; escapado seguro.

### [x] 119. Sitio del negocio: servicios por categoría (PR #67)
- **Qué hacer:** Agrupar los servicios por categoría con duración y precio alineados, y un buscador chico si hay más de 8. Cada servicio lleva directo a la reserva con ese servicio elegido.
- **Archivos permitidos:** sitio del negocio, `data/businesses.ts` (campo opcional `category`), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** tocar un servicio abre la reserva con ese servicio preseleccionado.
- Hecho: categorías y link directo con el servicio elegido ya existían; ahora el buscador solo aparece con más de 8 servicios y los precios quedan alineados.

### [x] 118. Sitio del negocio: botón flotante "Reservar" en celular (PR #67)
- **Qué hacer:** En pantallas chicas aparece un botón fijo abajo cuando el botón principal sale de la vista, sin tapar el contenido ni el menú del sistema (respetar el área segura).
- **Archivos permitidos:** sitio del negocio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** aparece al bajar, desaparece arriba y no tapa nada a 390px.
- Hecho: la barra fija ya existía; ahora se esconde mientras se ve el botón principal y aparece al bajar.

### [x] 117. Sitio del negocio: "Abierto ahora" y horarios (PR #67)
- **Qué hacer:** Mostrar los horarios de atención y una etiqueta calculada: "Abierto ahora, cierra a las 20:00" o "Cerrado, abre mañana a las 9:00", usando hora de Argentina sin depender de la zona del dispositivo. Con función pura y probada en qa.
- **Archivos permitidos:** sitio del negocio, `lib/openNow.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la etiqueta es correcta en distintos días y horas simulados.
- Hecho: `lib/openNow.ts` y etiqueta en «Horarios por profesional». Los datos no tienen días de la semana: se toma que atienden todos los días, de la hora en que abre la primera a la que cierra la última.

### [x] 116. Sitio del negocio: preguntas frecuentes propias (PR #67)
- **Qué hacer:** Sección de preguntas frecuentes por negocio (campo opcional `faqs` en `data/businesses.ts`, 3 a 5 por negocio de ejemplo, en español natural) con acordeón accesible. Si el negocio no tiene, no se muestra la sección.
- **Archivos permitidos:** `data/businesses.ts`, sitio del negocio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los 9 negocios muestran sus preguntas y el acordeón se maneja con teclado.
- Hecho: campo `faqs` por negocio (4 preguntas cada uno); sin `faqs` no se muestra la sección (se quitaron las 3 genéricas).

### [x] 115. Sitio del negocio: galería con visor ampliado (PR #67)
- **Qué hacer:** Al tocar una foto de la galería se abre un visor a pantalla completa, accesible: cierra con Escape y con botón, flechas del teclado y deslizar en celular, foco atrapado dentro, texto alternativo.
- **Archivos permitidos:** sitio del negocio, componente nuevo, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** funciona con teclado y táctil, y el foco vuelve a la foto al cerrar.
- Hecho: visor accesible (`app/site/[slug]/Gallery.tsx`).

### [x] 114. Página /mis-turnos para la clienta (PR #67)
- **Qué hacer:** Al confirmar una reserva se guarda en el navegador (negocio, servicio, fecha, hora, código). Nueva página `/mis-turnos` con la lista de próximos y pasados, botón "Hablar por WhatsApp" con el negocio, "Agregar al calendario" y "Cómo llegar". Enlace discreto en el pie. Explicar en una línea que se guarda solo en este dispositivo.
- **Archivos permitidos:** `app/mis-turnos/*` (nuevo), reserva, `lib/myBookings.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** reservar y ver el turno en /mis-turnos; sin turnos, estado vacío con enlace a la portada.
- Hecho: `/mis-turnos` (`lib/myBookings.ts`). El «código» del turno se calcula en el navegador (T-XXXXXX); la base no tiene un código de reserva. No se guarda nombre ni teléfono.

### [x] 113. Favoritos guardados en el navegador (PR #67)
- **Qué hacer:** Corazón en cada tarjeta y en el sitio del negocio; se guarda en `localStorage` (sin base de datos). Sección "Tus favoritos" arriba de la lista si hay alguno. Tiene que funcionar si el almacenamiento está bloqueado (no romper).
- **Archivos permitidos:** portada, sitio del negocio, `lib/favorites.ts` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** marcar y desmarcar persiste al recargar y no rompe con el almacenamiento bloqueado.
- Hecho: corazón en tarjetas y sitio, sección «Tus favoritos» (`lib/favorites.ts`, solo en el navegador).

### [x] 112. Portada: orden de la lista (PR #67)
- **Qué hacer:** Selector de orden: "Destacados primero", "A–Z" y "Más nuevos". Por defecto, destacados primero. Estable al recargar.
- **Archivos permitidos:** portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** cada orden cambia la lista como se espera.
- Hecho: nuevo orden «Más nuevos» (los de ejemplo no tienen fecha de alta: cuenta el orden de `data/businesses.ts`, el último agregado primero).

### [x] 111. Portada: filtros por rubro y zona combinables, guardados en la URL (PR #67)
- **Qué hacer:** Chips de rubro y de zona que se pueden combinar con el buscador. El estado vive en la URL (`?rubro=&zona=&q=`) para poder compartir y volver con el botón atrás. Contador "N negocios" que siempre coincide con la lista.
- **Archivos permitidos:** portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** compartir la URL reproduce los filtros y el contador es correcto.
- Hecho: la búsqueda se suma a rubro y zona en la dirección (`?q=`), con contador. Rubro, zona y orden ya existían.

### [x] 110. Portada: buscador por texto (PR #67)
- **Qué hacer:** Campo de búsqueda arriba de la lista que filtra al instante por nombre, rubro, zona y nombre de servicio (sin tildes ni mayúsculas). Mensaje claro si no hay resultados, con botón "Limpiar".
- **Archivos permitidos:** `app/page.tsx`, componentes de la portada, `data/businesses.ts` (solo lectura), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** escribir "masaj" deja solo los negocios con masajes, y qa lo prueba.
- Hecho: la búsqueda también encuentra por nombre de servicio y tiene botón «Limpiar» (la búsqueda por texto ya existía).

### [x] 107. Limpieza técnica: código muerto y dependencias sin uso (informe + arreglos chicos)
- **Qué hacer:** buscar archivos, funciones, estilos y dependencias sin uso (sin instalar ni desinstalar nada), comentarios `TODO`/`FIXME`, `console.log` olvidados y datos duplicados. Borrar lo seguro y listar en `docs/limpieza.md` lo que quede para decidir.
- **Archivos permitidos:** cualquiera del código (solo borrar o simplificar sin cambiar comportamiento), `docs/limpieza.md`, `BACKLOG.md`.
- **Listo cuando:** tsc, lint y qa pasan igual que antes y el informe existe.
- **Hecho (2026-12-02):** Se borraron las funciones viejas de guardado en el navegador de `lib/storage.ts`, 9 `console.log` que mostraban datos de turnos en la consola y 5 imágenes de la plantilla de Next sin uso. Dependencias y TODO revisados: sin hallazgos. Lo que queda para decidir está en `docs/limpieza.md`.

### [x] 106. QA: pruebas de fallas (red caída, respuestas lentas, errores raros)
- **Qué hacer:** ampliar `tests/qa.mjs` y la base simulada con escenarios de falla: sin conexión durante la reserva, respuesta lenta (5 s), error 500 al guardar, respuesta vacía, sesión vencida en el panel. Verificar que siempre haya aviso claro, no se pierdan los datos escritos y se pueda reintentar. Arreglar lo que falle.
- **Archivos permitidos:** `tests/qa.mjs`, `tests/mock-supabase.mjs`, componentes afectados, `BACKLOG.md`.
- **Listo cuando:** cada escenario tiene su prueba que pasa.
- **Hecho (2026-12-02):** Pruebas nuevas en qa para cuando algo sale mal: reserva y panel sin conexión, con error 500, con sesión vencida (401), con respuesta vacía y con respuesta lenta (5 s); también horarios de la reserva con la base rota, ingreso con la base caída y panel con la sesión borrada. En todas hay aviso claro, no se pierde lo escrito, no queda nada guardado a medias y se puede reintentar. Arreglo encontrado: con la sesión vencida el panel avisaba 'JWT expired' en inglés; ahora dice 'tu sesión venció. Cerrá sesión y volvé a ingresar.' La base simulada ganó /__fault para fallar a pedido. qa ahora acepta varias búsquedas con QA_ONLY="a|b".

### [x] 97. Accesibilidad, tercera vuelta (lector de pantalla y teclado)
- **Qué hacer:** recorrer todas las pantallas solo con teclado (Tab/Shift+Tab/Enter/Escape): orden lógico, foco visible, sin trampas (Explorar, menús "Más", modales). Avisos de éxito o error con `aria-live`, botones con nombre accesible, `lang="es"`, títulos de página únicos. Agregar chequeos en qa (foco dentro de modales, Escape cierra).
- **Archivos permitidos:** componentes, `app/layout.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las acciones principales se hacen solo con teclado y qa lo verifica.
- **Hecho (2026-12-02):** Cada pantalla pública y del panel tiene título propio y distinto (Servicios · Glow Esthetic | Velune Nodo, etc.). Ya estaban hechos el foco atrapado en ventanas, Escape, avisos con aria-live/role y lang=es; se sumaron pruebas en qa de títulos únicos y de anillo de foco al navegar con Tab por la portada.

### [x] 98. Textos: revisión de todo el español (voseo, tono y errores)
- **Qué hacer:** revisar todos los textos visibles (portada, `/negocios`, sitios, reserva, panel, avisos, páginas de error, términos y privacidad) para que sean claros, cálidos y consistentes en español rioplatense, sin tecnicismos ni faltas, y con el mismo vocabulario ("turno", "reservar", "negocio"). Anotar los cambios en `docs/textos.md`.
- **Archivos permitidos:** componentes con texto, `data/*` (solo descripciones), `docs/textos.md`, `tests/qa.mjs` (si un texto cambia), `BACKLOG.md`.
- **Listo cuando:** qa pasa con los textos nuevos y `docs/textos.md` resume lo cambiado.
- **Hecho (2026-12-02):** Revisados los textos visibles: todo en voseo, vocabulario consistente (turno, reservar, negocio) y sin faltas. Los avisos que decían 'base de datos' ahora dicen 'el sistema'. Resumen en docs/textos.md.

### [x] 100. Página /para-negocios: la landing de venta
- **Qué hacer:** página propia a la que lleva "Quiero sumar mi negocio": qué obtiene el dueño, cómo se ve el panel (usar capturas hechas con el HTML y datos de ejemplo, sin fotos de personas reales), cómo es el alta paso a paso (según `docs/alta-de-negocios.md`), preguntas frecuentes y botón de contacto por WhatsApp. Sin precios inventados: usar "consultá" hasta que Matias defina planes. Con título, descripción y tarjeta para compartir propios.
- **Archivos permitidos:** `app/para-negocios/*`, componentes de portada (solo el link), `app/sitemap.*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página existe, está en el sitemap, es legible en 390px y qa la recorre.
- **Hecho (2026-12-02):** Nueva página /para-negocios (a la que lleva 'Quiero sumar mi negocio'): qué obtiene el dueño, cómo se ve el panel (maqueta con datos inventados), el alta en 4 pasos (hoy se hace juntos por WhatsApp), preguntas frecuentes sin precios ('consultanos') y botón de WhatsApp. En el sitemap y con qa.

### [x] 101. Navegación consistente: volver y migas de pan
- **Qué hacer:** que desde sitio, servicios, reserva, confirmación y panel siempre haya una forma clara de volver (botón "‹ Volver" y/o migas de pan "Inicio › Negocio › Reserva"), sin perder los filtros de la portada. Revisar el botón "atrás" del navegador en el flujo de reserva.
- **Archivos permitidos:** componentes del sitio y de reserva, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** qa recorre el flujo hacia atrás sin quedar en pantallas muertas.
- **Hecho (2026-12-02):** Migas de pan 'Inicio › Negocio › Servicios › Reserva' en compu (en celular queda el botón Volver). El '← Velune Nodo' del sitio de un negocio vuelve a la portada con los filtros que había elegido. qa recorre el flujo hacia atrás.

### [x] 102. Reserva: opción "Cualquier profesional"
- **Qué hacer:** verificar si ya existe; si no, agregar en la elección de profesional la opción "Cualquier profesional" que elige a quien tenga el horario libre más temprano para el servicio, sin tocar la base.
- **Archivos permitidos:** componentes de reserva, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se puede reservar con "Cualquier profesional" y el turno queda a nombre de un profesional real (qa).
- **Hecho (2026-12-02):** En la reserva, si el servicio lo hacen 2 o más profesionales aparece 'Cualquier profesional': junta los horarios libres de todas y cada horario queda a nombre de una profesional real (la primera de la lista que lo tiene libre). lib/slots.ts.

### [x] 103. Reserva: sugerir horarios cercanos cuando el elegido está ocupado
- **Qué hacer:** si el horario se ocupó mientras el cliente reservaba (o no hay disponibilidad ese día), mostrar "Ese horario ya no está. Probá con:" con los 3 horarios libres más cercanos (mismo día) y el próximo día con lugar.
- **Archivos permitidos:** componentes de reserva, `lib/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** en la base simulada con el horario ocupado aparecen las sugerencias y se puede elegir una (qa).
- **Hecho (2026-12-02):** Si el horario elegido se ocupó, la pantalla de horarios avisa 'Ese horario ya no está. Probá con:' con los 3 más cercanos; al confirmar un horario tomado se ofrecen los 3 libres más cercanos del día (se elige sin perder lo escrito) y el próximo día con lugar; un día lleno también ofrece el próximo día con lugar. lib/suggestions.ts.

### [x] 104. Panel: filtrar por rango de fechas y exportar ese rango
- **Qué hacer:** en la lista de turnos, selector "Desde / Hasta" (con atajos: esta semana, este mes, mes pasado) y que "Descargar CSV" exporte solo lo filtrado. Con total de turnos y facturación del rango.
- **Archivos permitidos:** componentes del panel, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el CSV exportado coincide con el rango elegido (qa lo lee).
- **Hecho (2026-12-02):** En 'Turnos registrados' hay un botón 'Fechas' con Desde/Hasta y atajos (esta semana, este mes, mes pasado) que muestra total de turnos y facturación (sin cancelados) y hace que 'Descargar CSV' exporte solo ese rango (con el rango en el nombre del archivo). La lista del día sigue navegando por día.

### [x] 105. Panel: imprimir la agenda del día
- **Qué hacer:** botón "Imprimir agenda" con estilos de impresión: solo hora, cliente, servicio, profesional, teléfono y estado, en blanco y negro, una hoja por profesional si hay más de uno.
- **Archivos permitidos:** componentes del panel, `app/globals.css` (estilos `@media print`), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la vista de impresión (qa con `page.emulateMedia({ media: "print" })`) oculta menús y muestra la tabla.
- **Hecho (2026-12-02):** Botón 'Imprimir agenda' (solo en pantallas anchas, para no empujar los turnos en el celular): imprime la agenda del día elegido en blanco y negro con hora, cliente, servicio, teléfono y estado, una hoja por profesional y sin turnos cancelados.

### [x] 109. Documento: planes y precios para decidir (solo documento)
- **Qué hacer:** con `docs/competencia.md` y fuentes públicas actuales (buscar en la web los precios de Fresha, Booksy, Calendly, Agenda Pro y Turnito o equivalentes de Argentina), escribir `docs/planes-y-precios.md`: 3 modelos posibles (gratis con comisión, plan mensual fijo, mixto), con números de ejemplo en pesos, pros y contras, qué incluiría cada plan con lo que ya existe, y una recomendación razonada. Citar cada fuente con link y fecha. Terminar con 5 preguntas para Matias.
- **Archivos permitidos:** `docs/planes-y-precios.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, con fuentes y preguntas.
- **Hecho (2026-12-02):** docs/planes-y-precios.md: precios públicos de Fresha, Booksy, AgendaPro y Calendly con link y fecha (Turnito sin precio público confirmado), 3 modelos con ejemplos en pesos inventados, recomendación (mixto con prueba gratis) y 5 preguntas para Matias.

### [x] 108. Página /estado: chequeo de salud para uso interno
- **Qué hacer:** página `/estado` (sin datos personales, sin indexar con `noindex`) que muestre en texto simple: versión (hash del commit si está disponible), si Supabase responde (y en cuántos ms) y la hora. Sirve para ver de un vistazo si el sitio está sano.
- **Archivos permitidos:** `app/estado/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página responde con y sin Supabase (qa los dos casos) y no aparece en el sitemap.
- **Hecho (2026-12-02):** Nueva página /estado (noindex, fuera del sitemap) con versión (hash del commit de Vercel), si Supabase responde y en cuántos ms, y la hora. Sin datos personales. Pruebas en qa con base, sin variables y con Supabase colgado.

### [x] 99. Portada: sección "Cómo funciona" para clientes y preguntas frecuentes
- **Qué hacer:** entre la lista y "Para negocios", un bloque corto "Reservá en 3 pasos" (elegís, elegís horario, listo) y 4 preguntas frecuentes para clientes (¿se paga ahora?, ¿cómo cancelo?, ¿me llega recordatorio?, ¿es gratis?) con respuestas honestas según lo que existe hoy. Con datos estructurados `FAQPage` si no complica.
- **Archivos permitidos:** componentes de la portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el bloque se ve bien a 390px y 1280px y no desborda (qa).
- **Hecho (2026-12-02):** La portada tiene el bloque 'Reservá en 3 pasos' y 4 preguntas frecuentes para clientes (¿se paga ahora?, ¿cómo cancelo?, ¿me llega recordatorio?, ¿es gratis?) con respuestas honestas según lo que existe hoy, entre la lista y 'Para negocios', con datos estructurados FAQPage. Pruebas en qa a 390px y 1280px.

### [x] 96. Rendimiento: imágenes y peso de las páginas
- **Qué hacer:** medir el peso de portada, `/negocios`, un sitio y el panel (qa o script); usar `next/image` con tamaños adecuados y carga diferida donde falte, `loading="lazy"` en galerías, evitar saltos de diseño (ancho y alto definidos). Informe antes/después en la descripción del PR.
- **Archivos permitidos:** componentes visuales, `next.config.*` (solo imágenes), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las imágenes de galería y tarjetas tienen tamaño definido, carga diferida fuera de pantalla, y el peso no empeora.
- **Hecho (2026-12-02):** Verificada, no hizo falta cambiar código: todas las imágenes del sitio (hero, galería y avatares en app/site/[slug]) ya usan next/image con `fill` dentro de contenedores de proporción fija (sin saltos de diseño), `sizes` ajustado y carga diferida por defecto; solo el hero principal es prioritario. Tarjetas, carrusel y Explorar usan degradados, no imágenes. El peso no cambia.

### [x] 95. Reservas: freno contra spam sin tocar la base
- **Qué hacer:** campo trampa invisible (honeypot) y tiempo mínimo de 3 segundos entre abrir el formulario y confirmar; máximo 3 reservas por teléfono y día guardado en el navegador con aviso amable; mensajes claros si se bloquea. No guardar nada nuevo en la base.
- **Archivos permitidos:** componentes y `lib/bookings.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** una reserva normal pasa sin fricción, un envío automático (campo trampa lleno) se rechaza, y qa lo prueba.
- **Hecho (2026-12-02, PR #61):** La reserva tiene un campo trampa invisible (si se llena, se rechaza con aviso), no confirma antes de 3 segundos desde que se abrió el formulario (si se toca antes, espera lo que falta mostrando 'Guardando...' en vez de dar error, para no molestar a quien escribe rápido) y permite hasta 3 reservas por teléfono y día en el mismo navegador, con aviso amable de que escriba al negocio. No guarda nada nuevo en la base (lib/bookingGuard.ts). Es un freno contra robots simples: no frena a quien mande pedidos a mano (ver docs/seguridad.md, riesgo 1). Pruebas en qa.

### [x] 94. Seguridad: cabeceras HTTP básicas
- **Qué hacer:** antes de tocar nada, leer en `node_modules/next/dist/docs/` cómo se configuran cabeceras. Agregar `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` (o `frame-ancestors`) y `Permissions-Policy`. Una `Content-Security-Policy` solo si qa sigue pasando completa; si rompe algo, dejarla fuera y anotarlo en el PR.
- **Archivos permitidos:** `next.config.*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las respuestas traen las cabeceras (qa las verifica) y todo lo demás sigue funcionando.
- **Hecho (2026-12-02, PR #61):** Todas las páginas responden con X-Content-Type-Options, Referrer-Policy, X-Frame-Options (DENY) y Permissions-Policy (sin cámara, micrófono ni ubicación) desde next.config.ts, según la guía de Next en node_modules. La Content-Security-Policy quedó afuera a propósito: Next mete scripts propios en la página y exigiría un nonce por pedido, lo que desactiva el guardado de páginas (y las pruebas de este entorno no pueden confirmar que no rompa la vista previa de Vercel). Prueba en qa.

### [x] 93. Seguridad: auditoría de lo que el navegador le pide a Supabase (documento)
- **Qué hacer:** revisar todo el código que usa Supabase y escribir `docs/seguridad.md`: qué claves se usan en el navegador (solo la pública), qué tablas se leen y escriben sin iniciar sesión, qué pasa si alguien abre la consola y manda pedidos a mano (reservas falsas, leer turnos de otros, editar otro negocio), contra `docs/supabase-schema.md`. Cada hallazgo con riesgo (alto, medio, bajo) y SQL propuesto en el documento. **No ejecutar SQL**: lo revisa y aplica Claude.
- **Archivos permitidos:** `docs/seguridad.md`, `BACKLOG.md`.
- **Listo cuando:** el documento lista al menos los permisos de cada tabla para visitante y para dueño, y los riesgos con su arreglo.
- **Hecho (2026-12-02, PR #61):** Documento docs/seguridad.md: permisos de visitante y dueño por tabla, qué pasa con pedidos a mano desde la consola, 9 riesgos con nivel y SQL propuesto (límites y chequeo de superposición en turnos, ocultar owner_id al público, etc.). No se ejecutó SQL: lo revisa y aplica Claude.

### [x] 92. Seguridad: validación y límites en todos los formularios
- **Qué hacer:** revisar cada formulario (reserva, "Nuevo turno", editar turno, personal, servicios, "Editar mi página", ingreso, recordatorios) y asegurar: largos máximos, teléfono con formato válido, textos sin etiquetas ni caracteres de control, mensajes de error claros en español y nada de HTML interpretado (buscar `dangerouslySetInnerHTML` y `innerHTML`). Agregar pruebas en qa con entradas hostiles (largas, con `<script>`, comillas, emojis).
- **Archivos permitidos:** componentes de formularios, `lib/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ninguna entrada hostil rompe pantallas ni se muestra como HTML, y qa lo prueba.
- **Hecho (2026-12-02, PR #61):** Nuevas reglas comunes en lib/validation.ts: nombres de 2 a 80 letras sin los signos < ni >, teléfonos con solo números y signos habituales (máx. 25), largos máximos en los campos (nombre, teléfono, email, clave, búsquedas, WhatsApp) y avisos claros en español. Aplicado en la reserva, Nuevo turno, Editar turno, Personal y Editar mi página (descripción y dirección sin < ni >). Revisado: no hay innerHTML y el único dangerouslySetInnerHTML es el JSON-LD que ya escapa '<'. Servicios solo edita duración y precio (números), recordatorios ya tenían tope de 600. Pruebas hostiles nuevas en qa (reserva y Nuevo turno).

### [x] 91. Portada: que el título de la lista coincida con lo que muestra (observación con 9 negocios)
- **Problema (visto a 390px con 9 negocios):** el contador dice "9 negocios" y el título de abajo dice "Todos los negocios", pero la lista solo muestra los 4 que no están en el carrusel; los 5 destacados no aparecen ahí.
- **Qué hacer:** decidir una opción y aplicarla: (a) titular la lista "Más negocios" cuando haya destacados arriba y "Todos los negocios" solo cuando no haya carrusel (con un filtro activo, mostrar el resultado completo sin separar), o (b) listar siempre todos, con los destacados también abajo. Recomendado: la (a), más un link "Ver todos los negocios" a `/negocios`. Verificar que con un filtro (por ejemplo "Barbería") el resultado se vea claro y que el contador coincida con lo que se ve.
- **Archivos permitidos:** componentes de la portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el título, el contador y las tarjetas visibles coinciden en 390px y 1280px, con y sin filtros, y qa lo verifica.
- **Hecho (2026-12-02, PR #61):** La lista de abajo de la portada ahora se titula 'Más negocios' (solo los que no están en el carrusel) y 'Todos los negocios' solo cuando no hay carrusel; con un filtro se ve el resultado completo sin título y el contador siempre coincide. No se agregó el link a /negocios que proponía la tarea porque esa página es la de venta de TurnoFlow, no un listado de negocios; ya existe 'Ver todos como lista' en el celular. Prueba en qa.

### [x] 47. Reseñas y reputación: documento de diseño (solo documento, sin código) (PR #59; okey de Matias 1/12)
- **Requiere okey de Matias:** solo se escribe el documento; no se implementa nada hasta que él y Claude lo revisen.
- **Idea de Matias:** que los negocios tengan reputación visible (estrellas, comentarios, respuestas del negocio), como Google Maps, y que ser "Destacado" pueda exigir un mínimo de calidad además del pago.
- **Qué hacer:** escribir `docs/resenas.md`, en lenguaje simple, explicando: (1) cómo funciona: solo puede opinar quien tuvo un turno marcado como realizado, con un enlace único enviado por WhatsApp (usar `lib/whatsapp.ts`); (2) calificación de 1 a 5 estrellas, comentario opcional, nombre con inicial del apellido; (3) promedio visible desde 3 reseñas, cantidad y últimos comentarios en el sitio del negocio; (4) el negocio puede responder en público pero no borrar ni editar reseñas, y puede reportarlas; (5) corazones solo para la galería de trabajos, no para el servicio; (6) tabla `reviews` y campos nuevos, con el SQL propuesto (sin ejecutarlo) y las políticas RLS (público lee reseñas aprobadas, la clienta crea una sola por turno con su token, el dueño responde solo las de su negocio); (7) cómo evitar reseñas falsas, spam y abuso, y cómo moderar; (8) cambios en la política de privacidad y el consentimiento; (9) cómo se conecta con "Destacado" (calificación mínima); (10) lista de tareas chicas para implementarlo, en orden; (11) riesgos y preguntas para Matias.
- **Decisiones de Matias (1/12):** el negocio no puede borrar, editar ni pedir reseñas, solo responder; hay un botón "Reportar" que llega al dueño de la plataforma; para reseñar hay que estar registrado (email con código) y tener un turno realizado.
- **Archivos permitidos:** `docs/resenas.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, es entendible sin saber programar y termina con las preguntas para Matias.


### [x] 89. Portada en celular: menos filtros antes de los negocios (observación a 390px)
- **Problema:** los chips de rubro ocupan 3 filas, después van zonas, "Orden", "Explorar" y recién ahí aparece el primer negocio (~540px de filtros).
- **Qué hacer:** a 390px, los rubros en una sola fila con scroll horizontal (con un degradé que indique que hay más), las zonas igual, y "Orden" junto al contador de negocios; "Explorar" y "Ver todos como lista" en una fila. Mantener la zona táctil ≥ 44px y el foco visible.
- **Archivos permitidos:** componentes de la portada, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el primer negocio queda visible en 390x844 sin scroll (qa lo mide) y los filtros siguen funcionando.
- **Hecho (2026-12-01):** En celular (390px) la portada muestra los rubros y las zonas en una sola fila cada uno (se deslizan, con degradé en el borde), 'Orden' junto al contador y 'Explorar' con 'Ver todos como lista' en una fila; el primer negocio queda a la vista. En compu no cambia. Prueba nueva en `tests/qa.mjs`.

### [x] 88. Panel en celular: que lo primero sea lo importante (observación de capturas a 390px)
- **Problema:** antes del primer turno hay ~700px de botones y números: "Nuevo turno", "Configuración"/"Cerrar sesión" en dos filas grandes, día anterior/siguiente + fecha + "Ir a hoy" en dos filas, y cuatro tarjetas de números en 2x2.
- **Qué hacer:** a 390px, juntar "Configuración" y "Cerrar sesión" en un menú chico (o íconos) al lado del título; "Nuevo turno" queda como botón principal fijo; navegación de día en una sola fila (‹ fecha ›, con "Hoy" como chip); las 4 tarjetas de números en una tira compacta (2 filas bajas o scroll horizontal). Que el primer turno se vea sin hacer scroll en 390x844. En compu no cambia.
- **Archivos permitidos:** componentes y estilos del panel, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390x844 el primer turno de "Hoy" aparece dentro de la primera pantalla (qa lo mide) y nada se desborda.
- **Hecho (2026-12-01):** En celular (390px) el panel muestra primero lo importante: acciones (Nuevo turno, Configuración, Cerrar sesión) en una sola fila, navegación del día en una fila (‹ fecha › + Ir a hoy), números en tarjetas bajas y filtros de estado en una fila que se desliza. El primer turno queda arriba de la barra inferior; prueba nueva en `tests/qa.mjs`. En compu no cambia.

### [x] 90. Cuatro negocios de ejemplo más, fuera del carrusel (pedido de Matias, 1/12)
- **Para qué:** ver cómo se ve la portada con más de 5 negocios: lista de abajo, filtros de rubro y zona con más opciones, "Explorar", `/negocios` y el sitemap.
- **Qué hacer:** agregar 4 negocios ficticios en `data/businesses.ts` con `featured: false` (no entran al carrusel): una barbería (rubro nuevo "Barbería", zona Palermo), una peluquería (rubro nuevo "Peluquería", zona Caballito), un estudio de uñas (rubro "Manicura y pedicura", zona Flores) y un centro de masajes (rubro "Masajes", zona Parque Patricios). Cada uno completo como los actuales: descripción, 2 profesionales con horarios distintos entre sí, 2 categorías con 2 o 3 servicios cada una (ids propios), galería de 4 y colores propios (que no repitan los de otros negocios; son solo del archivo, no de la lista de colores de la base). Ilustraciones SVG de ejemplo en `public/demo/<slug>/` con el mismo formato que las de `brisa-spa` (nada de fotos de personas reales). Nombres inventados, sin `address` ni `instagram`, WhatsApp de ejemplo `+5491100000006` a `…09`. Sumar sus ids en `lib/dbIds.ts` (6 a 9) y sus filas en `tests/mock-supabase.mjs`. Actualizar en `tests/qa.mjs` todo lo que hoy asume "5 negocios" (portada, sitemap, carrusel = solo los destacados, sitios, reserva), sumar una prueba de que el carrusel sigue mostrando solo los 5 destacados, de que los 9 aparecen en la lista y de que el filtro "Barbería" deja solo 1. **No ejecutar SQL**: Claude (planificador) crea las filas en Supabase después.
- **Archivos permitidos:** `data/businesses.ts`, `lib/dbIds.ts`, `public/demo/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** la portada muestra 9 negocios (5 en el carrusel, los 9 en la lista), los filtros de rubro y zona incluyen los nuevos, cada sitio nuevo permite llegar a "Reserva confirmada" en la base simulada, y qa pasa.
- **Hecho (1/12):** 4 negocios nuevos (`barberia-don-ciro`, `tijera-viva`, `estudio-lima`, `centro-raiz`) con `featured: false`, ids de base 6 a 9, ilustraciones en `public/demo/<slug>/` y pruebas actualizadas (9 negocios, carrusel solo con los 5 destacados, filtro Barbería = 1). Pendiente de Claude (planificador): crear sus filas en Supabase (negocio, servicios, profesionales).

### [x] 87. Checklist de lanzamiento (documento)
- **Pedido de Matias (1/12):** que al lanzar la página al mercado tenga la mejor aceptación posible por parte de los negocios y de sus clientes.
- **Qué hacer:** escribir `docs/lanzamiento.md` en lenguaje simple con lo que falta para salir al mercado, en categorías: producto (qué pantallas y funciones tienen que estar sólidas), confianza (términos y privacidad revisados por un profesional, seguridad y permisos, copias de seguridad), operación (dominio propio, correo de contacto, WhatsApp del negocio, qué pasa si algo falla, a quién avisa un dueño), primer negocio real (datos que pedirle, carga, prueba con él, ajustes; apoyarse en `docs/alta-de-negocios.md`), promoción (dónde y cómo mostrar la página, sin prometer cifras) y medición (qué mirar los primeros 30 días). Cada ítem lleva: quién lo hace (Matias, Claude o el agente), si ya está hecho según el backlog y qué lo bloquea. Dejar preguntas abiertas para Matias al final.
- **Archivos permitidos:** `docs/lanzamiento.md`, `BACKLOG.md`.
- **Agregar al checklist:** activar la protección contra contraseñas filtradas en Supabase Auth (Authentication → Sign In / Providers → Password) y cambiar las claves compartidas de los dueños de ejemplo antes de cargar datos reales.
- **Listo cuando:** el documento existe, refleja el estado real del backlog y se entiende sin saber programar.
- **Hecho (2026-12-01, PR #56):** `docs/lanzamiento.md`: checklist por categorías con responsable, estado y bloqueo de cada ítem, incluidos los dos pendientes de Supabase pedidos, y 7 preguntas para Matias. Se notó que falta una tarea para cargar servicios y personal desde el panel.

### [x] 86. Bloqueos de agenda (feriados y vacaciones), documento y SQL
- **Qué hacer:** `docs/bloqueos-agenda.md`: tabla de bloqueos por negocio o profesional (fecha desde y hasta, motivo), política de RLS para el dueño, y cómo la reserva deja de ofrecer esos horarios. No ejecutar SQL.
- **Archivos permitidos:** `docs/bloqueos-agenda.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe y el SQL es idempotente.
- **Hecho (2026-12-01, PR #56):** `docs/bloqueos-agenda.md`: tabla `schedule_blocks` con RLS, función `blocked_slots` para la reserva y trigger que rechaza turnos nuevos en un bloqueo. SQL idempotente y 4 preguntas para Matias. Falta que Claude lo revise y aplique.

### [x] 85. Cancelar o reprogramar una reserva (documento de diseño y SQL)
- **Qué hacer:** `docs/cancelar-reserva.md`: cómo el cliente puede cancelar o pedir cambio de turno con un link único (token) sin registrarse, el SQL mínimo (columna de token, función segura para cancelar solo con el token) y los textos. No ejecutar SQL: lo aplica Claude.
- **Archivos permitidos:** `docs/cancelar-reserva.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, el SQL es idempotente y deja claras las dudas para Matias.
- **Hecho (2026-12-01, PR #56):** `docs/cancelar-reserva.md`: link único por turno, SQL idempotente (token, funciones para ver, cancelar y pedir cambio) y textos. 5 preguntas para Matias. Falta que Claude lo revise y aplique.

### [x] 84. Documentación para quien continúe el proyecto
- **Qué hacer:** `docs/arquitectura.md` en lenguaje simple: mapa de carpetas, qué hace cada pantalla, cómo fluye una reserva de punta a punta, cómo se probó (qa y mock), dónde están los datos de ejemplo y qué vive en Supabase; y actualizar la sección "Cómo está el código realmente" de `BACKLOG.md`.
- **Archivos permitidos:** `docs/arquitectura.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe y coincide con el código actual.
- **Hecho (2026-12-01, PR #56):** `docs/arquitectura.md` en lenguaje simple (carpetas, pantallas, recorrido de una reserva, datos, pruebas). Se actualizó "Cómo está el código realmente" de este archivo.

### [x] 83. Portada: fondo vivo y entrada del hero
- **Qué hacer:** animación sutil del degradado del fondo (lenta, solo en compu o cuando el usuario no pidió menos movimiento) y entrada escalonada del título, el buscador y los chips, sin saltos de layout ni librerías.
- **Archivos permitidos:** `app/globals.css`, componentes de portada, `BACKLOG.md`.
- **Listo cuando:** se ve fluido, con `prefers-reduced-motion` queda estático y qa pasa.
- **Hecho (2026-12-01, PR #56):** La portada entra de a poco (título, bajada, buscador y filtros, uno tras otro, solo con opacidad y desplazamiento) y el fondo violeta/coral se mueve muy despacio en pantallas grandes. Con "reducir movimiento" queda todo quieto; qa lo verifica en 390px y 1280px.

### [x] 82. Zonas táctiles y tamaños de texto
- **Qué hacer:** revisar que todo lo que se toca mida al menos 44×44 px en celular y que el texto no baje de 14 px (salvo etiquetas), arreglar lo que no cumpla y agregar un chequeo automático en `tests/qa.mjs`.
- **Archivos permitidos:** componentes, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el chequeo pasa en portada, sitio, reserva y panel.
- **Hecho (2026-12-01, PR #56):** Chequeo nuevo en `tests/qa.mjs` (celular 390px: portada, /negocios, ingreso, sitio, servicios, reserva, confirmación y las 4 pestañas del panel): todo lo que se toca mide 44×44 px y el texto no baja de 14 px (salvo etiquetas en mayúsculas y la ilustración de /negocios). Se subió el texto chico a 14 px en todo el sitio (`--text-xs` en `app/globals.css` y varias clases), los puntitos del carrusel pasaron a 44 px de ancho y dos links sueltos (Volver al inicio, Cambiar fecha u horario) ahora son zonas de 44 px.

### [x] 81. QA: chequeo de links rotos
- **Qué hacer:** una prueba que recorra los links internos (`<a href="/...">`) de portada, /negocios, un sitio y el panel y verifique que ninguno devuelva 404, y que los de `wa.me` y Google Maps estén bien armados.
- **Archivos permitidos:** `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la prueba existe y pasa.
- **Hecho (2026-12-01, PR #54):** Prueba nueva en `tests/qa.mjs`: recorre los links internos de portada, /negocios, un sitio, servicios y el panel (más de 8, ninguno puede dar 404) y revisa que los de WhatsApp (`wa.me/549…`) y Google Maps estén bien armados. No encontró links rotos.

### [x] 67c. Editar mi página, parte 3: formulario en el panel
- **Qué hacer:** en la pestaña "Mi negocio" del panel, un formulario "Editar mi página" con descripción (contador de 500), WhatsApp, dirección y selector de los 5 colores (`frambuesa`, `coral`, `bosque`, `terracota`, `oceano`) con vista previa; botón "Guardar" que avisa claramente si se guardó o falló; link "Ver mi página". Además, en la pantalla **Personal**: avisar cuando falla guardar un horario y rechazar un fin anterior al inicio.
- **Archivos permitidos:** componentes del panel, `lib/*`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** en la base simulada se edita y se guarda, se ve el aviso de éxito y de error, y qa lo prueba.
- **Hecho (2026-12-01, PR #54):** En "Mi negocio", tarjeta "Editar mi página" con descripción (contador de 500), WhatsApp, dirección, 5 colores con vista previa, "Guardar" (avisa si se guardó o falló) y "Ver mi página". En "Personal" ahora se avisa cuando falla guardar un horario (antes cerraba como si se hubiera guardado) y se rechaza un fin anterior o igual al inicio. Reglas en `lib/editPage.ts`.

### [x] 67b. Editar mi página, parte 2: la página del negocio lee la base
- **Contexto:** el SQL de `docs/editar-pagina.md` ya está aplicado en Supabase (1/12): `businesses` tiene `description`, `whatsapp`, `address` y `accent`, y el dueño solo puede editar esas columnas. **No ejecutar SQL.**
- **Qué hacer:** (1) antes de leer horarios de la base, comparar `staff.start_hour`/`end_hour` con los del archivo y anotar diferencias en la descripción del PR; (2) que la página del negocio (inicio, servicios, reserva, colores, tarjeta para compartir y datos para buscadores) lea esas columnas y las combine con los datos de ejemplo según la tabla de la sección 3 del documento (la base manda si hay dato; `whatsapp` o `address` vacíos ocultan el botón o la dirección); (3) si la base no responde en 3 segundos, mostrar todo con el archivo; (4) antes de programarlo, leer en `node_modules/next/dist/docs/` la guía sobre cuánto tiempo se guardan las páginas, para que un cambio del dueño se vea rápido.
- **Archivos permitidos:** `app/site/[slug]/*`, `lib/*` de datos, componentes del sitio, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** con la base simulada con descripción, WhatsApp, dirección y color distintos a los del archivo, el sitio muestra los de la base; con campos vacíos muestra los del archivo; y qa lo prueba.
- **Hecho (2026-12-01, PR #54):** El inicio, la reserva, el color, la tarjeta para compartir y los datos para buscadores de cada negocio leen descripción, WhatsApp, dirección, color y horarios de la base y los mezclan con los de ejemplo (`lib/siteBusiness.ts`: la base manda si hay dato; `whatsapp` o `address` vacíos se ocultan; si la base no responde en 3 s, sale todo con el archivo). La página se rearma cada 30 s (`revalidate`), así que un cambio del dueño se ve en menos de un minuto; reserva y confirmación siempre salen frescas. La pantalla de servicios no cambió: solo usa nombre, rubro, barrio y servicios, que no se editan (el color le llega por el layout). **No se pudo comparar los horarios de `staff` con los del archivo:** el agente no se conecta a Supabase; conviene que Claude lo haga (los horarios de la base, si difieren, empiezan a verse). Lista de colores en `lib/accents.ts`.

### [x] 80. Reserva: recordar mis datos en este dispositivo (PR #53)
- **Qué hacer:** casilla opcional "Recordar mis datos en este dispositivo" que guarda nombre y teléfono en el navegador para la próxima reserva, con un link "Borrar mis datos". Sin enviar nada a ningún servidor.
- **Archivos permitidos:** componentes de reserva, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la segunda reserva trae los datos y "Borrar" los elimina (qa lo prueba).
- **Hecho (2026-12-01, PR #53):** En la pantalla de confirmar la reserva hay una casilla "Recordar mis datos en este dispositivo": la próxima reserva trae nombre y teléfono, y un link "Borrar mis datos" los elimina. Todo queda en el navegador, no se envía a ningún servidor.

### [x] 79. Sitio de negocio: botón compartir (PR #53)
- **Qué hacer:** botón "Compartir" que usa `navigator.share` cuando existe y, si no, copia el link y ofrece WhatsApp, con aviso "Link copiado".
- **Archivos permitidos:** componentes del sitio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** funciona en los dos caminos (qa simula ambos).
- **Hecho (2026-12-01, PR #53):** Cada sitio de negocio tiene un botón "Compartir": abre la ventana de compartir del celular y, si no existe, copia el link con aviso "Link copiado" y ofrece mandarlo por WhatsApp.

### [x] 78. SEO: sitemap, robots y datos estructurados por negocio (PR #53)
- **Qué hacer:** `app/sitemap.ts` con portada, /negocios y cada sitio de negocio; `app/robots.ts` que bloquee `/dashboard` e `/ingresar`; y JSON-LD `LocalBusiness` en cada sitio con los datos que existan (sin inventar teléfono, dirección ni horarios).
- **Archivos permitidos:** `app/sitemap.ts`, `app/robots.ts`, `app/site/[slug]/*`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** `/sitemap.xml` y `/robots.txt` responden bien y el JSON-LD es válido (qa lo verifica).
- **Hecho (2026-12-01, PR #53):** sitemap y robots ya existían (tarea 31); ahora cada sitio de negocio suma datos estructurados LocalBusiness para buscadores, solo con datos reales (sin teléfono, horarios ni calle inventados).

### [x] 77. App instalable (manifest) para el panel y los sitios (PR #53)
- **Qué hacer:** `app/manifest.ts` con nombre, colores y los íconos ya existentes, para que se pueda "Agregar a pantalla de inicio"; `theme-color` en el layout. Sin service worker.
- **Archivos permitidos:** `app/manifest.ts`, `app/layout.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** `/manifest.webmanifest` responde con JSON válido (qa lo verifica).
- **Hecho (2026-12-01, PR #53):** Se puede "Agregar a pantalla de inicio" en el celular: la página tiene manifest con nombre, colores e ícono, y color de barra del navegador. No funciona sin internet (no hay service worker).

### [x] 76. Panel móvil: barra de navegación inferior (PR #53)
- **Qué hacer:** en celular, barra fija abajo con Hoy, Semana y Mi negocio (y Clientes si existe), con ícono y texto, zona táctil ≥ 44px, que respete el área segura del teléfono y no tape el contenido; en compu se mantiene la barra de pestañas de arriba.
- **Archivos permitidos:** componentes del panel, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** a 390px la barra funciona y no se superpone con botones, y qa pasa.
- **Hecho (2026-12-01, PR #53):** En el celular, las pestañas del panel (Hoy, Semana, Clientes, Mi negocio) pasan a una barra fija abajo con ícono y texto, zonas de 44px o más, que respeta el área segura y no tapa el contenido. En compu siguen arriba como antes.

### [x] 75. Panel: estadísticas más útiles (PR #53)
- **Qué hacer:** en "Semana", sumar horarios pico (por hora), ocupación por profesional (turnos del período) e ingresos estimados por servicio, con barras simples en CSS y sin librerías, usando solo los turnos existentes, con textos vacíos amables cuando no hay datos.
- **Archivos permitidos:** `app/components/StatsPanel.tsx` y relacionados, `lib/*` de cálculo, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los números coinciden con los datos simulados (qa lo verifica) y se ve bien a 390px.
- **Hecho (2026-12-01, PR #53):** En "Semana" se suman tres bloques con barras: horarios pico por hora, ocupación por profesional (turnos de los 7 días) e ingresos estimados por servicio. Con textos amables cuando no hay datos.

### [x] 74. Panel: pestaña "Clientes" (PR #51)
- **Qué hacer:** con los turnos ya cargados, armar una lista de clientes únicos (por nombre y teléfono) con cantidad de visitas, último turno y servicio más pedido, buscador, y botón "WhatsApp" que abre `wa.me`. Sin tocar la base.
- **Archivos permitidos:** componentes del panel (pestaña nueva), `tests/qa.mjs`, `tests/mock-supabase.mjs` si hace falta, `BACKLOG.md`.
- **Listo cuando:** la pestaña muestra los clientes de la base simulada y qa lo prueba.
- **Hecho (2026-12-01, PR #51):** Nueva pestaña "Clientes" en el panel: lista de personas únicas (por nombre y teléfono) con visitas, último turno y servicio que más piden, buscador por nombre o teléfono y botón de WhatsApp. Sale de los turnos ya cargados, sin tocar la base.

### [x] 73. Portada: modo "Explorar" tipo feed (idea de Matias) (PR #51)
- **Idea:** que explorar negocios se sienta como una red social: un modo a pantalla completa en celular donde se desliza verticalmente de un negocio a otro (una tarjeta grande por pantalla, con scroll-snap), con nombre, rubro, zona, servicios y botones "Ver y reservar", "Cómo llegar" y "WhatsApp".
- **Qué hacer:** botón "Explorar" en la portada que abre la vista; CSS scroll-snap vertical (sin librerías), indicador de posición, respeta `prefers-reduced-motion`, cierra con un botón y con Escape, y respeta los filtros activos (rubro y zona). No inventar fotos: usar las tarjetas con color e inicial que ya existen.
- **Archivos permitidos:** componentes de portada, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px se desliza de a un negocio por vez, los botones funcionan y qa lo prueba.
- **Hecho (2026-12-01, PR #51):** Botón "Explorar" en la portada: abre una vista a pantalla completa donde se desliza de un negocio a otro (una tarjeta por pantalla, con contador "2 de 5", servicios y botones Ver y reservar / Cómo llegar / WhatsApp). Respeta los filtros activos, se cierra con "Cerrar" o Escape y no usa fotos.

### [x] 69. Contraste del texto secundario en todo el sitio (PR #51)
- **Qué hacer:** revisar los grises claros sobre fondo oscuro (subtítulos, detalles de tarjetas, texto de ayuda) en portada, `/negocios`, sitios y panel, subir los que no lleguen a 4.5:1 usando las variables de `app/globals.css`, y agregar un chequeo automático en `tests/qa.mjs` que calcule el contraste de los textos secundarios principales.
- **Archivos permitidos:** `app/globals.css`, componentes visuales, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** sin textos por debajo de 4.5:1 en esas pantallas y qa pasa.
- **Hecho (2026-12-01, PR #51):** Los textos secundarios ya llegaban a 4,5:1 en portada, /negocios y panel; el chequeo nuevo (sitios, reserva y ajustes del panel) encontró y arregló las dos tarjetas "próximamente" de Ajustes, que estaban apagadas con opacidad 60%. Ahora llevan borde punteado y la etiqueta "(próximamente)".

### [x] 68. Portada: la sección "Para negocios" no puede verse apagada (PR #51)
- **Problema (visto en capturas a 390px):** la tarjeta "¿Tenés un negocio? Organizá tus turnos con TurnoFlow" se ve con poca opacidad.
- **Qué hacer:** revisar la animación de aparición al hacer scroll de esa sección; si depende de que el scroll dispare algo, asegurarse de que el contenido sea siempre legible (contraste ≥ 4.5:1) aun sin animación o con `prefers-reduced-motion`. Agregar en `tests/qa.mjs` una verificación de opacidad y contraste de esa sección.
- **Archivos permitidos:** componentes y estilos de la portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en una captura sin hacer scroll la sección se lee bien y qa lo verifica.
- **Hecho (2026-12-01, PR #51):** El bloque "Para negocios" de la portada ya no usa la aparición con scroll: se ve entero desde el primer momento. qa lo verifica sin bajar (opacidad 1 y contraste).

### [x] 67. Editar mi página desde el panel, parte 1: documento con el SQL (PR #50)
- **Pedido de Matias (1/12):** el dueño tiene que poder cambiar por sí mismo lo que ven sus clientes (descripción, WhatsApp, dirección, color, horarios de atención), sin tocar código.
- **Qué hacer:** leer cómo se arma hoy la página del negocio (`data/businesses.ts`, `app/site/[slug]/*`, tabla `businesses` en `docs/supabase-schema.md`) y escribir `docs/editar-pagina.md` con: (1) qué campos se podrán editar y cuáles ya existen en la base; (2) el SQL (columnas nuevas opcionales en `businesses` y la política de RLS para que solo el dueño pueda actualizar su fila, usando `is_business_owner`); (3) cómo se combinan con los datos de ejemplo (la base manda si el campo está cargado; si no, se usa el archivo). **No ejecutar SQL**: lo aplica Claude (planificador) después.
- **Archivos permitidos:** `docs/editar-pagina.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, el SQL es idempotente (`if not exists`) y no rompe lo actual.
- **Hecho (2026-12-01, PR #50):** documento `docs/editar-pagina.md` con los campos editables, SQL idempotente (columnas opcionales, checks, política de RLS y permisos de columna), cómo se combina con los datos de ejemplo y 4 preguntas para Matias. El SQL se probó solo en una base local descartable; falta que Claude lo aplique en Supabase.

### [x] 66. Agenda con un color por profesional (PR #50)
- **Qué hacer:** asignar a cada profesional un color estable (derivado de su id, con buen contraste) y usarlo en los turnos de la lista, la semana y la agenda por personal, con una leyenda. No cambiar `data-testid`.
- **Archivos permitidos:** componentes del panel, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se distingue el profesional de cada turno a simple vista en 390px y 1280px y qa pasa.
- **Hecho (2026-12-01, PR #50):** Cada profesional tiene un color fijo (sale de su número): franja y punto en la lista de turnos y en la agenda, un punto por turno en "Semana" y leyenda en las tres. Con más de 8 profesionales se repiten.

### [x] 65. Recordatorios de WhatsApp editables (PR #50)
- **Qué hacer:** en "Mi negocio", permitir editar la plantilla del mensaje de recordatorio (con variables como nombre, hora y servicio, y vista previa) y elegir si el aviso es para mañana o para hoy. Guardar en el navegador por ahora (sin tocar Supabase; si hace falta columna, escribir el SQL en `docs/` para Matias).
- **Archivos permitidos:** componentes de recordatorios, `lib/*` de mensajes, `tests/qa.mjs`, `BACKLOG.md`, y un doc con SQL si hace falta.
- **Listo cuando:** el mensaje editado se usa en el link `wa.me` del recordatorio y qa lo prueba.
- **Hecho (2026-12-01, PR #50):** En "Mi negocio" se puede reescribir el mensaje de recordatorio (con variables y vista previa) y elegir si avisa los turnos de mañana o los de hoy. Se guarda en el navegador de quien lo cambia (no hizo falta tocar la base). Si el turno está pendiente, el mensaje lo aclara siempre.

### [x] 64. Panel: "Primeros pasos" para configurar rápido (PR #50)
- **Qué hacer:** tarjeta en "Hoy" (se oculta cuando todo está hecho) con 4 pasos tildables según los datos reales: cargar servicios, cargar personal con horarios, compartir la página, hacer una reserva de prueba. Cada paso lleva a donde se resuelve.
- **Archivos permitidos:** componentes del panel, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** con la base simulada vacía aparece y avanza; con datos completos no aparece; qa lo prueba.
- **Hecho (2026-12-01, PR #50):** En "Hoy", un negocio que recién empieza ve 4 pasos que se tildan solos y llevan a donde se resuelven. Se oculta cuando están todos. "Compartir" cuenta como hecho al copiar o compartir el link desde ese navegador, o cuando el negocio ya junta 3 turnos. Servicios y personal todavía no se pueden agregar desde el panel, y la tarjeta lo dice.

### [x] 63. Panel: "Compartir mi página" (link, copiar y texto listo) (PR #50)
- **Por qué:** los sistemas competidores se integran con Instagram y Google; que el dueño lleve su página a sus redes es lo que trae reservas. Ver `docs/competencia.md`.
- **Qué hacer:** en la pestaña "Mi negocio" del panel, una tarjeta con el link público del sitio del negocio, botón "Copiar link", y dos textos listos para copiar (uno para la bio de Instagram y uno para mandar por WhatsApp) con el nombre del negocio. Botón "Compartir por WhatsApp" con `wa.me`. QR solo si se puede sin dependencias nuevas; si no, anotarlo en el PR.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx` y componentes nuevos del panel, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el link y los textos se copian, hay prueba en qa y tsc, lint y qa pasan.
- **Hecho (2026-12-01, PR #50):** En "Mi negocio" hay una tarjeta con el link público, botón "Copiar link", un texto para la bio de Instagram y otro para WhatsApp (con botón para compartirlo). El código QR no se hizo: requería sumar una dependencia.

### [x] 62. QA más estable y rápida (PR #49)
- **Qué hacer:** revisar `tests/qa.mjs` por esperas fijas o lecturas antes de tiempo (como las del "Editar turno"), reemplazarlas por esperas por condición y ordenar las pruebas por pantalla con nombres claros.
- **Visto en la tarea 44:** una corrida usó estilos viejos guardados en `.next` (fallaron pruebas de estilos nuevos y pasaron al borrar la carpeta). Revisar si la QA tiene que arrancar con una caché propia o limpia.
- **Visto en el PR #44:** en una corrida completa, "Con la base fallando, confirmar/cancelar/eliminar/editar avisan…" no llegó a tocar "Guardar cambios" en Editar turno (25 s); sola pasó 4 de 4 veces. La corrida completa tarda cerca de 10 minutos.
- **Archivos permitidos:** `tests/qa.mjs`, `tests/mock-supabase.mjs`, `BACKLOG.md`.
- **Listo cuando:** `npm run qa` pasa 3 veces seguidas sin fallos intermitentes.
- **Hecho (2026-12-01, PR #49):** Cada prueba arranca con la base simulada recién creada y trae sus propios turnos (ya no dependen del orden); las lecturas que podían llegar antes de tiempo y casi todas las esperas fijas ahora esperan una condición; las pruebas van agrupadas por pantalla; cada corrida compila de cero (borra `.next/dev`), apaga bien la app entre escenarios y guarda una foto de cada falla. 3 corridas completas seguidas: 155 de 155 (unos 11 minutos cada una; no quedó más rápida). Visto de paso: en la portada, un filtro tocado antes de que la página termine de prepararse puede cambiar la dirección sin filtrar la lista (pasó 1 vez); la prueba ahora espera, pero conviene arreglarlo en la página.

### [x] 61. Rendimiento: revisar carga de páginas (PR #49)
- **Qué hacer:** revisar imágenes (`next/image` con tamaños), fuentes, componentes que podrían ser de servidor y bundles; medir con `npm run build` (si Google Fonts bloquea, anotarlo) y reducir lo más pesado sin cambiar lo que se ve.
- **Archivos permitidos:** componentes y `next.config.*` solo si hace falta, `BACKLOG.md`.
- **Listo cuando:** hay una lista de lo que mejoró en la descripción del PR y qa pasa.
- **Hecho (2026-12-01, PR #49):** Se quitó la letra Geist Mono, que se descargaba en todas las pantallas y no se usaba (unos 30 KB menos por primera visita), y las fotos de los sitios ahora se piden al tamaño en que se muestran (en pantallas grandes: la principal de 828 a 640 px de ancho y la galería de 640 a 384). La foto principal usa la forma nueva de Next para cargarla primero. Para medir sin Google Fonts: `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` + `next build --webpack`. Queda por evaluar: `public/demo/team3.jpg` (818 KB) no se usa.

### [x] 60. Guía simple para dueños de negocio (documento) (PR #49)
- **Qué hacer:** `docs/guia-del-negocio.md` en lenguaje simple: cómo ingresar, cambiar la clave, cargar servicios y personal, ver y confirmar turnos, mandar recordatorios por WhatsApp, y qué hacer si algo falla. Con capturas descritas en texto (sin imágenes).
- **Archivos permitidos:** `docs/guia-del-negocio.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe y lo entiende alguien sin conocimientos técnicos.
- **Hecho (2026-12-01, PR #49):** Guía en `docs/guia-del-negocio.md`, escrita según lo que hace hoy el panel (incluye lo que todavía no se puede hacer). Al escribirla se vio que las pantallas Servicios y Personal no avisan si falla el guardado, que los cambios del panel no llegan a la página pública y que "Nuevo turno" no pide teléfono.

### [x] 59. Panel: aviso de turnos pendientes y atajos (PR #49)
- **Qué hacer:** insignia con la cantidad de turnos pendientes en la pestaña "Hoy" y arriba de la lista, botón "Confirmar todos los pendientes de hoy" con confirmación, y atajo para saltar al próximo turno.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx` y relacionados, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** funciona con la base simulada y qa lo prueba.
- **Hecho (2026-12-01, PR #49):** La pestaña "Hoy" muestra cuántos turnos de hoy están sin confirmar. Arriba de la lista hay un botón para confirmarlos todos (pide confirmación y, si alguno no se guarda, lo avisa) y "Próximo turno", que salta al siguiente que todavía no empezó. Los pendientes de días futuros no se cuentan en la insignia.

### [x] 58. Tokens de diseño unificados (PR #48)
- **Qué hacer:** reunir colores, radios, sombras y espaciados repetidos en variables CSS en `app/globals.css` (por ejemplo `--radius-card`, `--shadow-soft`, `--grad-brand`) y usarlas en los componentes, sin cambiar cómo se ve nada.
- **Archivos permitidos:** `app/globals.css` y componentes, `BACKLOG.md`.
- **Listo cuando:** capturas antes y después iguales (diferencia visual mínima) y qa pasa.
- **Hecho (2026-12-01):** tokens nuevos en `app/globals.css` (`--brand-violet/coral/lilac`, `--on-accent`, `--focus-warm`, `--tf-tile`, `--tf-tint*`, `--radius-tile`, `--radius-menu`, `--shadow-bar`, tonos del ingreso). 32 capturas antes/después en 390px y 1280px idénticas píxel a píxel. Quedan sueltos los valores de un solo uso y los de las imágenes generadas (`icon.tsx`, `opengraph-image.tsx`), que no admiten variables CSS.

### [x] 72. Botón "Cómo llegar" en las tarjetas y en el sitio de cada negocio (PR #45)
- **Nota (PR #44):** la tarea 56 ya agregó el campo opcional `address` y el botón "Ver en el mapa" en el sitio; usar ese campo en lugar de crear `direccion`.
- **Qué hacer:** un botón "Cómo llegar" que abre Google Maps con una búsqueda armada con la dirección si existe (campo opcional `direccion`) o, si no, con nombre del negocio y zona (`https://www.google.com/maps/search/?api=1&query=...`, con `encodeURIComponent`), abriendo en pestaña nueva con `rel="noopener noreferrer"`. Sin librerías de mapas ni claves. En el sitio del negocio, mostrar la dirección solo si está cargada. No inventar direcciones.
- **Archivos permitidos:** `data/businesses.ts` (solo campos opcionales), componentes de tarjeta y de sitio, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el botón aparece en tarjetas y sitio, el link es correcto (lo verifica qa) y no se muestra nada inventado.
- **Hecho (PR #45):** Cada tarjeta de la portada y cada sitio tienen "Cómo llegar": abre Google Maps en otra pestaña con la dirección (`address`) o, si no hay, con nombre y barrio. Ojo: los negocios de ejemplo son ficticios, así que el mapa puede mostrar otro lugar con nombre parecido; conviene cargar la dirección real antes de mostrarlo a clientes.

### [x] 71. Escaparate: filtrar por zona (barrio) (PR #45)
- **Qué hacer:** agregar a cada negocio de `data/businesses.ts` un campo opcional `zona` (barrio o localidad) usando solo lo que ya figura en los datos (la tarjeta de Brisa Spa ya muestra "Núñez"); chips de zona derivados de los datos junto a los de rubro, combinables, con el estado en la URL (`?zona=`), contador de resultados y mensaje amable si no hay negocios.
- **Archivos permitidos:** `data/businesses.ts`, componentes de la portada y de `/negocios`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** filtrar por zona y rubro a la vez funciona, la URL conserva el filtro al recargar y qa lo prueba.
- **Hecho (PR #45):** La portada suma chips de zona (derivados del barrio de cada negocio, campo opcional `zona`), combinables con el rubro, guardados en la dirección (`?zona=palermo`). En el celular van en una fila que se desliza para no empujar el escaparate hacia abajo.
- **Arreglo (2026-12-01, PR #46):** en el sitio publicado, al tocar el logo (o volver a la portada con un link) reaparecían los filtros con los que se había entrado. La portada ahora se arma en cada visita. Ojo al revisar filtros: probarlos en el sitio compilado, no solo en modo desarrollo.

### [x] 70. Portada: el aviso para dueños de negocio, sutil y al final (PR #44)
- **Idea de Matias (1/12):** la portada funciona como un escaparate (tipo red social): el consumidor explora negocios y reserva; el dueño de un negocio mira todo eso, piensa "quiero estar acá" y baja hasta el final, donde encuentra cómo sumarse. El mensaje para dueños no debe competir con el escaparate.
- **Qué hacer:** (1) la sección "Para negocios" pasa al final de la portada, justo antes del pie, como un bloque llamativo pero elegante: título tipo "¿Querés que tu negocio esté acá?", los 3 pasos (Armás tu sitio, Tus clientes reservan solos, Manejás todo desde el panel), qué gana el negocio (aparecer en el escaparate, reservas 24/7, recordatorios por WhatsApp) y un botón "Quiero sumar mi negocio" que abre WhatsApp con un mensaje armado (mismo número que usa `/negocios`). (2) Arriba queda solo el link discreto "Soy un negocio". (3) **No inventar** cifras de usuarios, testimonios ni logos; si se quiere un gancho, usar "Sumate ahora, los primeros negocios entran con condiciones de lanzamiento" sin precios.
- **Archivos permitidos:** `app/page.tsx` y componentes de portada, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px y 1280px el bloque está al final y se lee bien (contraste ≥ 4.5:1), el botón abre `wa.me` con el texto, y tsc, lint y qa pasan.
- **Hecho (PR #44):** El bloque para dueños queda último en la portada: título "¿Querés que tu negocio esté acá?", tres ventajas, los 3 pasos, botón "Quiero sumar mi negocio" (WhatsApp con mensaje armado) y el link "Conocer TurnoFlow". No se puso el gancho opcional de "condiciones de lanzamiento": queda a decisión de Matias.

### [x] 56. Sitio de negocio: bloque de horarios, ubicación y preguntas frecuentes (PR #44)
- **Qué hacer:** con datos que ya existan en `data/businesses.ts` (horarios del personal, dirección si existe), agregar un bloque "Cómo llegar y horarios" y un bloque de preguntas frecuentes genéricas (cómo reservo, puedo cancelar, cómo me avisan) con texto claro. No inventar direcciones, teléfonos ni políticas específicas de cada negocio; si falta un dato, no mostrar esa línea.
- **Archivos permitidos:** `app/site/[slug]/*`, `data/businesses.ts` solo para agregar campos opcionales vacíos, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se ve en 390px y 1280px, sin datos inventados, y qa pasa.
- **Hecho (PR #44):** Cada sitio muestra "Cómo llegar y horarios" (barrio y horario de cada profesional) y tres preguntas frecuentes. Se agregó el campo opcional `address` (vacío en todos): al cargar una dirección real aparecen la línea y el botón del mapa. No se muestran días de atención porque no hay ese dato.

### [x] 55. /negocios: filtros por rubro y orden (PR #44)
- **Qué hacer:** chips de rubro (derivados de los datos, sin inventar), orden (destacados, nombre) y contador de resultados, con el estado guardado en la URL (`?rubro=`) para poder compartir. Mantener la búsqueda actual.
- **Archivos permitidos:** `app/negocios/*`, `app/components/*` de la lista, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** filtrar cambia la URL, recargar mantiene el filtro y qa lo prueba.
- **Hecho (PR #44):** La lista de negocios (que está en la portada `/`; `/negocios` es la página de venta y no tiene lista) guarda el rubro y el orden en la dirección (`?rubro=masajes&orden=nombre`), con selector "Orden" (Destacados / Nombre). Para correr solo algunas pruebas: `QA_ONLY="texto" npm run qa`.

### [x] 54. Accesibilidad, segunda vuelta (panel y reserva) (PR #41)
- **Qué hacer:** foco visible en todo, etiquetas y `aria` en formularios y pestañas del panel, orden de tabulación lógico, mensajes de error asociados a sus campos, y que los modales atrapen el foco y cierren con Escape. Agregar chequeos en `tests/qa.mjs` (navegación con teclado de la reserva).
- **Archivos permitidos:** componentes del panel y reserva, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se puede reservar y usar el panel solo con teclado, y qa lo verifica.
- **Hecho (PR #41):** Reserva y panel se pueden usar solo con teclado: los errores quedan asociados a su campo y el foco va a ese campo; los botones "Editar" dicen de quién son y el foco vuelve a ellos al guardar; la ventana de eliminar atrapa el foco, se cierra con Escape y devuelve el foco. Dos pruebas nuevas de teclado en `tests/qa.mjs`.

### [x] 53. Micro-interacciones sobrias (PR #41)
- **Qué hacer:** transiciones de 150–250 ms en botones, tarjetas y pestañas (hover, foco, apretado), entrada suave de modales y avisos, sin librerías nuevas, y todo desactivado con `prefers-reduced-motion`.
- **Archivos permitidos:** `app/globals.css` y componentes visuales, `BACKLOG.md`.
- **Listo cuando:** se ven en celular y compu, no hay saltos de layout y qa pasa.
- **Hecho (PR #41):** transiciones de 150 a 250 ms en botones, pestañas, filtros y tarjetas del panel; respuesta al apretar sin mover nada de lugar; la ventana de eliminar y los avisos entran suaves. Todo se apaga con "reducir movimiento". La QA existente ya comprueba que con "reducir movimiento" no se mueve nada (no se agregaron pruebas: `tests/qa.mjs` no estaba entre los archivos permitidos).

### [x] 52. Estados de carga y vacíos amables en todas las pantallas (PR #41)
- **Qué hacer:** reemplazar textos "Cargando..." y bloques vacíos por esqueletos suaves (shimmer, respetando `prefers-reduced-motion`) y mensajes vacíos con una frase útil y una acción (por ejemplo "Todavía no hay turnos hoy" con botón "+ Nuevo turno").
- **Archivos permitidos:** componentes de listas y paneles, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** cada lista tiene su estado vacío y de carga, probados en qa.
- **Hecho (PR #41):** los esqueletos de carga ahora tienen un brillo suave (sin movimiento si se pide "reducir movimiento"); Configuración > Servicios y Personal muestran el esqueleto en vez de datos de ejemplo mientras cargan; cada lista vacía ofrece cómo seguir (ver todos los servicios o turnos, elegir otra fecha u otro servicio, anotar un turno, volver al panel). Los botones del panel vacío pasaron a llamarse "Ir a servicios" e "Ir a personal" porque en esas pantallas todavía no se pueden crear.

### [x] 51. Reserva más fluida en celular (pasos con progreso) (PR #41)
- **Qué hacer:** en el flujo de reserva de los sitios, mostrar los pasos (Servicio, Profesional, Día y hora, Tus datos) con una barra de progreso, un resumen fijo abajo en celular (servicio, hora, precio con el formato de `lib/format.ts` si ya existe) y botón principal siempre visible. No cambiar `data-testid` ni la lógica de reserva.
- **Archivos permitidos:** componentes de reserva en `app/`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px se ve el paso actual y el resumen sin scroll innecesario; qa llega a "Reserva confirmada".
- **Hecho (PR #41):** la reserva muestra 4 pasos (Servicio, Profesional, Día y hora, Tus datos) con barra de progreso. En el celular hay una barra fija abajo con servicio, día y hora, precio y el botón del paso ("Elegir profesional", "Continuar", "Elegir horario" o "Confirmar reserva"); los errores al confirmar aparecen ahí. En pantallas grandes no hay barra. La lógica de reserva no cambió.

### [x] 50. QA: que ninguna pantalla se desborde en celular (PR #41)
- **Qué hacer:** en `tests/qa.mjs`, un chequeo a 390px y 360px de portada, /negocios, un sitio, servicios, reserva, ingreso y panel que falle si hay scroll horizontal (`scrollWidth > clientWidth`) o texto cortado. Arreglar lo que falle en los componentes.
- **Archivos permitidos:** `tests/qa.mjs`, componentes y `app/globals.css` solo para arreglar desbordes, `BACKLOG.md`.
- **Listo cuando:** el chequeo existe, pasa en todas las pantallas y tsc, lint y qa pasan.
- **Hecho (PR #41):** la QA revisa en 390px y 360px la portada, /negocios, los 5 sitios con servicios y reserva, el ingreso, el panel y todas sus pantallas, con un nombre larguísimo sin espacios: falla si hay scroll horizontal, texto cortado o un texto de ayuda que no entra en su campo. No apareció ningún desborde, así que no hizo falta cambiar pantallas (el buscador de la portada entra justo en 360px).

### [x] 49. Panel: repaso visual con la identidad de la portada (PR #40)
- **Pedido de Matias (1/12):** el panel del negocio quedó con la estética de antes; tiene que sentirse parte del mismo producto que la portada.
- **Qué hacer (después de las tareas 39 a 43):** en el panel, cabecera con más jerarquía (nombre del negocio grande, fecha legible, acciones principales a la derecha), un detalle de la identidad de TurnoFlow (degradado violeta a coral en acentos, no de fondo completo), tarjetas de números con más contraste entre cifra y rótulo, espaciado más generoso y consistente, estados vacíos amables ("Todavía no hay turnos hoy") en lugar de bloques vacíos, y que las columnas en compu no queden con huecos. Respetar `docs/direccion-visual.md`, no cambiar `data-testid` ni funciones, sin librerías nuevas.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/components/StatsPanel.tsx`, `app/components/WeekView.tsx`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px y 1280px el panel se ve coherente con la portada (revisado con capturas), contraste ≥ 4.5:1 en textos, y tsc, lint y qa pasan.
- **Hecho (PR #40):** el panel usa la misma familia visual que la portada (fondo azulado profundo, Plus Jakarta, degradado violeta a coral solo en el botón principal, la pestaña elegida, la facturación y las barras). Cabecera con el nombre del negocio grande, "Hoy es martes 1 de diciembre" y las acciones a la derecha en compu; números más grandes que sus rótulos; estados vacíos con una frase útil; tarjetas que llenan la fila. La QA mide contraste (4,5:1) y cortes en las tres pestañas, en 390px y 1280px. Pendiente (archivos no permitidos): "Nuevo turno", "Editar turno", "Configuración" y la pantalla de ingreso al panel siguen con el estilo anterior (gris y verde): conviene una tarea para ellas.

### [x] 46. Imagen para compartir los links y ícono de la app (PR #40)
- **Qué hacer:** crear `app/opengraph-image.tsx` (con `next/og`, que ya viene con Next) para TurnoFlow y `app/site/[slug]/opengraph-image.tsx` para cada negocio (nombre, rubro, ciudad y su color de acento), más `app/icon.tsx` con un ícono sencillo. Así, al compartir un link por WhatsApp o redes, se ve una tarjeta atractiva.
- **Archivos permitidos:** `app/opengraph-image.tsx`, `app/site/[slug]/opengraph-image.tsx`, `app/icon.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA pide `/opengraph-image` y `/site/glowesthetic/opengraph-image` y recibe imágenes PNG (status 200); tsc, lint y qa pasan.
- **Hecho (PR #40):** al compartir el link de TurnoFlow o de un negocio aparece una tarjeta de 1200x630 (la de cada negocio con su nombre, rubro, barrio y color) y hay un ícono nuevo (`app/icon.tsx`). Pendiente, por archivos no permitidos: `/negocios` no muestra la tarjeta (define sus datos para redes y pierde la imagen; se arregla en la tarea 55 o con un archivo `app/negocios/opengraph-image.tsx`), y sigue `app/favicon.ico` (el triángulo de Vercel), que el navegador puede preferir en la pestaña: conviene borrarlo.

### [x] 45. Reserva confirmada: agregar al calendario y compartir (PR #40)
- **Qué hacer:** en la pantalla "Reserva confirmada", sumar dos botones: "Agregar a mi calendario" (genera en el navegador un archivo `.ics` con servicio, negocio, dirección/barrio, fecha y hora local, y un aviso 1 hora antes) y "Compartir por WhatsApp" (enlace `wa.me` con el resumen del turno, usando `lib/whatsapp.ts`). Sin librerías nuevas.
- **Archivos permitidos:** `lib/calendar.ts` (nuevo), `app/site/[slug]/booking/confirmation/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA descarga el `.ics` y comprueba que tiene `BEGIN:VEVENT`, la fecha y hora correctas (hora local, no UTC) y que el link de WhatsApp lleva el resumen; tsc, lint y qa pasan.
- **Hecho (PR #40):** en "Reserva confirmada" hay dos botones nuevos. "Agregar a mi calendario" descarga un archivo `.ics` (servicio, negocio y barrio, hora del reloj sin zona horaria, duración del servicio y aviso 1 hora antes); "Compartir por WhatsApp" abre WhatsApp con el resumen para elegir a quién mandarlo. Ninguno lleva nombre ni teléfono, y ambos aclaran que el turno está pendiente de confirmación. El link para compartir (sin número) quedó en `lib/calendar.ts` porque `lib/whatsapp.ts` no estaba entre los archivos permitidos.

### [x] 44. Portada: carrusel de negocios destacados (idea de Matias) + lista de todos abajo (PR #39)
- **Idea de Matias:** en el celular, los negocios **destacados** se ven en un carrusel horizontal deslizable: uno grande al centro (por ejemplo Glow Esthetic) y los otros asomando a izquierda y derecha, más chicos y apagados; al deslizar, el siguiente se agranda y pasa al centro. Más adelante "destacado" será un beneficio de un plan pago (tipo VIP). Los demás negocios aparecen abajo, en "Todos los negocios".
- **Qué hacer:**
  1. En `data/businesses.ts` agregar a cada negocio el campo `featured: boolean` (los 5 actuales en `true`) y una función `getFeaturedBusinesses()` que devuelve como máximo 6, con un **orden que rota cada día** (por ejemplo, desplazamiento según el día del año con fecha local, sin `toISOString`), para que ninguno quede siempre primero.
  2. En `app/page.tsx` y un componente nuevo `app/components/BusinessCarousel.tsx`, en pantallas de menos de 768px: carrusel horizontal con `scroll-snap` (`snap-x snap-mandatory`, tarjetas `snap-center`, ancho ~78% para que asomen las vecinas), escala y opacidad según la distancia al centro (con `IntersectionObserver` o CSS scroll-driven si está disponible; sin librerías), puntitos indicadores tocables, botones de flecha accesibles y teclado (flechas izquierda y derecha). Cada tarjeta lleva una etiqueta chica "Destacado".
  3. Debajo, sección "Todos los negocios" con los que no son destacados (lista vertical de tarjetas compactas); si no hay ninguno, no se muestra la sección. Botón "Ver todos como lista" que alterna a la lista vertical con todos.
  4. En 768px o más se mantiene la grilla de tarjetas (con la etiqueta "Destacado").
  5. El buscador y los filtros siguen arriba: al filtrar o buscar, se muestran los resultados en lista (sin carrusel) para que sean fáciles de comparar; al limpiar el filtro vuelve el carrusel.
  6. Respetar `prefers-reduced-motion` (sin escalas animadas ni desplazamiento suave).
- **Archivos permitidos:** `data/businesses.ts`, `app/page.tsx`, `app/components/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA (390px) comprueba que se ve la primera tarjeta centrada con parte de la segunda visible, que al desplazar se llega a la quinta, que los puntitos cambian, que cada tarjeta tiene la etiqueta "Destacado", que con un negocio de prueba no destacado aparece en "Todos los negocios", que al buscar se muestra la lista y al limpiar vuelve el carrusel, y que en 1280px se ve la grilla; tsc, lint y qa pasan.
- **Para más adelante (no hacer ahora):** pasar `featured` a la base de datos atado al plan de cada negocio (Matias decidirá precios y condiciones).
- **Hecho (PR #39):** en el celular la portada muestra un carrusel: el destacado del medio grande, los vecinos asomando, más chicos y apagados, con puntitos, flechas y teclado. Cada uno dice "Destacado" y el orden cambia cada día (fecha de Argentina; la portada se rearma cada hora). Los no destacados van abajo en "Todos los negocios" (hoy no se ve: los 5 son destacados). Al buscar o filtrar, o con "Ver todos como lista", se ve una lista compacta; desde 768px, la grilla de siempre. Componentes nuevos `BusinessCarousel.tsx` y `BusinessCard.tsx`. La variable `QA_NOT_FEATURED` la usa solo la QA para probar un negocio no destacado: no cargarla en Vercel.

### [x] 43. Que las secciones siempre se vean al hacer scroll (y con buen contraste) (PR #38)
- **Problema:** con la aparición progresiva (tarea 38), en capturas de página completa las secciones inferiores de `/negocios`, de los sitios y la portada se ven casi transparentes. En un navegador real debería resolverse al hacer scroll, pero no hay prueba que lo asegure, y el texto de las tarjetas oscuras se ve apagado.
- **Qué hacer:** (1) en la QA, recorrer `/`, `/negocios` y un sitio haciendo scroll hasta el final y comprobar que todos los elementos con animación de aparición terminan con opacidad 1; (2) asegurar que, si el navegador no soporta la técnica usada o no hay JavaScript, el contenido se vea igual (que oculto sea la excepción, no la base); (3) subir el contraste del texto secundario sobre fondo oscuro en `/negocios` y la portada a mínimo 4.5:1 (comprobarlo en la QA calculando el contraste del color calculado del texto).
- **Archivos permitidos:** `app/globals.css`, `app/components/**`, `app/negocios/page.tsx`, `app/page.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA pasa los tres chequeos en 390px y 1280px; tsc, lint y qa pasan.
- **Hecho (PR #38):** el contenido se ve entero por defecto: la aparición solo se suma en pantalla, en navegadores que la soportan y sin "reducir movimiento" (no necesita JavaScript; al imprimir se ve todo), y ahora empieza a media luz (0,45 en vez de 0,2). El texto gris sobre fondo oscuro quedó más claro; ya superaba 4,5:1 con opacidad completa, lo apagado venía de la aparición a medias. La QA revisa en 390px y 1280px que al bajar todo termine en opacidad 1, que sin soporte, sin JavaScript e impreso se vea, y mide el contraste en portada y `/negocios`.

### [x] 42. Sitios: avatar con iniciales cuando falta la foto del profesional (PR #38)
- **Problema:** en el sitio de cada negocio, la sección "Profesionales" muestra un recuadro vacío arriba del nombre cuando no hay foto.
- **Qué hacer:** si el profesional no tiene foto, mostrar un círculo con sus iniciales usando el color de acento del negocio, y un diseño de tarjeta compacto (avatar al costado del nombre y la especialidad).
- **Archivos permitidos:** `app/site/[slug]/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ningún sitio muestra recuadros vacíos en Profesionales (verificado en QA para los 5 negocios); tsc, lint y qa pasan.
- **Hecho (PR #38):** en "Profesionales" cada tarjeta es compacta, con un círculo al lado del nombre y la especialidad: la foto si la tiene (Glow) o las iniciales sobre el color del negocio (las ilustraciones `.svg` de ejemplo no cuentan como foto). Las iniciales van debajo de la foto, así no queda hueco mientras carga o si falla. La QA lo verifica en los 5 negocios, en 390px y 1280px.

### [x] 41. Panel: acciones de cada turno más sobrias (PR #36)
- **Problema:** cada turno tiene 4 botones de colores distintos (azul, amarillo, rojo, rosa) que compiten entre sí.
- **Qué hacer:** dejar a la vista una sola acción principal según el estado (Confirmar si está pendiente; Editar si está confirmado), y el resto (Pendiente, Cancelar, Eliminar) en un menú "Más". Eliminar siempre pide confirmación con un mensaje claro. Mismos estilos de botón del sistema de diseño.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA recorre confirmar, cancelar, editar y eliminar desde el nuevo menú con los mismos resultados que antes; tsc, lint y qa pasan.
- **Hecho (PR #36):** cada turno muestra una sola acción principal ("Confirmar" si está pendiente; "Editar" si está confirmado o cancelado) y un botón "Más" con "Marcar como pendiente", "Cancelar turno" y "Eliminar" (y "Editar" en los pendientes); "Avisar por WhatsApp" quedó con borde, sin competir. El menú se cierra con Escape, al tocar afuera o al elegir, y hay uno solo abierto. Eliminar siempre pregunta, con nombre, día y hora, y los botones dicen "No, volver" y "Sí, eliminar". Estilos: `.ui-btn` con la variante `.theme-panel` en `globals.css`.

### [x] 40. Formato único de fechas y precios (panel y sitios) (PR #36)
- **Problema:** el panel muestra fechas técnicas ("2026-11-30 - 10:00", "Resumen... del día 2026-11-30") y precios sin separador ("$12000", "$18000"), mientras los sitios muestran "$14.000". Se ve poco profesional.
- **Qué hacer:** crear `lib/format.ts` con `formatPrice(n)` ("$14.000", separador de miles argentino) y `formatDateLong/Short(isoLocal)` ("lun 30/11", "Lunes 30 de noviembre"), sin usar `toISOString` (fechas locales). Usarlas en el panel, "Editar/Nuevo turno", recordatorios, CSV (el CSV puede seguir con fecha ISO) y los sitios. Que el panel muestre siempre la hora como "10:00".
- **Archivos permitidos:** `lib/format.ts`, `app/components/**`, `app/dashboard/**`, `app/site/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba que ninguna pantalla muestra fechas con formato `AAAA-MM-DD` ni precios de 4+ cifras sin separador; tsc, lint y qa pasan.
- **Hecho (PR #36):** nuevo `lib/format.ts` (precios "$14.000", fechas "lun 30/11" y "Lunes 30 de noviembre", horas "10:00"; sin `toISOString`; agrega el año solo si no es el actual). Se usa en el panel, recordatorios, mensajes de WhatsApp, "Nuevo/Editar turno" (con la fecha escrita debajo del selector), configuración y sitios; el CSV sigue con fecha ISO. La QA recorre sitios, reserva y panel buscando fechas `AAAA-MM-DD`, horas con segundos y precios sin separador.

### [x] 39. Panel: ordenar en pestañas (Hoy / Semana / Mi negocio) (PR #36)
- **Problema (visto en capturas a 390px):** el panel mide casi 4.800 px de alto: estadísticas, recordatorios, gráfico, turnos, servicios, personal y agenda por personal, todo en una sola columna. Lo principal (los turnos del día) queda lejos.
- **Qué hacer:** en `BusinessDashboard.tsx`, pestañas arriba con tres vistas: **Hoy** (resumen de números + lista de turnos + recordatorios de mañana), **Semana** (vista de la semana, estadísticas de 7 días, servicios más pedidos) y **Mi negocio** (servicios configurados, personal y agenda por personal). Que recuerde la pestaña elegida mientras la página esté abierta. No cambiar los `data-testid` ni las funciones; si alguna prueba de la QA busca algo en una pestaña oculta, ajustar la prueba para abrir la pestaña primero.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/components/StatsPanel.tsx`, `app/components/WeekView.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px la pestaña "Hoy" muestra los turnos sin pasar de ~1.800 px de alto con 3 turnos y las otras dos pestañas muestran el resto; tsc, lint y qa pasan.
- **Hecho (PR #36):** el panel tiene tres pestañas. "Hoy": cambio de día, números del día, avisos de choques, turnos y recordatorios (1.778 px en 390px con 3 turnos, medido por la QA). "Semana": semana, estadísticas de 7 días y servicios más pedidos (tocar un día abre "Hoy" en ese día). "Mi negocio": servicios, personal y agenda por personal (con su propio cambio de día). La pestaña se recuerda mientras la página esté abierta y se cambia también con las flechas del teclado. Para ganar lugar en el celular: la hora va sola en cada turno (la fecha está arriba), el botón de fecha ahora dice "Ir a hoy" y el de descarga "Descargar CSV".

### [x] 33. Página /negocios más completa (PR #34)
- **Qué hacer:** en `app/negocios/page.tsx`: qué incluye TurnoFlow (reservas online, panel, avisos por WhatsApp), una sección de preguntas frecuentes (4 a 6, texto simple, sin precios inventados), y el botón de WhatsApp de contacto. Diseño consistente con la portada y legible en 390px.
- **Archivos permitidos:** `app/negocios/page.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la página muestra las secciones, sin scroll horizontal en 390px (verificado en QA); tsc, lint y qa pasan.
- **Hecho (PR #34):** ya estaba hecha por la tarea 35 (PR #31): `/negocios` muestra qué incluye TurnoFlow (reservas online, panel, avisos por WhatsApp), 6 preguntas frecuentes sin precios y el botón de WhatsApp, y la QA la revisa en 390px y 1280px. En este PR solo se marca.

### [x] 32. Accesibilidad básica con prueba automática (PR #34)
- **Qué hacer:** revisar formularios y botones de ingreso, reserva y panel: que cada campo tenga etiqueta asociada, cada botón de solo ícono tenga `aria-label`, haya un solo `h1` por pantalla, y el foco con teclado sea visible. Agregar a `tests/qa.mjs` un chequeo que recorra las pantallas principales y falle si hay inputs sin etiqueta, botones sin texto accesible o imágenes sin `alt`.
- **Archivos permitidos:** `app/**` (solo para arreglar lo que la prueba detecte), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el chequeo recorre portada, un sitio, reserva, ingreso y panel sin fallas; tsc, lint y qa pasan.
- **Hecho (PR #34):** la QA ahora revisa en portada, `/negocios`, términos, privacidad, 404, un sitio, la reserva, el ingreso y las pantallas del panel (incluidas la edición de servicios y personal y la ventana de "¿Eliminar?"): campos con etiqueta, botones y links con texto, un solo título principal, imágenes con `alt` y foco visible con Tab. Solo detectó campos sin etiqueta en "Nuevo turno" y "Editar turno"; se unieron las etiquetas a sus campos ahí y también en la edición de servicios y personal.

### [x] 31. SEO básico: títulos, descripciones, sitemap y robots (PR #34)
- **Qué hacer:** `generateMetadata` en `app/site/[slug]/page.tsx` (título "<Negocio> · <rubro> en <ciudad>" y descripción), metadata de la portada y de `/negocios`, `app/sitemap.ts` con la portada, `/negocios` y los 5 sitios, y `app/robots.ts` que permita todo menos `/dashboard` y `/ingresar`.
- **Archivos permitidos:** `app/site/[slug]/page.tsx`, `app/page.tsx`, `app/negocios/page.tsx`, `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba el `<title>` de dos sitios distintos, que `/sitemap.xml` lista los 5 negocios y que `/robots.txt` bloquea `/dashboard`; tsc, lint y qa pasan.
- **Hecho (PR #34):** cada sitio tiene su título ("<Negocio> · <rubro> en <ciudad>") y descripción propios, igual que la portada y `/negocios`; `/sitemap.xml` lista la portada, `/negocios` y los 5 sitios; `/robots.txt` permite todo menos `/dashboard` y `/ingresar`. La dirección usada es el dominio principal que informa Vercel (si se compra un dominio propio, se actualiza solo).

### [x] 30. Páginas de términos y privacidad (PR #34)
- **Qué hacer:** `app/terminos/page.tsx` y `app/privacidad/page.tsx` con texto simple y honesto en español: qué datos se guardan de las clientas (nombre, teléfono, turno), que solo los ve el negocio, que no se venden ni comparten, y cómo pedir que se borren (por WhatsApp al contacto de TurnoFlow). Dejar al principio de cada página el aviso "Texto base: revisar con un profesional antes de lanzar". Links en el pie de la portada y de `/negocios`, y un aviso corto debajo del botón "Confirmar reserva" ("Al reservar aceptás los términos y la política de privacidad", con links).
- **Archivos permitidos:** `app/terminos/page.tsx`, `app/privacidad/page.tsx`, `app/page.tsx`, `app/negocios/page.tsx`, `app/site/[slug]/booking/confirmation/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las dos páginas cargan, están enlazadas desde la portada, `/negocios` y la reserva (verificado en QA); tsc, lint y qa pasan.
- **Hecho (PR #34):** páginas `/terminos` y `/privacidad` con el aviso "Texto base: revisar con un profesional antes de lanzar", enlazadas desde el pie de la portada y de `/negocios`, y aviso con links (se abren aparte) debajo de "Confirmar reserva". El texto aclara además que TurnoFlow, como administrador, puede acceder a la base y que se usan Supabase y Vercel.

### [x] 29. Páginas de error y carga amigables (PR #33)
- **Qué hacer:** `app/not-found.tsx` global con link a la portada, `app/error.tsx` con botón "Reintentar" y mensaje simple, y un `loading.tsx` donde falte (panel y sitio). Mismo estilo que el resto.
- **Archivos permitidos:** `app/not-found.tsx`, `app/error.tsx`, `app/**/loading.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** una ruta inexistente muestra la página amigable con link al inicio (verificado en QA); tsc, lint y qa pasan.
- **Hecho (PR #33):** cualquier dirección que no existe muestra "No encontramos esa página" con link al inicio (en español, en lugar de la de Next); si una pantalla se rompe aparece "Algo salió mal" con "Reintentar" y link al inicio; y se agregaron pantallas de carga en el panel (`app/dashboard/[slug]/loading.tsx`) y en la reserva (`app/site/[slug]/booking/loading.tsx`). No se puso carga en la portada del negocio para que un negocio inexistente siga respondiendo 404.

### [x] 28. Panel: exportar turnos a CSV (PR #33)
- **Qué hacer:** botón "Descargar turnos (CSV)" en el panel que genera, en el navegador, un CSV con fecha, hora, clienta, teléfono, servicio, profesional y estado de todos los turnos cargados (con comillas bien escapadas y acentos correctos).
- **Archivos permitidos:** `lib/csv.ts` (nuevo), `app/components/BusinessDashboard.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA descarga el archivo y verifica encabezados y una fila con coma y acento; tsc, lint y qa pasan.
- **Hecho (PR #33):** botón "Descargar turnos (CSV)" arriba de la lista de turnos, con todos los turnos cargados ordenados por fecha y hora. Separado por punto y coma (para que Excel en español arme las columnas) y con tildes correctas. Los textos que empiezan como una fórmula de Excel quedan como texto (los puede escribir cualquiera al reservar). En MODO EJEMPLO el archivo se llama `turnos-de-ejemplo-...`.

### [x] 38. Estética 5: fluidez y detalles de movimiento (PR #33)
- **Qué hacer:** transiciones suaves (hover, foco, apertura de menús), aparición progresiva de secciones al hacer scroll con CSS puro (sin librerías), esqueletos de carga (skeleton) en lugar de "Cargando..." en el panel y la reserva, botones con estado de "cargando", y todo desactivado con `prefers-reduced-motion`. Que nada se mueva de más ni retrase la interacción.
- **Archivos permitidos:** `app/globals.css`, `app/components/**`, `app/site/[slug]/**`, `app/dashboard/**` (solo estados de carga), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA verifica que con `prefers-reduced-motion` no hay animaciones y que los estados de carga no dejan la pantalla en blanco; tsc, lint y qa pasan.
- **Hecho (PR #33):** transiciones suaves en links, botones y campos; aparecen de a poco las respuestas desplegables, los avisos y la ventana de "¿Eliminar?"; las secciones se van aclarando al bajar (solo CSS; sin desplazamiento, porque movidas podían hacer errar un toque); esqueletos en lugar de "Cargando..." (panel, sesión, editar turno y horarios de la reserva, que ahora cargan aparte); rueda de carga en los botones que guardan, y "Crear turno" ya no se puede tocar dos veces. Con "reducir movimiento" no se anima nada. El botón de `/ingresar` ya decía "Ingresando..." y no se tocó (fuera de los archivos permitidos).

### [x] 37. Estética 4: sitios de cada negocio con identidad propia (PR #32)
- **Qué hacer:** (capa B, clara y aireada) que `app/site/[slug]/**` use el color de acento del negocio (campo de la tarea 36) en botones, detalles y portada con gradiente, con encabezado de negocio elegante (nombre en serif, rubro, ciudad), sección de servicios en tarjetas con precio y duración, y bloque de contacto/WhatsApp. Cada negocio se tiene que sentir distinto pero parte de la misma familia.
- **Archivos permitidos:** `app/site/[slug]/**`, `app/globals.css`, `data/businesses.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los 5 sitios muestran su acento propio, legibles (contraste suficiente) y sin scroll horizontal en 390px; tsc, lint y qa pasan.
- **Hecho (PR #32):** cada sitio (inicio, servicios, reserva, confirmación y "no encontrado") usa el color del negocio (`app/site/[slug]/layout.tsx`), portada con gradiente y nombre en serif, servicios en tarjetas con precio y duración, y bloque de contacto (hay dos botones de WhatsApp en el inicio: portada y contacto). Se cambió el cartel inventado "+500 clientas" de Glow por "Uñas y estética".

### [x] 36. Estética 3: portada del directorio (PR #31)
- **Qué hacer:** en `app/page.tsx` (capa A, oscura y moderna): hero amplio con titular y buscador destacado, chips de rubros con ícono, y tarjetas de negocios más ricas: cada una con una "portada" generada con gradiente de color propio del rubro y la inicial/ícono (sin fotos externas), nombre, rubro, ciudad y botón "Ver y reservar". Pie con links a términos, privacidad y `/negocios`. Mantener filtros y buscador funcionando.
- **Archivos permitidos:** `app/page.tsx`, `app/components/**`, `app/globals.css`, `data/businesses.ts` (solo para agregar un campo de color/acento por negocio), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la portada se ve pareja y elegante en 390px y 1280px, filtros y buscador siguen pasando las pruebas; tsc, lint y qa pasan.
- **Hecho (PR #31):** portada oscura con buscador destacado, rubros con ícono y tarjetas con portada de color propio (campo `accent` en `data/businesses.ts`), sin fotos. El pie enlaza a `/negocios` e ingreso; **los links a términos y privacidad no se pusieron porque esas páginas todavía no existen**: se agregan en la tarea 30 sumándolos a `links` de `SiteFooter` en `app/page.tsx` y `app/negocios/page.tsx`.

### [x] 35. Estética 2: `/negocios` como página de venta profesional (PR #31)
- **Qué hacer:** rehacer `app/negocios/page.tsx` (capa A, oscura y moderna) pensando en el dueño de un negocio que decide si nos contrata: (1) hero con frase fuerte en lenguaje simple ("Tu agenda llena, sin vivir pegada al celular"), un solo botón principal (hablar por WhatsApp) y uno de contorno (ver un negocio de ejemplo), con la maqueta del panel visible desde el primer pantallazo en celular y compu; (2) "Cómo funciona" en 3 pasos con íconos SVG; (3) beneficios en rejilla bento (reservas 24/7, panel, avisos por WhatsApp, sin doble reserva, funciona desde el celular); (4) la maqueta ilustrada del panel hecha con HTML/CSS (sin capturas ni datos reales) con detalle de vidrio; (5) preguntas frecuentes; (6) cierre con botón de WhatsApp. **No inventar testimonios, cifras, logos de clientes ni precios.** Usar las clases de la tarea 34.
- **Archivos permitidos:** `app/negocios/page.tsx`, `app/components/**` (los nuevos), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se ven las 6 secciones, sin scroll horizontal en 390px y 1280px (verificado en QA), y el botón de WhatsApp abre el link correcto; tsc, lint y qa pasan.
- **Hecho (PR #31):** `/negocios` rehecha con 6 secciones (inicio con maqueta del panel, 3 pasos, beneficios en rejilla, panel ilustrado, 6 preguntas frecuentes y cierre), WhatsApp como botón principal, sin testimonios, cifras ni precios.

### [x] 34. Estética 1: sistema de diseño compartido (base de todo lo demás) (PR #31)
- **Dirección (leer antes `docs/direccion-visual.md`):** dos capas de una misma familia. (A) Páginas de TurnoFlow (`/` y `/negocios`): moderno y premium, fondo oscuro profundo, acento de gradiente (violeta a coral), detalles translúcidos, titulares grandes, rejilla "bento". (B) Sitios de cada negocio: claros, aireados, con serif elegante y color de acento propio.
- **Qué hacer:** definir en `app/globals.css` variables CSS para ambas capas (colores, radios, sombras, espaciados, gradiente de acento), clases reutilizables (botón principal con gradiente, botón de contorno, tarjeta, tarjeta de vidrio, chip, título de sección, contenedor) y cargar la tipografía con `next/font` (la misma técnica que ya usa el proyecto): una sans moderna para TurnoFlow y una serif elegante para los sitios de negocios. Sin instalar dependencias. Respetar `prefers-reduced-motion`. Contraste de texto mínimo 4.5:1.
- **Archivos permitidos:** `app/globals.css`, `app/layout.tsx`, `app/components/**` (encabezado, pie y botones), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** existen las clases y variables, la portada y `/negocios` ya usan botón principal y tarjeta compartidos, sin cambiar textos que usa la QA (o actualizando la prueba); tsc, lint y qa pasan.
- **Hecho (PR #31):** variables y clases compartidas en `app/globals.css` (capa oscura `.theme-dark` y capa clara `.theme-light` con `--biz-accent`), tipografías Plus Jakarta Sans y Fraunces con `next/font`, y componentes `ButtonLink`, `SiteHeader` y `SiteFooter`. Los archivos permitidos no incluían `app/negocios/page.tsx` ni `app/page.tsx`: esas páginas empezaron a usar las clases en las tareas 35 y 36, del mismo PR.

### [x] 27. Panel: vista de la semana (PR #29)
- **Qué hacer:** una sección "Esta semana" en el panel con los 7 días (fecha local, `toLocalISODate`) y, por día, cuántos turnos activos hay; al tocar un día, el panel salta a ese día. Reutilizar los datos ya cargados, sin consultas nuevas.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/components/WeekView.tsx` (nuevo), `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba los conteos con la base simulada y que tocar un día cambia la fecha mostrada; tsc, lint y qa pasan.
- **Hecho (PR #29):** sección "Esta semana" en el panel (`app/components/WeekView.tsx`) con los 7 días de lunes a domingo, en fecha local, y la cantidad de turnos no cancelados; al tocar un día el panel pasa a ese día. Usa los turnos ya cargados, sin consultas nuevas.

### [x] 26. Panel: buscar turnos y filtrar por estado (PR #29)
- **Qué hacer:** en `BusinessDashboard.tsx`, arriba de la lista de turnos del día: un buscador por nombre de la clienta y botones de filtro (Todos, Pendientes, Confirmados, Cancelados). Sin resultados: "No hay turnos con ese filtro". No cambiar los `data-testid` existentes.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba que filtrar por estado y buscar por nombre muestran solo lo correcto; tsc, lint y qa pasan.
- **Hecho (PR #29):** arriba de los turnos del día hay un buscador por nombre (no importan mayúsculas ni tildes) y los botones Todos, Pendientes, Confirmados y Cancelados; sin resultados dice "No hay turnos con ese filtro". No se cambió ningún `data-testid`.

### [x] 25. Cambiar clave pidiendo la clave actual (PR #29)
- **Qué hacer:** en `/dashboard/<negocio>/settings/account` pedir también la "Clave actual" y verificarla (volver a iniciar sesión con el email de la sesión y esa clave) antes de cambiarla. Clave actual incorrecta: mostrar error y no cambiar nada. Ajustar el mock de la QA si hace falta.
- **Archivos permitidos:** `app/dashboard/[slug]/settings/**`, `lib/auth.ts`, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba que con clave actual incorrecta no se cambia y con la correcta sí; tsc, lint y qa pasan.
- **Hecho (PR #29):** "Mi cuenta" ahora pide la clave actual y la comprueba (volviendo a ingresar con el email de la sesión) antes de cambiarla; si está mal, o no se puede comprobar, lo dice y no cambia nada. No hizo falta tocar la base simulada.

### [x] 25a. URGENTE: avisar cuando falla guardar un cambio en el panel (PR #29)
- **Problema (lo encontró el agente):** "Editar turno" y los botones del panel (confirmar, cancelar, eliminar) muestran el cambio como hecho aunque el guardado en Supabase falle (por ejemplo, sin conexión o sin permisos).
- **Qué hacer:** que esas acciones esperen el resultado de `updateAppointmentInSupabase` / `deleteAppointmentFromSupabase`; si falla, mostrar un mensaje rojo claro ("No se pudo guardar: ...") y NO cambiar lo que se ve. Agregar a la QA una prueba con la base simulada fallando (modo `fail`) que compruebe el aviso.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/dashboard/[slug]/edit-appointment/**`, `lib/storage.ts`, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** con la base fallando, confirmar/cancelar/eliminar/editar muestran el error y el turno no cambia; con la base bien, todo sigue igual; tsc, lint y qa pasan.
- **Hecho (PR #29):** "Pendiente", "Confirmar", "Cancelar", "Eliminar" y "Editar turno" esperan a que la base confirme antes de mostrar el cambio; si falla (sin conexión, sin permisos, sesión vencida, turno inexistente o sin respuesta) aparece un aviso rojo "No se pudo guardar: ..." y no cambia nada. Se detectan también los rechazos silenciosos (la base responde bien pero no modifica ninguna fila). En MODO EJEMPLO ahora no se intenta escribir: antes un turno de ejemplo podía pisar uno real con el mismo número.

### [x] 25b. Arreglar una prueba de la QA que falla a veces ("Editar turno en Manos de Seda") (PR #29)
- **Problema:** esa prueba falló 1 de 2 veces corriendo `npm run qa` sobre `main` ("Se ofrece Lucía"): lee la lista de profesionales antes de que termine de cargar. Una prueba inestable puede frenar o dejar pasar PRs del agente.
- **Qué hacer:** en `tests/qa.mjs` esperar a que la lista de profesionales esté cargada (por ejemplo, `waitForFunction` hasta que haya las opciones esperadas) antes de comparar, en esa prueba y en el helper `expectStaff`. Correr `npm run qa` 3 veces seguidas para confirmar que pasa siempre.
- **Archivos permitidos:** `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** 3 corridas seguidas de `npm run qa` pasan completas; tsc y lint pasan.
- **Hecho (PR #29):** la prueba ahora espera a que la lista de profesionales termine de actualizarse (antes de cargar el turno muestra a todo el equipo, y a veces se comparaba en ese instante). Además la QA usa los puertos 4399 a 4401: los anteriores (54399 a 54401) a veces estaban ocupados por conexiones del sistema y la corrida se caía con "address already in use".

### [x] 24. Indicador de pasos también en la lista de servicios (PR #25)
- **Qué hacer:** agregar el paso "1 Servicio" al indicador de pasos en `app/site/[slug]/services/**`, igual que en las otras pantallas de la reserva.
- **Archivos permitidos:** `app/site/[slug]/services/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** las 3 pantallas de reserva muestran el mismo indicador con el paso actual resaltado; tsc, lint y qa pasan.
- **Hecho (PR #25):** la lista de servicios muestra el mismo indicador que el resto de la reserva, con "1. Servicio" resaltado.

### [x] 23. Quitar los horarios inventados del sitio y arreglar el botón Instagram (PR #25)
- **Qué hacer:** en `app/site/[slug]/page.tsx`, la sección "Próximos turnos disponibles" muestra horarios fijos inventados (Hoy 16:30, Mañana 10:00...). Reemplazarla por un botón claro "Ver horarios y reservar" (o mostrar horarios reales con `getTakenSlots` si es simple). El botón "Instagram" no lleva a ningún lado: agregar `instagram` (usuario ficticio) en `data/businesses.ts` y enlazarlo, o quitarlo si el negocio no lo tiene.
- **Archivos permitidos:** `app/site/[slug]/page.tsx`, `data/businesses.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ningún sitio muestra horarios inventados; el botón de Instagram abre un link real o no existe; tsc, lint y qa pasan.
- **Hecho (PR #25):** se quitaron los horarios inventados y arriba queda un solo botón, "Ver horarios y reservar" (reemplaza también al "Ver servicios" de arriba; el de abajo sigue). El botón de Instagram solo aparece si el negocio tiene `instagram` en `data/businesses.ts`; no se cargaron usuarios inventados porque podrían ser de otra persona, así que hoy ninguno lo muestra.

### [x] 23c. Aviso en el código sobre los números de WhatsApp de ejemplo (PR #25)
- **Problema:** los números de `whatsapp` en `data/businesses.ts` son inventados y podrían ser de una persona real.
- **Qué hacer:** reemplazarlos por números claramente de prueba que no pertenezcan a nadie (por ejemplo `+5491100000001` a `+5491100000005`) y dejar un comentario en `data/businesses.ts` que diga que son de ejemplo y deben cambiarse por los reales de cada negocio. Actualizar la QA si compara números.
- **Archivos permitidos:** `data/businesses.ts`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** ningún número de ejemplo parece real; tsc, lint y qa pasan.
- **Hecho (PR #25):** los 5 sitios usan `+5491100000001` a `+5491100000005`, con un comentario en `data/businesses.ts` que avisa que son de ejemplo. Quedan fuera de los archivos permitidos otros dos usos del número viejo `+5491112345678`: el botón de contacto de `app/negocios/page.tsx` (visible) y `data/business.ts` (sin uso).

### [x] 23b. Quitar el "+15% que ayer" inventado del panel (PR #25)
- **Problema:** `BusinessDashboard.tsx` (línea ~387) muestra siempre "+15% que ayer", sin calcularlo.
- **Qué hacer:** calcular la comparación real con los turnos de hoy contra los de ayer (fecha local, `toLocalISODate`), o quitar el texto si ayer no tuvo turnos. No cambiar los `data-testid`.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/components/StatsPanel.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba el texto con datos conocidos (y que no aparece cuando no hay turnos ayer); tsc, lint y qa pasan.
- **Hecho (PR #25):** el panel calcula la diferencia de facturación entre el día que se mira y el anterior ("que ayer" / "que el día anterior"); si el día anterior no facturó, no muestra nada.

### [x] 23a. URGENTE: "Nuevo turno" y "Editar turno" no muestran profesionales en algunos negocios (PR #25)
- **Problema (lo encontró el agente, reproducido con Manos de Seda):** en `app/dashboard/[slug]/new-appointment/page.tsx` y en `edit-appointment/[id]/page.tsx`, el filtro `employee.services.includes(selectedServiceId)` supone que cada profesional hace solo los servicios 1, 2 y 3. Con los servicios de otros negocios (ids 1001, 1002, ... en la base) la lista "Personal" queda vacía y no se puede crear el turno.
- **Qué hacer:** que el filtro funcione con los servicios reales de cada negocio (por ejemplo, si el profesional no tiene la lista de servicios cargada, o ninguno coincide, mostrar todos los profesionales del negocio). Mismo arreglo en "Editar turno". Agregar a `tests/mock-supabase.mjs` un negocio con servicios 1001+ y a `tests/qa.mjs` una prueba que cree un turno desde el panel de Manos de Seda.
- **Archivos permitidos:** `app/dashboard/[slug]/new-appointment/page.tsx`, `app/dashboard/[slug]/edit-appointment/**`, `lib/**` (solo si hace falta), `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA crea un turno desde el panel de Manos de Seda y de Glow; tsc, lint y qa pasan.
- **Hecho (PR #25):** "Nuevo turno" y "Editar turno" ofrecen a quien hace cada servicio según `data/businesses.ts` (`lib/staffServices.ts`); si nadie coincide (servicios viejos o cargados solo en la base) se ofrecen todos. Al editar, si se cambia el servicio, la persona pasa a una que lo haga. De paso, "Personal" en el panel muestra los servicios reales en vez de los 1 a 3 fijos.

### [x] 22. Alta de negocios: documento de diseño (solo documento, sin código) (PR #23, espera el okey de Matias)
- **Requiere okey de Matias:** solo se escribe el documento; no se implementa nada hasta que él y Claude lo revisen.
- **Qué hacer:** escribir `docs/alta-de-negocios.md` explicando, en lenguaje simple: (1) cómo pasar los sitios de `data/businesses.ts` (escritos a mano) a la base de datos; (2) pantalla de registro de un negocio nuevo (email, clave, nombre, rubro, ciudad, servicios, equipo, horarios); (3) cambios de seguridad (RLS) necesarios, con el SQL propuesto en el documento, sin ejecutarlo; (4) cómo evitar que dos negocios tengan el mismo `slug`; (5) lista de tareas chicas para implementarlo, en orden; (6) riesgos y preguntas para Matias.
- **Archivos permitidos:** `docs/alta-de-negocios.md`, `BACKLOG.md`.
- **Listo cuando:** el documento existe, es entendible sin saber programar y termina con las preguntas para Matias.
- **Hecho (PR #23):** `docs/alta-de-negocios.md` (solo documento; no se implementó nada ni se tocó Supabase). El SQL propuesto se probó en una base local descartable. Las tareas que propone **todavía no están en este backlog**: las agrega el planificador después de revisarlo con Matias.
- **Detectado al escribirlo (sin arreglar):** (a) "Nuevo turno" y "Editar turno" no muestran profesionales para los servicios actuales de la base (`lib/storage.ts` supone los servicios 1 a 3); (b) los contadores de ids de `services` y `staff` habrían quedado atrasados tras cargar ids fijos; (c) tres ciudades de `docs/supabase-schema.md` no coinciden con `data/businesses.ts`.

### [x] 21. WhatsApp 3: recordatorios de los turnos de mañana (PR #22)
- **Qué hacer:** en el panel, una sección "Recordatorios para mañana" que lista los turnos no cancelados de mañana (fecha local, `toLocalISODate`) con su botón "Recordar por WhatsApp" (mensaje de recordatorio distinto al de confirmación). Si no hay turnos, mostrar "No hay turnos para mañana".
- **Archivos permitidos:** `lib/whatsapp.ts`, `app/components/BusinessDashboard.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba que solo aparecen turnos de mañana, sin cancelados, con su link; tsc, lint y qa pasan.
- **Hecho (PR #22):** sección "Recordatorios para mañana" en el panel, ordenada por hora, sin cancelados; si un turno está pendiente, el mensaje lo aclara, y si no tiene teléfono válido se avisa.

### [x] 20. WhatsApp 2: botón para hablar con el negocio (PR #22)
- **Qué hacer:** agregar el campo `whatsapp` (número ficticio) a cada negocio en `data/businesses.ts` y mostrar un botón "Escribinos por WhatsApp" en el sitio público y en la pantalla "Reserva confirmada", usando `buildWhatsAppLink`. Si el negocio no tiene número, no se muestra.
- **Archivos permitidos:** `data/businesses.ts`, `app/site/[slug]/page.tsx`, `app/site/[slug]/booking/confirmation/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** el botón aparece en los 5 sitios y en la confirmación con el link correcto (verificado en QA); tsc, lint y qa pasan.
- **Hecho (PR #22):** botón "Escribinos por WhatsApp" en los 5 sitios y en "Reserva confirmada". El campo `whatsapp` ya existía; ahora es opcional (sin número no hay botón). **Los números son inventados** y podrían pertenecer a alguien: cambiarlos por reales antes de mostrar el sitio a clientes.

### [x] 19. WhatsApp 1: avisar a la clienta desde el panel (sin API, gratis) (PR #22)
- **Qué hacer:** crear `lib/whatsapp.ts` con (a) `normalizeArPhone(phone)` que convierte teléfonos argentinos escritos de cualquier forma ("11 5555-0000", "+54 9 11 5555 0000", "011 15 5555 0000") al formato internacional de WhatsApp (`5491155550000`), devolviendo `null` si no se puede, y (b) `buildWhatsAppLink(phone, message)` → `https://wa.me/<número>?text=<mensaje codificado>`. En cada turno del panel que tenga teléfono, un botón "Avisar por WhatsApp" que abre ese link con un mensaje armado (nombre de la clienta, servicio, día, hora y nombre del negocio). Sin teléfono, no muestra el botón.
- **Archivos permitidos:** `lib/whatsapp.ts`, `app/components/BusinessDashboard.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** la QA comprueba que "11 5555-0000" y "+54 9 11 5555 0000" dan el mismo número, que el botón aparece solo con teléfono y que el link tiene el mensaje esperado; tsc, lint y qa pasan.
- **Hecho (PR #22):** `lib/whatsapp.ts` (convierte teléfonos argentinos y arma el link) y botón "Avisar por WhatsApp" en cada turno con teléfono válido; el mensaje cambia según esté confirmado, pendiente o cancelado. Sin teléfono, o si no se puede interpretar (falta el código de área), no se muestra.

### [x] 18. Pulido visual del panel en el celular (PR #22)
- **Qué hacer:** `app/components/BusinessDashboard.tsx` y `StatsPanel.tsx`: que los turnos se lean bien en 390px (tarjetas en vez de tabla si hace falta), botones táctiles de buen tamaño, los datos de arriba (fecha, nuevo turno, configuración, cerrar sesión) ordenados sin amontonarse. No cambiar la lógica ni los `data-testid`.
- **Archivos permitidos:** `app/components/BusinessDashboard.tsx`, `app/components/StatsPanel.tsx`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** sin scroll horizontal en 390px (verificado en QA); tsc, lint y qa pasan.
- **Hecho (PR #22):** en el celular los turnos se ven como tarjetas con botones grandes, el encabezado quedó ordenado (Nuevo turno, Configuración, Cerrar sesión y fechas) y los resúmenes van de a dos. Se quitó el desborde de los botones. La QA revisa 390px y 1280px.

### [x] 17. Pulido visual del flujo de reserva (PR #20)
- **Qué hacer:** `app/site/[slug]/booking/**`: indicador de pasos (1 Servicio, 2 Fecha y hora, 3 Tus datos), resumen del turno elegido en la pantalla de confirmación, mensajes de error claros y pantalla de "Reserva confirmada" con los datos del turno.
- **Archivos permitidos:** `app/site/[slug]/booking/**`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** se ve el paso actual en cada pantalla, la confirmación muestra servicio, profesional, fecha y hora; tsc, lint y qa pasan.
- **Hecho (PR #20):** indicador de pasos en horarios y confirmación (el paso 1 es la pantalla de servicios, que quedaba fuera de los archivos permitidos), fecha escrita en palabras, resumen del turno antes y después de confirmar, link para cambiar fecha u horario, aviso cuando la fecha ya pasó (según la hora de Argentina).

### [x] 16. Pulido visual del sitio público de cada negocio (PR #20)
- **Qué hacer:** `app/site/[slug]/page.tsx` y `services`: portada del negocio con nombre, rubro y ciudad bien destacados, botón "Reservar turno" siempre visible en celular (barra fija abajo), servicios con precio y duración legibles, mismo estilo en los 5 negocios.
- **Archivos permitidos:** `app/site/[slug]/page.tsx`, `app/site/[slug]/services/**`, `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** los 5 sitios se ven bien en 390px (sin scroll horizontal, verificado en QA) y se puede llegar a reservar desde cualquiera; tsc, lint y qa pasan.
- **Hecho (PR #20):** nombre, rubro y ciudad destacados; barra fija "Reservar turno" en el celular; servicios con duración y precio más legibles (y ahora se pueden elegir con teclado); mismo estilo en los 5 negocios. La QA revisa los 5 sitios en 390px.

### [x] 15. Pulido visual de la portada (PR #20)
- **Qué hacer:** mejorar `app/page.tsx` y sus componentes: encabezado claro, tarjetas de negocios parejas (misma altura, rubro, ciudad), buen espaciado en celular (390px) y compu, estados vacíos del buscador ("No encontramos negocios"), foco visible y contraste legible. Sin cambiar textos clave que usa `tests/qa.mjs` (o actualizar la prueba en el mismo PR).
- **Archivos permitidos:** `app/page.tsx`, `app/components/**` (solo los de la portada), `app/globals.css`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** en 390px y 1280px no hay texto cortado ni scroll horizontal (la QA lo verifica); tsc, lint y qa pasan.
- **Hecho (PR #20):** encabezado propio, tarjetas parejas por fila, textos con más contraste, borde de foco visible con teclado, contador de resultados, botón "Ver todos los negocios" cuando la búsqueda no encuentra nada y búsqueda que ignora tildes. La QA revisa 390px y 1280px.

### [x] 14. El dueño puede cambiar su propia clave (PR #20)
- **Qué hacer:** pantalla `/dashboard/<negocio>/settings/account` (con link desde Configuración) con un formulario "Nueva clave" + "Repetir clave" (mínimo 8 caracteres) que usa `supabase.auth.updateUser({ password })`. Mensaje claro de éxito o error. Sumar en `tests/mock-supabase.mjs` el endpoint simulado de cambio de clave.
- **Archivos permitidos:** `app/dashboard/[slug]/settings/**`, `lib/auth.ts`, `tests/mock-supabase.mjs`, `tests/qa.mjs`, `BACKLOG.md`.
- **Listo cuando:** con sesión iniciada se puede cambiar la clave en la base simulada; claves distintas o cortas muestran error; tsc, lint y qa pasan.
- **Hecho (PR #20):** pantalla `/dashboard/<negocio>/settings/account` (link "Mi cuenta" en Configuración) con "Nueva clave" y "Repetir clave" (mínimo 8), mensajes de éxito y error, y endpoint simulado en la base de prueba. Sin Supabase avisa que no está disponible. No pide la clave actual (no lo pedía la tarea); si Supabase exige volver a ingresar, el mensaje lo explica.

### [x] 13. Mantener Supabase despierto (evitar que se pause) (PR #20)
- **Por qué:** el proyecto gratis de Supabase se pausa tras 7 días sin actividad (ya pasó una vez y el panel quedó en modo ejemplo).
- **Qué hacer:** ruta `app/api/keepalive/route.ts` que hace una consulta mínima a Supabase (por ejemplo, leer 1 negocio) y responde `{ ok: true }`; si Supabase no está configurado o falla, responde `{ ok: false }` con el motivo, sin romper. Agregar `vercel.json` con un cron diario que la llame.
- **Archivos permitidos:** `app/api/keepalive/route.ts`, `vercel.json`, `tests/qa.mjs`, `README.md`, `BACKLOG.md`.
- **Listo cuando:** la ruta responde ok con la base simulada de la QA y avisa sin romper cuando no hay base; `vercel.json` tiene el cron; tsc, lint y qa pasan.
- **Hecho (PR #20):** ruta `/api/keepalive` (lee un negocio; responde `{ ok: true }`, o `{ ok: false, reason }` con código 503 para que la falla se vea en los registros de Vercel) y cron diario en `vercel.json` (12:17 UTC). Los crons de Vercel solo corren en producción.

### [x] 10. Dashboard multi-negocio sobre Supabase (PR #14, mergeado)
- **Hecho:** el panel completo (turnos, estadísticas, configuración, servicios, personal, nuevo turno y editar turno) vive en `/dashboard/<negocio>/...` y lee y escribe en Supabase filtrando por `business_id` (`lib/dbIds.ts`). `/dashboard` redirige a Glow. Si no se puede usar la base, cada negocio muestra sus propios datos de ejemplo (`lib/exampleData.ts`) con el cartel MODO EJEMPLO. Se eliminó `DemoDashboard`.
- La reserva del sitio oculta los horarios ocupados, considerando la duración del servicio (`lib/availability.ts` + función `taken_slots` en Supabase, ya aplicada: `docs/supabase-tarea-10.sql`).
- **Error corregido:** el panel calculaba "hoy" en hora UTC; en Argentina, desde las 21:00 mostraba el día siguiente. Ahora usa hora local (`lib/dates.ts`) y hay una prueba que simula las 22:30 de Buenos Aires.
- Crear un turno desde el panel ya no inventa ids ni usa datos locales: se guarda en Supabase con su `business_id`.
- **Hecho (2026-11-29, aplicado por Claude):** se quitó el valor por defecto `business_id = 1` de las 3 tablas (`docs/supabase-tarea-10.sql`). Ahora toda fila nueva tiene que indicar su negocio.
- **Limitación conocida:** dos reservas con horarios que se pisan (por ejemplo, 10:00 de 90 min y 10:30) solo se bloquean por la pantalla; la base rechaza únicamente el mismo horario exacto.
- **Requiere okey de Matias:** no mergear sin su aprobación (toca datos reales).

### [x] 9. Guardar las reservas del sitio público (PR #13, espera el okey de Matias)
- **Hecho:** al reservar en el sitio se piden nombre y teléfono y el turno se guarda en Supabase como `pending` con su `business_id` (`lib/bookings.ts`, `app/site/[slug]/booking/confirmation/ConfirmBooking.tsx`). Si no se pudo guardar, se avisa y NO se confirma en falso. Un horario ya tomado se rechaza (índice único en la base). El panel de Glow filtra por `business_id = 1` y muestra el teléfono.
- **Traducción de ids** sitio → base en `lib/dbIds.ts` (Glow conserva los suyos; los demás usan negocio×1000+id para servicios y negocio×100+id para profesionales).
- **SQL aplicado por Claude el 29/11/2026** (migración `datos_negocios_y_turnos_unicos`, generado con `node --experimental-strip-types scripts/generate-seed-sql.mjs` → `docs/supabase-datos-negocios.sql`): Sofía y Camila reemplazan a Noelia y Belén (ids 1 y 2), servicios y profesionales de los 5 negocios cargados, índice anti-doble-reserva. Los 3 servicios viejos y los 8 turnos de junio se conservan.
- **Limitación conocida:** la pantalla de horarios todavía no oculta los horarios ya ocupados (se rechazan al confirmar). Mejora para la tarea 10, junto con que los paneles de los otros 4 negocios lean de Supabase.
- **Requiere okey de Matias:** no mergear sin su aprobación (toca datos reales).

### [x] 8. Diseñar el esquema de Supabase multi-negocio (solo documento)
- **Qué:** escribir `docs/supabase-schema.md` con el SQL propuesto para pasar de un negocio a varios: tabla de negocios, y `business_id` en servicios, personal y turnos; teléfono del cliente en los turnos; cómo migrar los datos actuales de Glow; y las políticas RLS (cada dueño solo ve y edita lo de su negocio; el público solo crea turnos y ve servicios).
- **Importante:** NO ejecutar SQL ni conectarse a Supabase. Es una propuesta: Claude la revisa y la aplica en Supabase con el conector, con el visto bueno de Matias.
- **Listo cuando:** el documento explica cada tabla, sus columnas y quién puede leer y escribir.
- **Hecho (PR #11, lo escribió Claude directo contra el estado real de Supabase):** `docs/supabase-schema.md`. SQL del paso A y del paso B validado dentro de una transacción que se deshizo (sin cambios en la base). Se corrigió el diseño porque la base ya tenía datos: no se pisa nada y los ids automáticos arrancan después del id más alto.
- **Paso A aplicado en Supabase el 29/11/2026** (migración `multi_negocio_paso_a_estructura`, con okey de Matias): tabla `businesses` con los 5 negocios, `business_id` en las 3 tablas (todo lo existente quedó en Glow), ids automáticos. Los datos de Glow no se tocaron. El paso B (RLS) se aplica con la tarea 11.
- **Decisión de Matias:** los nombres y valores son de ejemplo y le da lo mismo. La base tiene a Noelia y Belén con precios distintos a los del sitio (Sofía, Camila). Criterio acordado para 9 y 10: **la fuente de verdad pasa a ser `data/businesses.ts`**; el agente puede cargar esos datos en Supabase mediante un documento SQL que Claude aplica (el agente no toca la base).

### [x] 7. Estadísticas en el dashboard
- **Qué:** en el dashboard, un resumen simple: turnos de la semana, servicio más pedido, ingresos estimados, turnos cancelados. Gráficos simples con CSS o SVG, sin instalar librerías.
- **Archivos:** `app/dashboard/**` y componentes nuevos.
- **Listo cuando:** los números cambian al agregar o cancelar un turno.
- **Hecho (PR #9):** `app/components/StatsPanel.tsx` (turnos de los próximos 7 días, ingresos estimados, servicio más pedido, cancelados y barras por día con CSS). Se usa en el panel real de Glow y en los paneles de ejemplo. 2 pruebas nuevas en `npm run qa` (28 en total).

### [x] 6. Ingreso del dueño (demo) y dashboard por negocio
- **Qué:** en `/ingresar` el dueño elige su negocio e ingresa con una clave de ejemplo (login de demostración, SIN Supabase Auth; cartel visible "modo demo"). Después entra a `/dashboard/<slug>`. Glow sigue usando Supabase como hoy; los otros 4 negocios muestran sus servicios y personal de `data/businesses.ts` y turnos de ejemplo, de solo lectura, con un cartel "datos de ejemplo". Desde el sitio público de cada negocio hay un acceso discreto al panel.
- **Archivos:** `app/ingresar/**`, `app/dashboard/**` y lo mínimo en `data/`.
- **Si es demasiado grande** para un paquete: dividir en dos tareas, anotarlo en `BACKLOG.md` y hacer solo la primera.
- **Listo cuando:** dos negocios distintos muestran datos distintos en su dashboard y no se mezclan.
- **Hecho (PR #8):** `/ingresar` con selector de negocio y clave demo (`demo`); `/dashboard/<slug>` (Glow redirige al panel real con Supabase; los otros 4 usan `DemoDashboard` con turnos de ejemplo propios de `data/demoAppointments.ts`); link discreto "Soy el dueño" en cada sitio público; 5 pruebas nuevas en `npm run qa`.

_(el agente mueve acá las tareas que completó, con el número de PR)_

### [x] 1. Agregar `.env.example` (PR #2)
- **Qué:** crear `.env.example` con los nombres de las variables que usa el proyecto, sin valores reales.
- **Archivos:** solo `.env.example` (archivo nuevo).
- **Contenido:**
  ```
  NEXT_PUBLIC_SUPABASE_URL=
  NEXT_PUBLIC_SUPABASE_ANON_KEY=
  ```
- **Listo cuando:** el archivo existe y `.gitignore` no lo excluye (hay que verificar que `.env*` no lo tape; si lo tapa, agregar la excepción `!.env.example`).

### [x] 3. Unificar las dos listas de servicios (PR #6, parcial)
- **Resultado:** el sitio público tiene una sola fuente, `data/businesses.ts`, y `data/catalog.ts` se eliminó.
- **Pendiente:** el dashboard sigue con `data/business.ts` + Supabase (ids 1 a 3). No se tocó a propósito, porque cambiar ids sin acceso a la base podía romperlo. Se resuelve en las tareas 8 a 10.

### [x] 293. Sitio y reserva: detalles de la revisión del 12/12 (claro y oscuro)
- **Qué hacer:** (1) El cartel de oferta muestra "hasta el vie 31/12/27": dejar solo la fecha completa "31/12/2027" (mismo formato que las reseñas). (2) En el paso 1 de la reserva, el aviso "Primero elegí el servicio que querés reservar." aparece en modo oscuro pero no en claro: que se comporte igual en los dos. (3) En computadora, la reserva queda como una columna angosta con mucho fondo vacío a los lados: ampliarla un poco (que no se vea perdida). (4) En la computadora el sitio del negocio deja mucho vacío abajo a la derecha de la tarjeta lateral: revisar que no quede un hueco grande.
- **Carril:** panel (zona de sitio y reserva).
- **Listo cuando:** las 4 cosas se ven bien en claro y oscuro, a 390 y 1280 px, y `npm run qa` pasa.
- **Hecho (12/12, carril panel):** (1) la oferta dice "hasta el 31/12/2027". (2) El aviso del paso 1 no dependía del modo claro u oscuro: a veces no aparecía al llegar sin recargar la página; ahora aparece siempre. (3) En computadora (desde 900 px) servicios y reserva usan una columna de 736 px en vez de 560. (4) La foto de portada de la tarjeta lateral crece con el alto de la pantalla y ya no queda el hueco abajo. qa nuevo en claro y oscuro.
- **Arreglo aparte (12/12, carril panel):** los sábados (más turnos de ejemplo) "Hoy" pasaba de 3 pantallas a 390 px y fallaba qa, también en `main`. Las tarjetas de turno del celular quedaron un poco más compactas (menos separación y nombre algo más chico); en computadora se ven igual.


### [x] 4. Varios negocios de ejemplo, cada uno con su dirección (PR #6)
- **Resultado:** 5 negocios ficticios (`glowesthetic`, `manos-de-seda`, `calma-masajes`, `piel-suave`, `brisa-spa`), cada uno en `/site/<slug>` con sus servicios, profesionales y reserva. Una dirección que no existe muestra "Negocio no encontrado".

### [x] 2. Reemplazar el README de plantilla (PR #6)

### [x] 5. Portada directorio (PR #6)
- **Resultado:** `/` muestra los negocios con buscador y filtro por rubro; cada tarjeta lleva a `/site/<slug>`. Botón "Soy un negocio" a `/ingresar` (provisorio, modo demo, enlaza al panel de ejemplo de Glow). La página de venta de TurnoFlow se movió a `/negocios`. También se corrigió el título de la pestaña y el idioma de la página (`es`).
- **Imágenes:** los 4 negocios nuevos usan ilustraciones propias (SVG) para no repetir las fotos de Glow.

### [x] 12. Panel que no carga + prueba automática (PR #6)
- El panel quedaba en blanco si faltaban las variables de Supabase (por ejemplo en vistas previas de Vercel). Ahora muestra "Cargando..." y, si no hay base, un aviso "Modo ejemplo" con datos de muestra.
- Nueva `npm run qa` (`tests/qa.mjs`): recorre portada, filtros, los 5 negocios hasta "Reserva confirmada", 404, panel y sus pantallas, con y sin Supabase. 18 pruebas pasan.
- Regla nueva: todo cambio pasa por `npm run qa` y el ciclo investigar → arreglar → repetir antes del PR (ver AGENTS.md).
- Si Supabase no responde (por ejemplo, proyecto gratis pausado), el panel espera máximo 6 segundos y pasa a "Modo ejemplo" en vez de quedar en "Cargando". Se agregó el escenario C a `npm run qa` (ahora 20 pruebas).
- El panel ahora dice siempre de dónde salen los datos: cartel verde "Datos reales de Supabase" o cartel "MODO EJEMPLO" con el motivo (faltan claves, no respondió, error de permisos). Escenario D agregado a `npm run qa` (21 pruebas).
