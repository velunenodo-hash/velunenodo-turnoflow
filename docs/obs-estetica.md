# Observaciones de estética y usabilidad

Revisión del planificador con capturas reales (390 px de ancho), 5/12/2026. Se levantó la página en un entorno propio con datos de ejemplo y se sacaron capturas con `scripts/capturar.mjs`. Pantallas vistas: portada, Explorar, sitio de dos negocios, servicios, reserva (sin servicio y confirmación vacía), Mis turnos, Guardados, `/negocios`, panel de ejemplo (Hoy y configuración de servicios), `/negocios/panel-de-ejemplo`, ayuda, términos, planes, rubro, zona y 404. **Falta:** revisar el panel a 1280 px (pide login, no se ve sin datos reales) y los pasos 2 y 3 de la reserva con un servicio elegido (hoy se entra directo por dirección y no se llega).

## Lo que está bien
- El sitio del negocio: portada con logo, nombre, "Próximo turno libre" y dos botones claros. Lee rápido.
- La reserva con los tres pasos y la barra de avance.
- Mis turnos, Guardados y 404: simples, con una salida clara.
- Las páginas de ayuda y legales: legibles y con aviso de borrador.

## Observaciones, de más a menos importante
1. **Explorar está recargado** (ya pedido por Matias): tareas 248 a 251.
2. **El nombre de la marca no es uno solo:** "Velune Nodo" y "TurnoFlow" conviven. Tarea 253.
3. **El panel "Hoy" y sus configuraciones no se parecen:** "Hoy" es cuidado y las configuraciones se ven planas, con enlaces verdes y botones azules. Tarea 257.
4. **El cartel de "Modo ejemplo" ocupa media pantalla** en celular. Tarea 256.
5. **Barra de arriba del sitio:** "Modo oscuro: no" con texto ocupa lugar. Tarea 254.
6. **Servicios:** categorías en tres filas de globos grandes. Y entrar directo a la reserva muestra un error rojo. Tarea 255.
7. **Portada:** la fila "9 negocios / Orden" está apretada. Tarea 258.
8. **Explorar:** el cuadro grande "Tocá para activar el sonido" tapa la imagen. Tarea 259.
9. **Coherencia clara y oscura:** el sitio de cada negocio es claro y el directorio y el panel son oscuros. Es una decisión de diseño; si la comparten, conviene dejarlo escrito en `docs/direccion-visual.md`.

## Cómo repetir esta revisión
`NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx next dev -p 3300` y luego `node scripts/capturar.mjs '[["portada","/",0]]' 390 844`.

## Escritorio (1280 px), revisado el 5/12
- El sitio del negocio es una columna angosta de celular en medio de una pantalla rosada vacía. Tarea 260.
- La portada deja vacía la mitad derecha. Tarea 260.
- Explorar es una columna de celular sobre negro. Tarea 260.
- La galería "Trabajos recientes" muestra cuadros rosa lisos. Tarea 261.
- El panel muestra el login (no se ve el contenido sin cuenta real).

## Revisión del 10/12 (celular 390 px y computadora 1280 px)
**Muy bien:** el sitio del negocio pasó de 8 pantallas a 2,6; servicios en desplegables, pestañas, carrusel de antes y después, fila de fotos y "Ver más en Explorar". Explorar quedó limpio (un solo cartel, un botón "Filtros"). La portada en computadora tiene dos columnas. El panel "Hoy" en computadora usa bien el ancho.
**Para mejorar:** sitio en computadora sigue angosto (276); panel "Hoy" muy largo, con alertas repetidas y dos botones de WhatsApp distintos (277); asistente "Armá tu negocio" con error en Modo ejemplo (278); tarjetas "próximamente" viejas en Configuración (279); cartel de sonido tapa un botón en Explorar (280); foto de portada del negocio apenas se ve (281); paso 1 de la reserva ocupa media pantalla (282).

## Revisión del 11/12 (de lo publicado el 10/12)
**Verificado y bien:** sitio en celular de 2,6 pantallas con foto de portada visible; sitio en computadora en dos columnas con Reservar a mano; panel "Hoy" bajó de 4,5 a 2,7 pantallas, sin alertas repetidas y con un solo botón de WhatsApp (recordatorios de mañana plegados); aviso de sonido de Explorar al centro, chico y translúcido, sin tapar botones.
**Para pulir:** barra de arriba y hueco bajo la tarjeta del sitio en computadora (283); selector "Todo el equi" cortado y tarjetas de números desparejas en el panel (284).

## Aprendizaje del 11/12
Las revisiones con capturas se hacían solo en modo claro y se escapó el cartel de oferta ilegible en modo oscuro (tarea 286). Desde ahora cada revisión saca capturas en **los dos modos** (`TEMA=dark node scripts/capturar.mjs ...` guarda `<ancho>-<nombre>-oscuro.png`) y en 390 y 1280 px.

## Revisión del 12/12 (claro y oscuro, 390 y 1280 px)
**Verificado y bien:** reserva sin saltos y con un solo "Continuar" (288); cartel de oferta legible en oscuro (286); panel "Hoy" con filtro "Equipo" y tarjetas parejas (284); portada más corta; sitio corto con servicios desplegables, pestañas y carrusel de antes y después; Explorar con el sonido centrado.
**Para pulir (tarea 293):** fecha de la oferta con año de 2 cifras ("31/12/27"); aviso del paso 1 de la reserva distinto en claro y oscuro; reserva en computadora angosta; hueco bajo la tarjeta lateral del sitio en computadora.
**No revisado:** Archivar/Historial (292) y reseñas con base real: el modo ejemplo no las muestra; probar con datos reales cuando Matias lo autorice.

