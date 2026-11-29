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

- Sitio de un negocio de ejemplo (`/site/glowesthetic`): inicio, servicios, elección de profesional, fecha y hora, y pantalla de confirmación.
- Dashboard: lista de turnos, nuevo turno, editar turno, y configuración de servicios y personal. Lee y escribe en Supabase.
- La portada (`/`) es una página de venta de TurnoFlow para negocios.

Pendiente (ver `BACKLOG.md`): directorio con varios negocios, que las reservas del sitio público se guarden, ingreso del dueño, estadísticas.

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

Abrir <http://localhost:3000>. Otros comandos: `npm run lint` y `npm run build`.

## Variables de entorno

Ver `.env.example`. Los valores van en `.env.local` (no se sube a GitHub) y en *Settings → Environment Variables* de Vercel.

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dirección del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (`anon`) de Supabase |

La clave `anon` es pública: la seguridad real depende de las políticas RLS de las tablas.

## Mapa de carpetas

| Carpeta | Qué hay |
|---|---|
| `app/page.tsx` | Portada |
| `app/site/[slug]/` | Sitio público de un negocio: inicio, servicios, reserva y confirmación |
| `app/dashboard/` | Panel del dueño: turnos, nuevo y editar turno, configuración |
| `data/` | Datos de ejemplo: negocio, catálogo de servicios y turnos |
| `lib/` | Conexión a Supabase (`supabase.ts`) y funciones de lectura/escritura (`storage.ts`) |
| `public/demo/` | Fotos de ejemplo |

## Cómo se trabaja

- Cada cambio va en una **rama** y se mergea a `main` con un **Pull Request**. Nadie hace push directo a `main`.
- Cada PR empieza con un resumen simple de qué puede hacer ahora la página y el link de Vercel para probarlo.
- Todo cambio actualiza `BACKLOG.md` en el mismo PR.
- Las reglas para los agentes automáticos están en [`AGENTS.md`](./AGENTS.md).
