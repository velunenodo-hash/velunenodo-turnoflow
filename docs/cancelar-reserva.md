# Cancelar o reprogramar una reserva: diseño y SQL

**Esto es solo un diseño (tarea 85).** No se cambió el código ni la base. El SQL **no se ejecutó en Supabase**: lo aplica Claude (planificador) después de revisarlo. Se escribió a partir de `docs/supabase-schema.md`.

## En pocas palabras

Hoy el cliente no puede cancelar ni cambiar su turno desde la página: tiene que escribirle al negocio (así lo dicen las preguntas frecuentes). La idea es darle, al reservar, un **link único y secreto** (con un código largo, el "token") para cancelar o pedir un cambio, sin registrarse ni poner clave.

## Cómo funcionaría

1. Al crear el turno, la base genera un token al azar y lo guarda en el turno. Solo quien reservó lo recibe, en la pantalla "Reserva confirmada" y en el mensaje de WhatsApp o el calendario que se comparte con quien reservó.
2. El link es `/turno/<token>`. Muestra el negocio, el servicio, el día y la hora, y dos botones: **Cancelar mi turno** y **Pedir otro horario**.
3. **Cancelar** pone el turno en estado `cancelled` (el horario queda libre) y el negocio lo ve en su panel como cancelado.
4. **Pedir otro horario** no mueve el turno solo: deja una nota para el negocio ("la clienta pidió cambiar") y le muestra un botón de WhatsApp con el mensaje armado. Mover turnos solos queda para una etapa posterior.
5. Si el turno ya pasó o ya está cancelado, la pantalla lo dice y no ofrece nada.

## SQL

Se puede correr más de una vez. Supone `appointments` con `business_id` y `service_id` (bigint), y `date` y `time` guardados como texto, igual que los usa `taken_slots` (`docs/supabase-tarea-10.sql`).

```sql
begin;

create extension if not exists pgcrypto;

-- Un token por turno, generado por la base. Los turnos anteriores también reciben el suyo.
alter table public.appointments add column if not exists cancel_token uuid;
alter table public.appointments add column if not exists change_requested_at timestamptz;

update public.appointments set cancel_token = gen_random_uuid() where cancel_token is null;
alter table public.appointments alter column cancel_token set default gen_random_uuid();
alter table public.appointments alter column cancel_token set not null;
create unique index if not exists appointments_cancel_token_key on public.appointments (cancel_token);

-- Datos del turno para el link: solo con el token, y nunca el teléfono ni el token de otros.
create or replace function public.booking_by_token(p_token uuid)
returns table (business_id bigint, service_id bigint, date text, "time" text, status text, change_requested boolean)
language sql
security definer
set search_path = public
as $$
  select a.business_id, a.service_id, a.date, a.time, a.status, a.change_requested_at is not null
  from public.appointments a
  where a.cancel_token = p_token;
$$;

-- Cancelar: solo si el turno es futuro y no está cancelado. Devuelve true si cambió algo.
create or replace function public.cancel_booking(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare changed int;
begin
  update public.appointments
     set status = 'cancelled'
   where cancel_token = p_token
     and status <> 'cancelled'
     and (date::date + time::time) > (now() at time zone 'America/Argentina/Buenos_Aires');
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

-- Pedir cambio: marca el turno para que el negocio lo vea.
create or replace function public.request_change(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare changed int;
begin
  update public.appointments
     set change_requested_at = now()
   where cancel_token = p_token
     and status <> 'cancelled'
     and (date::date + time::time) > (now() at time zone 'America/Argentina/Buenos_Aires');
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

revoke all on function public.booking_by_token(uuid), public.cancel_booking(uuid), public.request_change(uuid) from public;
grant execute on function public.booking_by_token(uuid), public.cancel_booking(uuid), public.request_change(uuid) to anon, authenticated;

commit;
```

### Cuidados

- **El token no puede leerse por la API pública:** la política de lectura de `appointments` solo deja ver turnos al dueño. Falta verificar que `anon` no pueda hacer `select cancel_token` (con la RLS actual no puede ver ninguna fila). Comprobarlo después de aplicar.
- **El dueño sí ve el token** al leer sus turnos con `select *`. Es inocuo (es su propio turno), pero el panel no debería mostrarlo.
- **Enumerar tokens no es práctico** (UUID aleatorio de 122 bits), pero conviene limitar intentos si algún día se nota abuso.
- Antes de aplicar, confirmar los tipos reales de `date` y `time` (el SQL los trata como texto con formato `AAAA-MM-DD` y `HH:MM`).
- La zona horaria usada es la de Argentina, igual que el resto del sitio.

## Textos propuestos

- Título: "Tu turno" · "Glow Esthetic · Uñas Soft Gel · martes 8 de diciembre, 10:00".
- Botones: "Cancelar mi turno" · "Pedir otro horario".
- Confirmación antes de cancelar: "¿Cancelás este turno? Vas a liberar el horario para otra persona."
- Después de cancelar: "Listo, tu turno quedó cancelado. Si querés elegir otro horario, podés reservar de nuevo."
- Después de pedir cambio: "Le avisamos al negocio. Escribile por WhatsApp para acordar el nuevo horario." (botón de WhatsApp con el mensaje armado).
- Turno pasado o cancelado: "Este turno ya pasó o fue cancelado. Si necesitás ayuda, escribile al negocio."
- Link inválido: "No encontramos este turno. Revisá que el link esté completo."
- Preguntas frecuentes (`BusinessInfo`): cambiar "Desde esta página no se cancela" por "Podés cancelar o pedir un cambio desde el link que recibiste al reservar".

## Cambios de código que vendrían después

1. `lib/bookings.ts` devuelve el token al crear el turno (pidiendo la fila creada).
2. Pantalla `/turno/[token]` que usa las tres funciones.
3. El token en la pantalla de confirmación, el `.ics` y el mensaje de WhatsApp.
4. En el panel, el turno con cambio pedido muestra un aviso, y el de cancelado se ve como hoy.
5. Pruebas en `tests/qa.mjs` y en la base simulada.

## Preguntas para Matias

1. ¿Hasta cuándo se puede cancelar? Este diseño permite hasta la hora del turno; muchos negocios prefieren un mínimo (por ejemplo, 2 horas antes) o cobran la seña si se cancela tarde.
2. ¿El negocio tiene que poder desactivar la cancelación online?
3. ¿Hace falta avisarle al negocio cuando un cliente cancela (por ejemplo, un WhatsApp o un correo), o alcanza con verlo en el panel?
4. ¿Querés que "Pedir otro horario" mueva el turno solo en una segunda etapa?
5. Hoy el cliente deja el teléfono: ¿el link se manda por WhatsApp desde el negocio, o solo se muestra en pantalla?
