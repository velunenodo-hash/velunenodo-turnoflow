# Reseñas y reputación: diseño

**Esto es solo un diseño (tarea 47).** No se cambió el código ni la base. El SQL de abajo **no se ejecutó en Supabase**: queda para que Matias y Claude (planificador) lo revisen y, si lo aprueban, lo aplica Claude. No se implementa nada hasta tener el okey de Matias.

## En pocas palabras

La idea de Matias: que cada negocio tenga **reputación visible**, como en Google Maps (estrellas, comentarios y respuestas del negocio), y que ser "Destacado" no dependa solo de pagar, sino también de un mínimo de calidad.

Decisiones que ya tomó Matias (1/12):
- El negocio **no puede borrar, editar ni pedir reseñas**: solo **responder**.
- Hay un botón **"Reportar"** que le llega al dueño de la plataforma (Matias).
- Para reseñar hay que **estar registrado** (con email y código) y **tener un turno realizado**.

## 1. Cómo funciona, paso a paso

1. El negocio marca el turno como **realizado** en su panel. Hoy los turnos solo pueden estar *pendiente*, *confirmado* o *cancelado*: hace falta un cuarto estado, "Realizado" (ver "Cambios en el código").
2. Al marcarlo, el panel arma un mensaje de WhatsApp para la clienta con un **link único** (`/resena/<código>`). Se arma con `lib/whatsapp.ts`, igual que los recordatorios: el negocio lo envía con un toque, la página no manda mensajes sola. El texto, que la clienta recibe de parte del negocio, sería: "¡Gracias por venir, {nombre}! ¿Nos contás cómo te fue? Dejá tu opinión acá: {link}".
3. La clienta abre el link. La página le pide su **email** y le manda un **código de 6 dígitos** (ingreso sin contraseña de Supabase Auth). Con el código queda registrada.
4. La página verifica que el turno del link esté **realizado** y que **todavía no tenga reseña**. Si es así, muestra el formulario; si no, lo explica ("Este turno ya tiene su reseña" o "El turno todavía no se marcó como realizado").
5. La clienta elige estrellas, escribe (si quiere) un comentario y envía. La reseña se publica enseguida.
6. El negocio la ve en su panel y puede **responderla**. Cualquiera puede **reportarla**.

Quien no tuvo un turno realizado no puede reseñar: el único camino es el link de un turno concreto.

## 2. Qué se pide en la reseña

- **Calificación** de 1 a 5 estrellas (obligatoria).
- **Comentario** opcional, hasta 600 caracteres.
- **Nombre que se muestra:** nombre y la inicial del apellido ("Camila P."). Se arma a partir del nombre con el que reservó; la clienta lo puede acortar, pero no ponerse otro nombre.
- No se pide teléfono ni se muestra el email. Nunca se publica el servicio exacto con la hora: solo el nombre del servicio ("Limpieza facial").

## 3. Qué se ve en el sitio del negocio

- **El promedio y la cantidad solo aparecen desde 3 reseñas** (por ejemplo "4,7 · 12 reseñas"). Antes de eso se ve "Todavía sin reseñas" o "Primeras opiniones", sin número: un promedio de una sola persona engaña.
- Debajo, los **últimos comentarios** (5 al principio, con "Ver más"), cada uno con estrellas, nombre, fecha, servicio y la **respuesta del negocio** si la hay.
- En las tarjetas de la portada y de `/negocios`, una línea corta con el promedio y la cantidad, también desde 3 reseñas.
- Los datos para buscadores (`aggregateRating`) se agregan **solo cuando hay reseñas reales**; hoy las pruebas automáticas exigen que no estén, justamente porque no hay datos reales, y habría que actualizarlas junto con la implementación.

## 4. Qué puede hacer el negocio

- **Puede:** leer sus reseñas, **responder** (una respuesta pública por reseña, que puede reescribir) y **reportar** una reseña que considere falsa o abusiva.
- **No puede:** borrar, editar, ocultar ni pedir reseñas a cambio de algo, ni elegir a quién se le pide. El panel solo arma el mensaje con el link cuando marca un turno como realizado; esa regla es la misma para todos los turnos.
- La respuesta del negocio y la reseña se ven juntas, con la fecha de cada una.

