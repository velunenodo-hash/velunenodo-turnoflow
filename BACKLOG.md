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

**Cada PR debe traer, al principio de su descripción:** (1) un resumen de 2 o 3 líneas de qué puede hacer ahora la página que antes no podía, en lenguaje simple y sin hablar de código; (2) cómo probarlo en el link de Vercel. Si la tarea no cambia nada visible, decirlo en una línea.

---

## Tareas (en orden)

### [ ] 2. Reemplazar el README de plantilla
- **Qué:** reemplazar el README genérico de Next.js por uno real del proyecto.
- **Archivos:** solo `README.md`.
- **Debe incluir:** qué es TurnoFlow (2 líneas), la visión de las tres piezas de arriba, stack, cómo correrlo local, variables de entorno (ver `.env.example`), mapa de carpetas y cómo se trabaja con ramas y PRs.
- **Listo cuando:** no queda texto de plantilla de `create-next-app`.

### [ ] 3. Unificar las dos listas de servicios
- **Problema:** hay dos fuentes de servicios: `data/business.ts` (`business.services`) y `data/catalog.ts` (`categories`).
- **Qué:** dejar una sola fuente de verdad y adaptar el código que usa la otra. Antes de tocar código, escribir en la descripción del PR qué fuente se eligió y por qué.
- **Archivos:** `data/business.ts`, `data/catalog.ts` y las páginas que los importen.
- **Listo cuando:** `npm run lint` pasa y el flujo de reserva en `/site/glowesthetic` sigue funcionando igual.

### [ ] 4. Varios negocios de ejemplo, cada uno con su dirección
- **Qué:** crear 5 negocios ficticios de cuidado del cuerpo, cada uno con `slug`, nombre, rubro, descripción corta, foto, servicios, personal y horarios. GlowStetic (`glowesthetic`) es uno de ellos. Sugeridos: estética, masajes, manicure y pedicura, depilación, spa/relax. Nombres inventados, sin marcas reales.
- **Importante:** `/site/[slug]` hoy ignora el slug. Hacer que lea el negocio que corresponde. Un slug que no existe muestra una página "negocio no encontrado".
- **Archivos:** `data/` (archivo nuevo para los negocios), `app/site/[slug]/**`.
- **Listo cuando:** cada dirección (`/site/<slug>`) muestra su negocio, con sus propios servicios, y el flujo de reserva funciona en cada una.
- **Fotos:** reutilizar las de `public/demo`; no descargar imágenes de internet.

### [ ] 5. Portada directorio
- **Qué:** convertir `/` en un directorio: título, buscador/filtro simple por rubro, y tarjetas de los negocios (foto, nombre, rubro, descripción). Tocar una tarjeta lleva a `/site/<slug>`. Incluir un botón visible "Soy un negocio" (por ahora lleva a `/ingresar`, que puede ser una pantalla provisoria).
- **Decisión por defecto:** la portada actual (página de venta de TurnoFlow para negocios) se mueve a `/negocios`, sin perder su contenido. Si el agente ve una razón para otra cosa, lo anota en el PR.
- **Archivos:** `app/page.tsx`, `app/negocios/page.tsx` (nuevo), `app/ingresar/page.tsx` (nuevo).
- **Listo cuando:** se puede navegar portada → negocio → pedir turno, y portada → "Soy un negocio".

### [ ] 6. Ingreso del dueño y dashboard por negocio
- **Qué:** en `/ingresar` el dueño elige su negocio e ingresa con una clave de ejemplo (login de demostración, SIN Supabase Auth todavía; dejar un cartel visible que diga "modo demo"). Después entra a `/dashboard/<slug>`, que muestra solo los turnos, servicios y personal de ese negocio. Desde el sitio público de cada negocio hay un acceso discreto al panel.
- **Archivos:** `app/ingresar/**`, `app/dashboard/**`, `lib/storage.ts` (guardar los datos separados por negocio).
- **Listo cuando:** dos negocios distintos muestran turnos distintos en su dashboard y no se mezclan.

### [ ] 7. Estadísticas en el dashboard
- **Qué:** en `/dashboard/<slug>`, un resumen simple: turnos de la semana, servicio más pedido, ingresos estimados, turnos cancelados. Gráficos simples con CSS o SVG, sin instalar librerías.
- **Archivos:** `app/dashboard/**` y componentes nuevos.
- **Listo cuando:** los números cambian al agregar o cancelar un turno.

### [ ] 8. Diseñar el esquema de Supabase (solo documento)
- **Qué:** escribir `docs/supabase-schema.md` con el SQL propuesto para: negocios, servicios, personal, turnos y dueños, incluyendo las políticas RLS (cada dueño solo ve y edita lo de su negocio; el público solo puede crear turnos y ver servicios).
- **Importante:** NO ejecutar SQL ni conectarse a Supabase. Es una propuesta para que Matias la revise y la aplique a mano.
- **Listo cuando:** el documento explica cada tabla, sus columnas y quién puede leer y escribir.

### [ ] 9. Migrar datos a Supabase (BLOQUEADA)
- **Depende de:** tarea 8 aprobada y aplicada por Matias. No empezar hasta que quite este aviso.

### [ ] 10. Login real con Supabase Auth (BLOQUEADA)
- **Depende de:** tarea 9 terminada. No empezar hasta que Matias quite este aviso.

---

## Tareas terminadas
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
