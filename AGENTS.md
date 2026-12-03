<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Roles del equipo

- **Matias (supervisor):** decide el rumbo y prueba lo que queda en producción. Los cambios se pueden revertir con Git, así que no hace falta que apruebe cada merge, salvo en las tareas marcadas "Requiere okey de Matias" (datos reales, Supabase, login).
- **Planificador (Claude, en conversación con Matias):** mantiene `BACKLOG.md` ordenado, escribe las tareas, hace las de día que necesitan feedback mergea solo cuando Matias lo pide y, con el conector de Supabase, revisa y aplica el SQL de los documentos de esquema (el agente nunca toca Supabase).
- **Desarrolladores (3 agentes programados, uno por carril; ver `docs/carriles.md`):** cada uno corre cada hora y hace un paquete de tareas de su carril en su rama `carril/<nombre>`, con las reglas de abajo. **No mergean a `main`**: dejan su PR abierto y siguen avanzando.
- **Integrador (agente programado, el único que mergea):** corre cada hora; trae `main` a la rama de cada carril, corre tipos, lint y qa, revisa el cambio, exige Vercel en verde y mergea. Si algo falla, comenta el error en el PR. (Esto reemplaza al viejo "el desarrollador mergea solo" y a "no hay agentes revisores".)
  - **Rutina fija del planificador (pedida por Matias):** después de cada tanda de corridas, antes de resumirle a Matias, sacar capturas (portada, /negocios, un sitio de negocio, reserva y panel, en 390px y 1280px), anotar observaciones de estética y usabilidad y convertirlas en tareas chicas; si son muchas, agruparlas en un paquete de estética y luego seguir puliendo de a poco.

## Regla de coordinación (vale para todos)
**Todo cambio, lo haga quien lo haga (Matias, Claude o el agente), actualiza `BACKLOG.md` en el mismo PR.** `BACKLOG.md` en `main` es la memoria compartida: cada corrida arranca de cero y solo se entera de lo hecho leyendo ahí y en el historial de git.

# Reglas para agentes autónomos (tareas programadas)

Estas reglas aplican cuando corrés sin supervisión (por ejemplo, de noche). El dueño del proyecto es Matias y revisa todo a la mañana.

## Qué hacer
0. **Si hay un PR abierto de una rama `claude/` (borrador, con pruebas fallando o esperando el okey de Matias), no hagas nada** y terminá con una línea avisando cuál es.
1. Leé `BACKLOG.md` y tomá las tareas con `[ ]` **en orden, de arriba hacia abajo**, saltando las BLOQUEADAS. Una corrida es un **paquete**: hasta **3 tareas o ~40 pasos en total (lo que ocurra primero)**, todas en una sola rama y un solo PR, un commit por tarea. Si una tarea es grande (cambia mucho código), hacé solo esa. Frená el paquete si una tarea falla o necesita una decisión de Matias.
1b. **Verificación previa:** mirá `git log -20` y el código que la tarea toca. Si la tarea ya está hecha (por ejemplo, la hizo Matias o Claude y no marcaron el backlog), marcala `[x]`, anotalo en la descripción del PR y pasá a la siguiente tarea en la misma corrida.
2. Trabajá en una rama nueva con prefijo `claude/` (ejemplo: `claude/tarea-1-env-example`). Nunca en `main`.
3. Tocá **solo los archivos que la tarea permite**. Si necesitás tocar otro, frená y dejalo escrito en la descripción del PR.
4. **Autocontrol antes de abrir el PR (ciclo de prueba y arreglo):** corré `npx tsc --noEmit`, `npm run lint` y **`npm run qa`** (prueba automática: abre un navegador y recorre portada, sitios, reservas y panel). Si algo falla: investigá la causa, arreglala y volvé a correr todo; hasta ~3 vueltas. Si una pantalla nueva o cambiada no está cubierta en `tests/qa.mjs`, agregá su prueba en el mismo PR. También corré `npm run build` (si falla solo por no poder bajar Google Fonts, es la red del entorno: anotalo) y releé el "Listo cuando" de la tarea. Si después de ~3 vueltas sigue fallando, abrí el PR como borrador (draft) y explicá el error y qué probaste.
5. Marcá la tarea como `[x]` en `BACKLOG.md` y abrí un Pull Request con:
   - **Al principio:** un resumen de 2 o 3 líneas de qué puede hacer ahora la página que antes no podía, en lenguaje simple y sin hablar de código (si no cambia nada visible, decirlo en una línea).
   - Qué cambiaste y por qué (en español, simple).
   - Cómo probarlo: el link de la vista previa de Vercel y qué mirar.
   - Dudas o decisiones que dejaste para Matias.
6. **Merge propio (solo si TODO se cumple):** el PR no es borrador; `npx tsc --noEmit`, `npm run lint` y `npm run qa` pasaron; el estado de Vercel del último commit es `success`; y ninguna tarea del paquete está marcada "Requiere okey de Matias". Entonces mergeá con `gh api -X PUT repos/velunenodo-hash/velunenodo-turnoflow/pulls/<N>/merge -f merge_method=squash` y verificá que `main` quedó bien. Si algo no se cumple, dejá el PR abierto y explicá por qué. Si después Matias pide deshacer algo, se revierte con `git revert`.

## Qué NO hacer
- **No mergear** PRs ajenos ni borradores. Tu propio PR solo con las condiciones del punto 6; si una tarea "Requiere okey de Matias", no lo mergees.
- **No hacer push a `main`**, ni force-push.
- **No** agregar claves, tokens ni contraseñas al código ni a archivos del repo. Las variables van en `.env.local` y en Vercel, que no se suben.
- **No** conectarte a Supabase ni ejecutar SQL. Si una tarea requiere cambios en la base, escribí el SQL en un documento y Matias lo aplica a mano.
- **No** instalar ni actualizar dependencias salvo que la tarea lo pida.
- **No** pasar del tope del paquete (3 tareas o ~40 pasos) aunque te sobre tiempo, ni tomar tareas fuera de orden.
- **No** crear tareas programadas, recordatorios ni chequeos futuros propios. Hacé la tarea, abrí el PR y terminá.

## Control de gasto
- Si después de ~15 pasos la tarea no avanza, parate: dejá lo que tengas en el PR (borrador) con notas de dónde quedaste.
- Preferí cambios chicos y revisables a cambios grandes.
- No explores el repo entero: leé solo lo que la tarea necesita.
