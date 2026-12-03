# Cómo está armado TurnoFlow / Velune Nodo (para quien continúe el proyecto)

Escrito el 1/12/2026 y actualizado el 3/12/2026 a partir del código de ese día. "Velune Nodo" (nombre provisorio) es la plataforma que reúne a los negocios; "TurnoFlow" es el sistema de turnos que usa cada negocio.

## En una frase

Es una aplicación Next.js (React) con tres partes: un **directorio** público, un **sitio por negocio** donde el cliente reserva, y un **panel** donde el dueño ve y maneja sus turnos. Los datos viven en **Supabase** (turnos, servicios, personal, datos editables del negocio) y en archivos de ejemplo del programa (fotos, textos, servicios y precios).

> Next.js de este proyecto es la versión 16, con cambios respecto de lo que se conoce de versiones anteriores. Antes de programar algo nuevo, leer la guía correspondiente en `node_modules/next/dist/docs/`.

## Mapa de carpetas

| Carpeta | Qué hay |
|---|---|
| `app/` | Las pantallas (cada carpeta con `page.tsx` es una dirección) |
| `app/components/` | Piezas que se reutilizan: tarjetas, carrusel, panel del dueño, formularios |
| `app/site/[slug]/` | El sitio público de cada negocio (`/site/<negocio>`), sus servicios y la reserva |
| `app/dashboard/[slug]/` | El panel del dueño (`/dashboard/<negocio>`), nuevo turno, editar turno y configuración |
| `app/ingresar/` | Ingreso de dueños (email y clave) |
| `app/negocios/` | Página que le explica TurnoFlow a un dueño |
| `app/api/keepalive/` | Ruta que Vercel llama una vez por día para que Supabase gratis no se pause |
| `app/api/redes/[slug]/` | Arma las imágenes para Instagram que descarga el dueño |
| `app/explorar/`, `app/guardados/`, `app/mis-turnos/` | Mirar negocios a pantalla completa, favoritos y reservas hechas desde el dispositivo |
| `app/[rubro]/[barrio]/`, `app/rubro/`, `app/zona/` | Páginas por rubro y barrio, para buscadores (`lib/landing.ts`) |
| `app/para-negocios/`, `app/para-clientes/`, `app/planes/`, `app/estado/` | Páginas informativas y estado interno del sistema |
| `data/` | Datos de ejemplo escritos a mano: `businesses.ts` (los 9 negocios), `business.ts` y `appointments.ts` (Glow), `demoAppointments.ts` |
| `lib/` | La lógica: conexión a Supabase, reservas, horarios libres, mensajes de WhatsApp, calendario, formatos |
| `public/demo/` | Fotos (Glow) e ilustraciones (los demás negocios) |
| `docs/` | Diseños, SQL y guías. El SQL de acá lo aplica Claude (planificador), nunca el agente |
| `tests/` | `qa.mjs` (la prueba automática) y `mock-supabase.mjs` (la base de mentira) |

## Qué hace cada pantalla

- **`/` Portada:** el escaparate. Carrusel de destacados en el celular y grilla en compu, buscador, filtros de rubro y zona (guardados en la dirección), modo "Explorar" a pantalla completa y, al final, el aviso para dueños.
- **`/negocios`:** página de venta de TurnoFlow para dueños.
- **`/site/<negocio>`:** inicio del negocio (servicios destacados, galería, equipo, horarios, preguntas, contacto).
- **`/site/<negocio>/services`:** catálogo completo con buscador.
- **`/site/<negocio>/booking`:** reserva en pasos: servicio, profesional, día y hora. Después `/booking/confirmation` pide nombre y teléfono y confirma.
- **`/ingresar`:** ingreso del dueño. Si la cuenta es de un negocio, va a su panel.
- **`/dashboard/<negocio>`:** panel con pestañas Hoy, Semana, Clientes y Mi negocio (compartir, editar la página, recordatorios de WhatsApp). Configuración para servicios, personal y clave.
- **`/explorar`:** negocios uno por pantalla, con fotos, música y reserva sin salir.
- **`/guardados`, `/mis-turnos`:** favoritos y reservas recordadas en el navegador.
- **`/para-negocios`, `/para-clientes`, `/planes`:** explican la plataforma; los planes son un borrador.
- **`/terminos`, `/privacidad`:** textos legales (pendientes de revisión de un profesional).

