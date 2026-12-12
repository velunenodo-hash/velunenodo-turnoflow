# Carriles de trabajo (acordado con Matias el 3/12/2026)

Hay 3 agentes desarrolladores, cada uno en su **carril**, y 1 **integrador** que es el único que mergea a `main`. Esta lista es la fuente de verdad: el planificador (Claude) la actualiza cuando mueve tareas de carril.

## Cómo funciona
- Cada desarrollador trabaja en su rama fija `carril/<nombre>`, que arranca de `main`. **Nunca mergea ni hace push a `main`.** Sigue avanzando con las tareas de su carril aunque su PR todavía no se haya mergeado.
- Cada desarrollador mantiene **un solo PR abierto** de su rama hacia `main` (lo crea si no existe y le actualiza la descripción). Al empezar cada corrida trae lo último de `main` a su rama (`git merge origin/main`) y arregla los choques; en `BACKLOG.md` y `tests/qa.mjs` casi siempre se resuelve conservando los dos lados.
- Cada tarea hecha se marca `[x]` en `BACKLOG.md` dentro de la rama del carril (regla de coordinación de siempre).
- El **integrador** corre cada hora: trae `main` a la rama del carril, corre tipos, lint y qa completo, revisa el cambio, exige Vercel en verde y mergea (merge normal, no squash). Si algo falla, deja un comentario en el PR con el error y el desarrollador lo arregla primero en su próxima corrida.
- Una corrida de un carril no frena a las de otros carriles. Solo se frena si hay otra corrida del MISMO carril en curso (un commit del desarrollador de hace menos de 90 minutos en su rama).
- Zonas de archivos: cada carril toca principalmente lo suyo. Los archivos compartidos (`BACKLOG.md`, `tests/qa.mjs`, `tests/mock-supabase.mjs`, `app/globals.css`, `data/businesses.ts`) se editan con cambios chicos y se resuelven al traer `main`.
- Los tres desarrolladores y el integrador **no tocan Supabase ni ejecutan SQL** (eso lo hace Claude, el planificador).

## Carril `explorar` (Explorar y portada)
Zona: `app/components/Explore*`, `BusinessDirectory`, `app/explorar/**`, `app/guardados/**`, portada.
Tareas, en este orden: 183, 184, 185, 186, 191, 192, 193, 194 (hechas); Explorar sale de la pausa el 4/12: 220, 221, 227 (hechas); 234, 235 (hechas); 242, 243, 244 (hechas); ahora 248, 249, 250, 251 (pedido de Matias el 5/12: menos elementos sobre la imagen), 258, 259; ahora: 148, 149, 150, 145, 152, 154, 155, 175; ahora también 189 y 190 (desbloqueadas el 3/12; 188 hecha); 280 (revisión del 10/12, hecha); ahora 289 (reseña con cruce, prioridad), 285 (portada más corta).

## Carril `panel` (panel del negocio, sitio del negocio, reseñas, calidad general)
Zona: `app/dashboard/**`, `app/site/**`, `app/mis-turnos/**`, `app/negocios/**`, `lib/*`, estilos generales y pruebas.
Tareas, en este orden: 180, 133, 134, 135 (hechas); ahora: 137, 138, 139, 141, 144, 147, 151, 172, 173, 195 (hechas); ahora: 201, 202, 203, 204; 206 a 211 (hechas); 215 a 219 (hechas); 226, 228, 222, 223 (hechas); 229, 230, 231 (hechas); 239, 240, 241 (hechas); 245, 246 (hechas); ahora, en este orden: 262, 263, 264, 266, 267, 269, 265, 275, 274, 270, 254, 255, 261, 260, 253, 256, 257, 271, 272, 273 (pedido de Matias el 5/12: lo primero es que el sitio del negocio sea corto y rápido para pedir turno; la galería /revision, tarea 252, se descartó; 212 es del planificador) (la 136 está BLOQUEADA por decisión del planificador). Revisión del 10/12, en este orden: 277, 276, 281, 278, 279, 282 (hechas); ahora 292 (archivar e historial con la base real), 288 (reserva fluida, prioridad), 286 (modo oscuro, prioridad), 287, 283, 284 (hechas); 293.

## Carril `docs` (documentos de diseño, SQL y páginas nuevas)
Zona: `docs/**` y páginas nuevas (`app/planes/**`, `app/para-clientes/**`, rutas por rubro y barrio).
Tareas, en este orden: 160, 187, 169, 171, 174, 177, 161, 165, 166, 167, 170 (hechas); ahora: 168, 140, 142, 143, 153; 162, 163, 164 (hechas); 197, 198, 199, 200 (hechas); 213, 214, 224, 225 (hechas); 232, 233, 236 (hechas); 237, 238 (hechas); 247 (hecha); ahora: 268, 291.

## Tareas del planificador (ningún agente las toma)
146 (revisión estética con capturas) y cualquier tarea que diga "planificador".

## Reparto del 3/12 (mediodía)
Explorar y Docs se estaban quedando sin tareas mientras Panel tenía 22 pendientes: se movieron al carril `explorar` las de reseñas visibles al público y portada (148, 149, 150, 152, 154, 155, 175) y la 145 (sitio del negocio), y al carril `docs` las 140, 142, 143 y 153 (textos y páginas nuevas). Si un carril se queda sin tareas, el planificador reparte de nuevo.
