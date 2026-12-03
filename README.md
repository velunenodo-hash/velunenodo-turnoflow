# TurnoFlow

Sistema de turnos para negocios de cuidado personal (estética, uñas, masajes, etc.), pensado para ordenar las reservas que hoy llegan por WhatsApp.

La plataforma que reúne a los negocios se llama provisoriamente **Velune Nodo** (así aparece hoy en el encabezado del sitio). **TurnoFlow** es el sistema de turnos que usa cada negocio.

## Qué hay hoy

- **Portada** (`/`): directorio con buscador, filtros y orden. Además hay un modo para mirar negocios a pantalla completa (`/explorar`), guardados con corazón (`/guardados`), «Mis turnos» (`/mis-turnos`) y páginas por rubro y barrio.
- **9 negocios de ejemplo** (ficticios), cada uno en `/site/<slug>`: `glowesthetic`, `manos-de-seda`, `calma-masajes`, `piel-suave`, `brisa-spa`, `barberia-don-ciro`, `tijera-viva`, `estudio-lima` y `centro-raiz`. Cada sitio tiene inicio, servicios y reserva. Las reservas **se guardan** en Supabase como turnos pendientes.
- **Panel del dueño** (`/dashboard/<slug>`, ingreso en `/ingresar`): turnos de hoy y de la semana, clientes, estadísticas, servicios y personal, link y cartel con QR, imágenes para redes y mensajes de WhatsApp.
- **Páginas informativas:** `/negocios` y `/para-negocios` (para dueños), `/planes` (borrador), `/para-clientes`, `/terminos` y `/privacidad` (borradores a revisar).

El nombre de la plataforma es provisorio. Lo que falta está en [`BACKLOG.md`](./BACKLOG.md).

## Tecnologías

- [Next.js](https://nextjs.org) 16 (App Router), React 19 y TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com) para los datos (`@supabase/supabase-js`)
- Vercel para publicar. Cada Pull Request genera un link de prueba.

> Esta versión de Next.js tiene cambios respecto de lo conocido. Antes de escribir código, leer la guía correspondiente en `node_modules/next/dist/docs/`.

## Cómo correrlo en tu compu

Hace falta [Node.js](https://nodejs.org) 22.18 o más nuevo y Git.

```bash
git clone https://github.com/velunenodo-hash/velunenodo-turnoflow
cd velunenodo-turnoflow
npm install
cp .env.example .env.local   # completar con los datos de Supabase (se puede dejar vacío)
npm run dev
```

Abrir <http://localhost:3000>. **Sin las variables de Supabase** la página funciona con datos de ejemplo, pero no se puede ingresar al panel como dueño ni guardar reservas. Los valores y las cuentas de dueños los da quien administra el proyecto.

## Cómo probar los cambios

```bash
npx tsc --noEmit   # tipos
npm run lint       # estilo y errores comunes
npm run qa         # prueba automática en un navegador
npm run build      # compilación como en Vercel (necesita internet para las tipografías)
```

`npm run qa` levanta la aplicación y una base **simulada** (`tests/mock-supabase.mjs`): no necesita claves ni toca Supabase. La primera vez hay que bajar el navegador con `npx playwright-core install chromium` (o indicar uno ya instalado con `CHROMIUM_PATH`). La corrida completa tarda bastante; para correr solo algunas pruebas, por nombre:

```bash
QA_ONLY="Reserva|Panel en 390px" npm run qa
```

Usa los puertos 3199 y 4399 (se cambian con `QA_APP_PORT` y `QA_MOCK_PORT`). No correrla a la vez que `npm run dev` en la misma carpeta.

## Variables de entorno

Ver `.env.example`. Los valores van en `.env.local` (no se sube a GitHub) y en *Settings → Environment Variables* de Vercel.

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dirección del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (`anon`) de Supabase |

La clave `anon` es pública: la seguridad real depende de las políticas RLS de las tablas.

## Mantener Supabase despierto

El proyecto gratis de Supabase se pausa tras 7 días sin actividad. Para evitarlo, `vercel.json` programa un cron que una vez por día llama a `/api/keepalive`, que lee un negocio de la base. Responde `{ "ok": true }`, o `{ "ok": false, "reason": "..." }` si no hay base o falló. Los crons de Vercel solo corren en producción (no en las vistas previas). Si el proyecto ya está pausado, hay que reanudarlo a mano desde supabase.com/dashboard.

## Mapa de carpetas

| Carpeta | Qué hay |
|---|---|
| `app/` | Las pantallas (cada carpeta con `page.tsx` es una dirección) y `app/components/` |
| `data/` | Datos de ejemplo: `businesses.ts` (los negocios del sitio público) y los del panel |
| `lib/` | La lógica: Supabase, reservas, horarios, WhatsApp, QR, formatos |
| `public/` | Imágenes, música, íconos y la pantalla sin conexión |
| `tests/` | La prueba automática y la base simulada |
| `docs/` | Diseños, SQL propuesto y guías. Empezar por [`docs/arquitectura.md`](./docs/arquitectura.md) |

## Cómo se trabaja

- Cada cambio va en una **rama** y llega a `main` con un **Pull Request**. Nadie hace push directo a `main`.
- Cada PR empieza con un resumen simple de qué puede hacer ahora la página y el link de Vercel para probarlo.
- Todo cambio actualiza `BACKLOG.md` en el mismo PR.
- Hay agentes programados organizados en **carriles** (explorar, panel y docs), cada uno con su rama `carril/<nombre>`, y un **integrador** que es el único que mergea. Ver [`docs/carriles.md`](./docs/carriles.md).
- La base de datos la modifica solo el planificador, a partir del SQL escrito en `docs/`. Las reglas para los agentes están en [`AGENTS.md`](./AGENTS.md).