## 5. Corazones: solo para la galería

Los corazones son para las **fotos de la galería de trabajos** ("me gusta"), no para el servicio ni para el negocio. Así la reputación (estrellas) y el gusto por un trabajo (corazones) no se mezclan. Un "me gusta" no necesita turno, pero sí estar registrado (el mismo ingreso por email) para evitar votos repetidos. Esto es una **segunda etapa**: se puede dejar para después de las reseñas.

## 6. Tablas nuevas y SQL propuesto (sin ejecutar)

Se puede correr más de una vez. Supone las tablas `appointments` y `businesses` del documento `docs/supabase-schema.md` y la forma de `docs/cancelar-reserva.md` (mismo estilo de token). **Claude lo revisa y lo aplica; el agente nunca toca Supabase.**

```sql
begin;

create extension if not exists pgcrypto;

-- 1) Turnos: "realizado" y un código para el link de la reseña
alter table public.appointments add column if not exists completed_at timestamptz;
alter table public.appointments add column if not exists review_token uuid;
update public.appointments set review_token = gen_random_uuid() where review_token is null;
alter table public.appointments alter column review_token set default gen_random_uuid();
alter table public.appointments alter column review_token set not null;
create unique index if not exists appointments_review_token_key on public.appointments (review_token);

-- 2) Reseñas: una por turno
create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses(id),
  appointment_id bigint not null unique references public.appointments(id),
  user_id uuid not null references auth.users(id),
  display_name text not null check (char_length(display_name) between 1 and 40),
  service_name text,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 600),
  status text not null default 'published' check (status in ('published', 'hidden')),
  reply text check (reply is null or char_length(reply) <= 600),
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reviews_business_idx on public.reviews (business_id, created_at desc);

-- 3) Reportes: llegan solo al dueño de la plataforma
create table if not exists public.review_reports (
  id bigint generated always as identity primary key,
  review_id bigint not null references public.reviews(id),
  reporter_user_id uuid references auth.users(id),
  reporter_business_id bigint references public.businesses(id),
  reason text not null check (char_length(reason) between 3 and 300),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

-- 4) Permisos (RLS)
alter table public.reviews enable row level security;
alter table public.review_reports enable row level security;

-- Cualquiera lee las reseñas publicadas. Nadie escribe directo: se escribe con las funciones de abajo.
drop policy if exists "reviews: lectura pública de las publicadas" on public.reviews;
create policy "reviews: lectura pública de las publicadas" on public.reviews
  for select using (status = 'published');

-- Los reportes no los lee nadie desde la página (los ve Matias en Supabase).
-- Sin políticas, con RLS activada, quedan cerradas para el público y para los dueños.

-- 5) Crear la reseña: solo con sesión, solo del turno propio y ya realizado, una vez
create or replace function public.create_review(p_token uuid, p_rating int, p_comment text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  appt public.appointments%rowtype;
  who uuid := auth.uid();
  new_id bigint;
begin
  if who is null then raise exception 'Hace falta ingresar con tu email'; end if;
  select * into appt from public.appointments where review_token = p_token;
  if not found or appt.completed_at is null or appt.status = 'cancelled' then
    raise exception 'Este turno no se puede reseñar';
  end if;
  insert into public.reviews (business_id, appointment_id, user_id, display_name, service_name, rating, comment)
  select appt.business_id, appt.id, who,
         -- "Camila Pérez" → "Camila P."
         regexp_replace(trim(appt.customer), '^(\S+)\s+(\S).*$', '\1 \2.'),
         (select s.name from public.services s where s.id = appt.service_id),
         p_rating, nullif(trim(p_comment), '')
  returning id into new_id;
  return new_id;
end;
$$;

-- 6) Responder: solo el dueño del negocio y solo el texto de la respuesta
create or replace function public.reply_to_review(p_review_id bigint, p_reply text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare changed int;
begin
  update public.reviews r
     set reply = nullif(trim(p_reply), ''), replied_at = now()
   where r.id = p_review_id
     and exists (select 1 from public.businesses b where b.id = r.business_id and b.owner_id = auth.uid());
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

-- 7) Reportar: la clienta (con sesión) o el dueño del negocio reseñado
create or replace function public.report_review(p_review_id bigint, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Hace falta ingresar'; end if;
  insert into public.review_reports (review_id, reporter_user_id, reason)
  values (p_review_id, auth.uid(), trim(p_reason));
  return true;
end;
$$;

-- 8) Promedio por negocio: solo desde 3 reseñas
create or replace view public.business_ratings as
  select business_id, count(*)::int as total, round(avg(rating)::numeric, 1) as average
    from public.reviews
   where status = 'published'
   group by business_id
  having count(*) >= 3;

grant execute on function public.create_review(uuid, int, text) to authenticated;
grant execute on function public.reply_to_review(bigint, text) to authenticated;
grant execute on function public.report_review(bigint, text) to authenticated;
grant select on public.business_ratings to anon, authenticated;

commit;
```

