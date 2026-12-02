# Limpieza técnica (2/12/2026)

Revisión de código muerto, dependencias y restos de pruebas. Nada de lo borrado cambia lo que ve una persona.

## Lo que se borró
- **`lib/storage.ts`**: funciones viejas que guardaban datos en el navegador (`getAppointments`, `saveAppointments`, `getServices`, `saveServices`, `getStaff`, `saveStaff`) y `testSupabaseConnection`. Ninguna se usaba: hoy todo va a Supabase.
- **`console.log` olvidados** en `lib/storage.ts` (9 líneas que escribían en la consola del navegador los datos y errores de cada turno, servicio y profesional guardado). Se sacan porque dejaban nombres de clientes a la vista en la consola.
- **`public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`**: imágenes de la plantilla inicial de Next que ninguna pantalla usa.

## Lo que se revisó y está bien
- **Dependencias:** las 4 de producción (`next`, `react`, `react-dom`, `@supabase/supabase-js`) y las de desarrollo (`tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `playwright-core`, `typescript` y los tipos) se usan. No se instaló ni se sacó ninguna.
- **`TODO` / `FIXME`:** no hay.
- **Archivos sin importar:** solo `scripts/generate-seed-sql.mjs` (se corre a mano) y los archivos de `tests/` (se corren con `npm run qa`). Todo lo demás se usa.

## Para decidir (no se tocó)
- Varias cosas están marcadas `export` pero solo se usan dentro de su propio archivo (por ejemplo `computeStats` y los tipos de `StatsPanel.tsx`, `toCsv`, `mergeBusiness`, `customerKey`, `STAFF_COLORS`, `bookingsToday`). No molestan; se podrían volver privadas si se quiere un código más prolijo, pero hay que revisar que `tests/qa.mjs` no las importe.
- `tests/qa.mjs` ya pasa las 4.600 líneas: conviene partirlo en varios archivos por pantalla en algún momento (no se hizo acá para no mezclar con otras tareas).
- `data/business.ts` (solo Glow) sigue como valor de ejemplo del panel; está bien mientras haya modo ejemplo.
- `public/demo/hero.jpg`, `facial1.jpg`, `lashes1.jpg`, `nails1.jpg`, `team1-3.jpg` son las fotos de Glow: se usan.
