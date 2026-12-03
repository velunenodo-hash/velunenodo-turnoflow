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