Cosas que el SQL deja a propósito:
- No hay política de `update` ni `delete` sobre `reviews`: **ni la clienta ni el negocio pueden editar o borrar**. Solo las funciones cambian algo, y solo lo que corresponde. Ocultar una reseña (`status = 'hidden'`) lo hace Matias a mano en Supabase.
- Marcar un turno como realizado lo hace el dueño con la política que ya existe sobre sus turnos (`appointments: el dueño gestiona los suyos`).
- `review_token` solo lo ve el dueño del turno (el negocio) y la clienta que recibe el link; la lectura pública de turnos sigue cerrada.
- Falta decidir si `reply_to_review` debe poder usarse solo una vez (hoy se puede reescribir).
- Para que el ingreso con código por email funcione hay que **activar el ingreso por email sin contraseña** en Supabase Auth y revisar la plantilla del correo (en español).

## 7. Cómo evitar reseñas falsas, spam y abuso

- **Un turno realizado, una reseña** (restricción `unique` en la base). Sin turno no hay link.
- **Registro con email verificado** para dejar o reportar una reseña: no se puede reseñar anónimamente ni repetir con cuentas sin correo.
- **El dueño no puede reseñarse a sí mismo**: la función no aplica si el email de la sesión es el del dueño del negocio (se agrega al implementar).
- **Turnos de mentira:** un negocio podría cargar turnos falsos, marcarlos realizados y reseñarse con emails inventados. Mitigación: el link se manda por WhatsApp a un teléfono real, un mismo email no puede reseñar muchos negocios nuevos en poco tiempo, y los reportes más un vistazo de Matias a los negocios con muchas reseñas nuevas juntas.
- **Límite de ritmo:** a lo sumo 3 reseñas por cuenta por día y 600 caracteres por comentario.
- **Filtro de lenguaje:** un control simple de insultos y links (no se permiten URLs ni teléfonos en el comentario).
- **Moderación:** los reportes caen en `review_reports`. Matias los revisa (idealmente una vez por día) y decide: dejar, o ocultar (`status = 'hidden'`). Se avisa a quien reportó. Reglas de moderación escritas y visibles: se oculta lo que tiene insultos, datos personales, publicidad o no trata del servicio; **no** se oculta una opinión negativa solo por ser negativa.
- El negocio **no puede pedir que se borre** una reseña mala: solo reportar si rompe las reglas.

## 8. Cambios en privacidad y consentimiento

Hoy los textos de `/privacidad` y `/terminos` dicen qué datos se guardan al reservar. Habría que sumar, **revisado por un abogado** (igual que el resto de los textos legales):
- Qué datos se guardan al reseñar: email, nombre abreviado, calificación, comentario y fecha.
- Que la reseña es **pública** y que el nombre se muestra abreviado.
- Cuánto tiempo se guarda y cómo pedir que se borre una reseña propia (por email al contacto de la plataforma).
- Que el negocio **recibe** el nombre y la reseña, y que el email **no** se le muestra.
- El mensaje de WhatsApp con el link es del negocio y la clienta puede ignorarlo; no se la anota en ninguna lista de difusión.
- En el formulario, una casilla: "Acepto que mi reseña se publique con mi nombre abreviado".

