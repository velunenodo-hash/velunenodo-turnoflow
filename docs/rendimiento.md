# Rendimiento: peso por pantalla (tarea 136, 3/12/2026)

**Cómo se midió:** compilación de producción de una copia del proyecto sin las fuentes de Google (acá están bloqueadas), contra la base simulada. Se suma el JavaScript que baja cada pantalla al abrirla, comprimido (gzip), sin contar la precarga de otras pantallas. No incluye imágenes, estilos ni fuentes.

| Pantalla | Antes | Después |
| --- | --- | --- |
| Portada `/` | 134 KB | 134 KB |
| `/negocios` | 128 KB | 128 KB |
| `/explorar` | 223 KB | 223 KB |
| Sitio de un negocio | 137 KB | 137 KB |
| Servicios | 146 KB | 146 KB |
| Reserva | 129 KB | 129 KB |
| `/mis-turnos` | 139 KB | 139 KB |
| Panel del negocio | 232 KB | 224 KB |

**Prueba descartada:** la columna «Después» es de una prueba que cargaba la semana, los clientes y «Mi negocio» del panel recién al abrirlos. Ganaba solo 8 KB y rompía «Ir a compartir» y el cambio de pestaña (el contenido tardaba en aparecer), así que **no quedó en el código**: hoy valen los números de «Antes».

**Qué queda:**
- Alrededor de 128 KB son el piso de React y Next: las pantallas públicas ya están cerca de ese mínimo y no se tocaron.
- El panel pesa más por la librería de Supabase (login y datos), que hace falta desde el primer momento.
- `/explorar` (223 KB) es la otra candidata; es zona del carril `explorar`.

## Sitio del negocio (tarea 219, 4/12/2026)
Antes: commit `491128e` (con las tareas 206 a 211). Después: con 215 a 219. Misma idea de medición (compilación de producción sin fuentes de Google; JavaScript de los `<script>` de la página, gzip). Estos números **no se comparan** con la tabla de arriba: se contaron de otra forma y el sitio cambió desde entonces; sirven para comparar antes y después entre sí.

| Pantalla | Antes | Después |
| --- | --- | --- |
| Sitio de un negocio | 272 KB | 274 KB |
| Servicios | 201 KB | 196 KB |
| Reserva | 193 KB | 193 KB |

Accesibilidad (9 negocios × 3 pantallas a 390px): sin faltas de axe salvo el texto repetido en las miniaturas de la galería (corregido), sin botones ni enlaces de menos de 44px, y contraste AA en las 289 combinaciones de `tests/contrast.mjs`.

Para mirar: el sitio del negocio es la pantalla más pesada de las tres; conviene revisar si reseñas y antes/después pueden cargar sin la librería de Supabase al abrir.

## Explorar: carga rápida (tarea 235, 4/12/2026)
**Cómo se midió:** `next dev` con la base simulada, celular de 390px (densidad 3). Suma de lo bajado en imágenes y audio de `/explorar` (no incluye JavaScript ni estilos). "10 piezas" = la primera, su segunda foto y los otros 8 negocios. Son las fotos de ejemplo (casi todas dibujos livianos): con fotos reales los números suben, pero la diferencia se mantiene.

| Momento | Antes | Después | Después, con ahorro de datos |
| --- | --- | --- | --- |
| Al abrir | 343 KB | 11 KB | 11 KB |
| Tras 10 piezas | 418 KB | 86 KB | 33 KB |

(Antes, con ahorro de datos, pesaba lo mismo que sin él.)

**Qué cambió:** los círculos de historias ya no bajan la portada entera (una sola foto pesaba 338 KB); se trae por adelantado solo la pieza que sigue; con ahorro de datos no se trae nada por adelantado (tampoco el tema de música siguiente); lo que queda lejos se libera.

**Gestos:** deslizar arriba o abajo cambia de negocio, de costado cambia de foto, doble toque guarda y mantener apretado pausa. Con "reducir movimiento" las reseñas no se turnan solas.

**Queda:** la fila de historias del sitio y de Guardados (`StoryRing`) sigue usando la portada entera; es la misma mejora para otra tarea.
