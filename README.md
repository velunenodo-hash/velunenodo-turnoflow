# TurnoFlow

Sistema de turnos para negocios de cuidado personal (estética, uñas, masajes, etc.), pensado para ordenar las reservas que hoy llegan por WhatsApp.

La plataforma que reúne a los negocios se llama provisoriamente **Velune Nodo** (así aparece hoy en el encabezado del sitio). **TurnoFlow** es el sistema de turnos que usa cada negocio.

## Qué se quiere construir

Tres piezas:

1. **Directorio** (portada): muestra varios negocios y lleva al sitio de cada uno.
2. **Sitio de cada negocio** (`/site/[slug]`): el cliente final ve servicios y pide turno.
3. **Dashboard** (`/dashboard`): lo usa el dueño del negocio para ver y editar turnos, servicios y personal.

El orden de trabajo está en [`BACKLOG.md`](./BACKLOG.md).

## Qué hay hoy

- **Portada** (`/`): directorio con los negocios de ejemplo, buscador y filtro por rubro. Cada tarjeta lleva al sitio del negocio. El botón "Soy un negocio" lleva a `/ingresar` (pantalla provisoria en modo demo).
- **5 negocios de ejemplo** (ficticios), cada uno en `/site/<slug>`: `glowesthetic`, `manos-de-seda`, `calma-masajes`, `piel-suave` y `brisa-spa`. Cada sitio tiene inicio, servicios, elección de profesional, fecha y hora, y pantalla de confirmación.
- Dashboard: lista de turnos, nuevo turno, editar turno, y configuración de servicios y personal. Lee y escribe en Supabase.
- La página de venta de TurnoFlow para negocios está en `/negocios`.

Pendiente (ver `BACKLOG.md`): ingreso del dueño y dashboard por negocio, estadísticas, y que las reservas del sitio público se guarden (hoy no se guardan).

## Tecnologías

- [Next.js](https://nextjs.org) 16 (App Router), React 19 y TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com) para los datos (`@supabase/supabase-js`)
- Vercel para publicar. Cada Pull Request genera un link de prueba.

> Esta versión de Next.js tiene cambios respecto de lo conocido. Antes de escribir código, leer la guía correspondiente en `node_modules/next/dist/docs/`.

## Cómo correrlo en tu compu

```bash
npm install
cp .env.example .env.local   # y completar los valores
npm run dev
```

Abrir <http://localhost:3000>. Otros comandos: `npm run lint`, `npm run build` y `npm run qa` (prueba automática de todas las pantallas con un navegador; usa una base de datos simulada en `tests/`, no toca Supabase real).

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
| `app/page.tsx` | Portada: directorio de negocios |
| `app/negocios/` | Página de venta de TurnoFlow para negocios |
| `app/ingresar/` | Ingreso de negocios (provisorio, modo demo) |
| `app/components/` | Componentes compartidos (directorio con filtro) |
| `app/site/[slug]/` | Sitio público de un negocio: inicio, servicios, reserva y confirmación |
| `app/dashboard/` | Panel del dueño: turnos, nuevo y editar turno, configuración |
| `data/` | Datos de ejemplo: `businesses.ts` (los 5 negocios del sitio público), `business.ts` (negocio del dashboard) y turnos |
| `lib/` | Conexión a Supabase (`supabase.ts`) y funciones de lectura/escritura (`storage.ts`) |
| `public/demo/` | Fotos de Glow Esthetic y, en `public/demo/<slug>/`, ilustraciones de ejemplo de los otros negocios. Se reemplazan por fotos reales con el mismo nombre de archivo (o cambiando la ruta en `data/businesses.ts`) |

## Cómo se trabaja

- Cada cambio va en una **rama** y se mergea a `main` con un **Pull Request**. Nadie hace push directo a `main`.
- Cada PR empieza con un resumen simple de qué puede hacer ahora la página y el link de Vercel para probarlo.
- Todo cambio actualiza `BACKLOG.md` en el mismo PR.
- Las reglas para los agentes automáticos están en [`AGENTS.md`](./AGENTS.md).