## 9. Cómo se conecta con "Destacado"

Hoy `featured` es un dato fijo en `data/businesses.ts` y más adelante dependerá del plan. Propuesta: para estar en el carrusel hay que cumplir **las dos cosas**: tener el plan que incluye "Destacado" **y** un mínimo de calidad: **promedio de 4,0 o más con al menos 5 reseñas**. Mientras un negocio tenga menos de 5 reseñas (por ejemplo, uno nuevo), entra igual por un período de gracia de 60 días. Si baja del mínimo, deja de aparecer en el carrusel (sigue en la lista) y se le avisa. Los números son una propuesta para decidir con Matias.

## 10. Tareas chicas para implementarlo, en orden

1. SQL: columnas de turnos, tablas, funciones y vista (Claude lo aplica con okey de Matias).
2. Panel: estado "Realizado" en un turno y botón "Pedir reseña por WhatsApp" que arma el mensaje con el link (se pueden sumar pruebas en `tests/qa.mjs` y datos de ejemplo en `tests/mock-supabase.mjs`).
3. Página `/resena/<código>`: ingreso por email con código, formulario de estrellas y comentario, pantallas de "ya tiene reseña" y "gracias".
4. Sitio del negocio: promedio y cantidad (desde 3), lista de comentarios con "Ver más" y respuestas.
5. Portada y `/negocios`: línea con promedio y cantidad en las tarjetas.
6. Panel: pestaña o sección "Reseñas" para leer y responder, y botón "Reportar".
7. Botón "Reportar" para el público, con motivo.
8. Textos de privacidad y términos (con revisión profesional).
9. Reglas de "Destacado" con calificación mínima.
10. Corazones en la galería (segunda etapa).

Cada tarea incluye sus pruebas automáticas y actualiza `BACKLOG.md`, como siempre.

## 11. Riesgos y preguntas para Matias

**Riesgos**
- **Pocas reseñas al principio:** con pocos negocios y pocos clientes, la mayoría de las fichas mostrarán "Todavía sin reseñas" por un tiempo. No hay que prometer cifras.
- **Fricción:** pedir email y código baja la cantidad de reseñas (a cambio de menos reseñas falsas). Hay que medir cuántas clientas completan el paso.
- **Reseñas negativas y enojo de los negocios:** la regla de que no se pueden borrar se tiene que explicar bien al dar de alta a un negocio (la guía para dueños tendría que decirlo).
- **Trabajo de moderación:** alguien (Matias) tiene que mirar los reportes con regularidad.
- **Datos personales:** se guardan emails de clientas; hay que cuidar permisos y cumplir con la normativa de datos personales.
- **Un negocio puede marcar "Realizado" a turnos que no ocurrieron** (ver sección 7).

**Preguntas**
1. ¿Quién modera los reportes, con qué frecuencia y con qué reglas escritas?
2. ¿Una clienta puede editar o borrar su propia reseña? Propuesta: no editar; borrar sí, escribiendo al contacto.
3. ¿Las reseñas se publican enseguida o pasan antes por una revisión? Propuesta: enseguida.
4. ¿Mínimo para "Destacado": 4,0 con 5 reseñas y 60 días de gracia, o otros números?
5. ¿El link de reseña vence? Propuesta: 30 días después del turno.
6. ¿Las reseñas de turnos anteriores a que existiera la función se pueden pedir? Propuesta: solo de turnos realizados desde que se active.
7. ¿Los corazones de la galería van en la primera etapa o después?
8. ¿Se les cobra algo a los negocios por tener reseñas? Propuesta: no, es parte de la página.

## Cambio decidido el 2/12/2026: quién puede reseñar

Para evitar que el negocio elija solo a los clientes contentos, **un turno se puede reseñar automáticamente** cuando está confirmado y ya pasó su hora (más la duración del servicio), salvo que el negocio lo marque como **"No asistió"** (columna `appointments.no_show_at`). Los turnos cancelados no se pueden reseñar. El link vence a los 30 días. El paso "Realizado" ya no es necesario para reseñar. Control de abusos: Matias revisa los negocios con un porcentaje anormal de "No asistió" y el cliente puede usar "Reportar".