## Cómo viaja una reserva, de punta a punta

1. El cliente entra a `/site/<negocio>` (la página lee `data/businesses.ts` y lo mezcla con lo que el dueño cargó en Supabase: `lib/siteBusiness.ts`).
2. Elige servicio y profesional. En "Día y hora", `lib/availability.ts` le pide a Supabase la función `taken_slots`, que devuelve solo horas y duraciones ocupadas (nunca nombres ni teléfonos), y arma los horarios libres según el horario del profesional.
3. En la confirmación, el cliente deja nombre y teléfono. `lib/bookings.ts` valida los datos y guarda el turno en la tabla `appointments` con estado **pendiente**.
4. Si el horario ya se ocupó, la base lo rechaza (índice único) y la pantalla lo explica; no se confirma nada en falso. Si Supabase no responde, también avisa.
5. El cliente puede agregar el turno a su calendario (archivo `.ics`) o compartirlo por WhatsApp.
6. El dueño ve el turno en su panel (solo él: lo garantiza la seguridad por filas de Supabase), lo confirma y le avisa al cliente con un link de WhatsApp. Ningún mensaje se manda solo.

## Dónde están los datos

**En los archivos del programa (`data/`), iguales para todos:** nombre, rubro, barrio, fotos, servicios y precios, categorías, galería y equipo de cada negocio. Para cambiarlos hay que cambiar código.

**En Supabase:**
- `businesses`: negocio, `owner_id` (quién es el dueño) y lo editable desde el panel: `description`, `whatsapp`, `address`, `accent`.
- `services`, `staff` (con su horario) y `appointments` (turnos). Los ids se traducen entre el sitio y la base con `lib/dbIds.ts`: cada negocio suma un prefijo, salvo Glow.
- Usuarios de Supabase Auth, uno por negocio.
- La seguridad (quién ve y toca qué) está en `docs/supabase-schema.md` y `docs/editar-pagina.md`.

**En el navegador (no se guardan en Supabase):** del lado del cliente, favoritos, «Mis turnos», datos recordados al reservar y el modo claro u oscuro; del lado del dueño, la sesión, los filtros, los textos de los mensajes y otras preferencias. El detalle está en `docs/textos.md`; si se agrega algo, actualizar `/privacidad`.

**Regla de combinación:** si el dueño cargó un dato, manda la base; si no, se usa el archivo. Si la base no responde en 3 segundos, el sitio sale completo con el archivo. El panel, en cambio, avisa "MODO EJEMPLO" cuando no puede leer la base.

## Cómo se prueba

`npm run qa` abre un navegador (Chromium), levanta una base de mentira (`tests/mock-supabase.mjs`, que imita lo mínimo de Supabase) y la aplicación, y recorre las pantallas como una persona: portada y filtros, reserva hasta "Reserva confirmada", ingreso, panel, formularios, accesibilidad, contraste, desbordes en celular y movimiento. Corre en cuatro escenarios: con base simulada, sin variables de Supabase, con Supabase colgado y con error de permisos. Tarda unos 12 minutos. `QA_ONLY="texto" npm run qa` corre solo las pruebas cuyo nombre contiene el texto. Además se usan `npx tsc --noEmit` y `npm run lint`. En el entorno de los agentes `npm run build` falla por Google Fonts bloqueado; la compilación real la confirma Vercel.

## Variables de entorno

`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ver `.env.example`; la clave `anon` es pública y la seguridad la dan las políticas RLS). Vercel además informa solo `VERCEL_PROJECT_PRODUCTION_URL` (para armar links) y `VERCEL_GIT_COMMIT_SHA` (versión en `/estado`).

## Quién hace qué

Matias decide y prueba lo publicado. Claude (planificador) ordena `BACKLOG.md`, reparte las tareas en carriles y aplica el SQL en Supabase. Tres agentes desarrolladores trabajan cada uno en su carril y su rama (`carril/explorar`, `carril/panel`, `carril/docs`) con un PR abierto; un agente integrador trae `main`, corre las pruebas, revisa y es el único que mergea. Todo cambio actualiza `BACKLOG.md` en el mismo PR. Ver `docs/carriles.md` y `AGENTS.md`.
