<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Reglas para agentes autónomos (tareas programadas)

Estas reglas aplican cuando corrés sin supervisión (por ejemplo, de noche). El dueño del proyecto es Matias y revisa todo a la mañana.

## Qué hacer
1. Leé `BACKLOG.md` y tomá **solo la primera tarea con `[ ]`** que no esté marcada como BLOQUEADA. Una tarea por corrida.
2. Trabajá en una rama nueva con prefijo `claude/` (ejemplo: `claude/tarea-1-env-example`). Nunca en `main`.
3. Tocá **solo los archivos que la tarea permite**. Si necesitás tocar otro, frená y dejalo escrito en la descripción del PR.
4. Antes de abrir el PR corré `npm run lint` y `npm run build`. Si fallan y no lográs arreglarlo, abrí el PR igual como borrador (draft) y explicá el error.
5. Marcá la tarea como `[x]` en `BACKLOG.md` y abrí un Pull Request con:
   - **Al principio:** un resumen de 2 o 3 líneas de qué puede hacer ahora la página que antes no podía, en lenguaje simple y sin hablar de código (si no cambia nada visible, decirlo en una línea).
   - Qué cambiaste y por qué (en español, simple).
   - Cómo probarlo: el link de la vista previa de Vercel y qué mirar.
   - Dudas o decisiones que dejaste para Matias.

## Qué NO hacer
- **No mergear** ningún PR, ni el tuyo ni otros. El merge lo decide Matias.
- **No hacer push a `main`**, ni force-push.
- **No** agregar claves, tokens ni contraseñas al código ni a archivos del repo. Las variables van en `.env.local` y en Vercel, que no se suben.
- **No** conectarte a Supabase ni ejecutar SQL. Si una tarea requiere cambios en la base, escribí el SQL en un documento y Matias lo aplica a mano.
- **No** instalar ni actualizar dependencias salvo que la tarea lo pida.
- **No** empezar tareas extra aunque te sobre tiempo. Una tarea por corrida.
- **No** crear tareas programadas, recordatorios ni chequeos futuros propios. Hacé la tarea, abrí el PR y terminá.

## Control de gasto
- Si después de ~15 pasos la tarea no avanza, parate: dejá lo que tengas en el PR (borrador) con notas de dónde quedaste.
- Preferí cambios chicos y revisables a cambios grandes.
- No explores el repo entero: leé solo lo que la tarea necesita.
