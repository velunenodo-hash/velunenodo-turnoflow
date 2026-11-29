# BACKLOG — TurnoFlow

Lista de tareas para agentes. Cada tarea es chica y con alcance cerrado.
El agente toma **la primera tarea con estado `[ ]`** (de arriba hacia abajo), la hace, y la marca como `[x]` en su rama.

Formato de cada tarea: qué hacer / archivos que puede tocar / cómo se sabe que está lista.

---

## Tareas

### [ ] 2. Reemplazar el README de plantilla
- **Qué:** reemplazar el README genérico de Next.js por uno real del proyecto.
- **Archivos:** solo `README.md`.
- **Debe incluir:** qué es TurnoFlow (en 2 líneas), stack, cómo correrlo local (`npm run dev`), variables de entorno (ver `.env.example`), mapa de carpetas (`app/dashboard`, `app/site/[slug]`, `data/`, `lib/`), y cómo se trabaja con ramas y PRs.
- **Listo cuando:** no queda texto de plantilla de `create-next-app`.

### [ ] 3. Unificar las dos listas de servicios
- **Problema:** hay dos fuentes de servicios: `data/business.ts` (`business.services`) y `data/catalog.ts` (`categories`).
- **Qué:** decidir una sola fuente de verdad y adaptar el código que usa la otra. **Antes de tocar código, escribir en la descripción del PR qué fuente se eligió y por qué.**
- **Archivos:** `data/business.ts`, `data/catalog.ts` y las páginas que los importen.
- **Listo cuando:** `npm run lint` y `npm run build` pasan, y el flujo de reserva en `/site/[slug]` sigue funcionando.

### [ ] 4. Diseñar el esquema de Supabase (solo documento, sin tocar la base)
- **Qué:** escribir `docs/supabase-schema.md` con el SQL propuesto para las tablas de turnos, servicios y personal, incluyendo las políticas RLS (seguridad por fila).
- **Archivos:** solo `docs/supabase-schema.md` (archivo nuevo).
- **Importante:** **no** ejecutar SQL ni conectarse a Supabase. Es solo una propuesta para que Matias la revise y la aplique a mano.
- **Listo cuando:** el documento explica cada tabla, sus columnas y quién puede leer/escribir.

### [ ] 5. Migrar turnos de `localStorage` a Supabase (BLOQUEADA)
- **Depende de:** la tarea 4, aprobada y aplicada por Matias.
- **No empezar** hasta que Matias quite el aviso `BLOQUEADA` de este título.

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
