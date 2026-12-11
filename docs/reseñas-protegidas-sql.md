# Reseñas protegidas: reglas en la base (tarea 291)

**APLICADO el 11/12/2026 por el planificador, con okey de Matias (migración `resenas_protegidas_tarea_291`). Las 8 pruebas del documento pasaron sobre un turno de prueba que se deshizo.** Texto original: documento con SQL propuesto. Lo revisa y lo aplica Claude (el planificador) **solo con el okey de Matias**. El agente nunca toca la base.

## En pocas palabras

La tarea 290 saca de la pantalla los botones que permiten esconder una reseña (pasar un turno a "No asistió", cancelarlo o borrarlo). Pero un botón escondido no alcanza: alguien con la sesión del negocio podría llamar a la base directamente y hacer lo mismo. Este SQL pone **las mismas reglas dentro de la base**, para que valgan siempre, se use la página o no:

1. **Un turno con reseña queda congelado.** No se puede cambiar de estado, ni de fecha, ni de cliente, ni borrar. Lo único que se puede hacer es archivarlo (ocultarlo de la lista del panel) y responder la reseña.
2. **"Realizado" y "No asistió" se pueden corregir solo durante 30 minutos.** Pasado ese tiempo el turno queda cerrado. La hora la pone la base, no el teléfono del negocio, así que no se puede "atrasar el reloj".
3. **Borrar un turno nunca borra su reseña.** Si un turno tiene reseña, la base directamente no deja borrarlo.
4. **Cada cambio de estado queda anotado** (quién, cuándo, de qué a qué) en un historial que el negocio puede leer pero nadie puede editar.
5. **Sobre las reseñas, el negocio solo puede leer y responder.** No puede editarlas, ocultarlas ni borrarlas, y no ve el usuario interno de quien reseñó.

## Qué supone (revisar antes de aplicar)

- Ya están aplicados `docs/supabase-schema.md` (tablas `businesses`, `appointments`, función `is_business_owner`) y `docs/resenas.md` (tabla `reviews`, función `reply_to_review`, columnas `appointments.completed_at` y `appointments.no_show_at`). El panel ya usa todo eso, así que debería estar; el primer bloque del SQL lo comprueba y frena si falta algo.
- `appointments.status` toma los valores `pending`, `confirmed` y `cancelled`.
- `appointments.date` es una fecha o un texto `AAAA-MM-DD` (se convierte con `::date`). **Claude: confirmar el tipo con `list_tables` antes de aplicar.**
- Zona horaria de los negocios: Argentina (`America/Argentina/Buenos_Aires`).

## SQL propuesto (sin ejecutar)

Se puede correr más de una vez. **No borra ni modifica datos existentes:** solo agrega una columna, una tabla, funciones, triggers y permisos, y cambia la regla de la clave entre reseñas y turnos.

```sql
begin;

-- 0) Comprobar que existe lo que este SQL supone. Si falta algo, frena sin cambiar nada.
do $$
begin
  if to_regclass('public.reviews') is null then
    raise exception 'Falta la tabla reviews (docs/resenas.md). No se aplicó nada.';
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'appointments' and column_name = 'completed_at')
     or not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'appointments' and column_name = 'no_show_at') then
    raise exception 'Faltan las columnas completed_at / no_show_at en appointments. No se aplicó nada.';
  end if;
end $$;

-- 1) "Archivar" en lugar de "Eliminar": oculta el turno de la lista del panel, pero no lo borra.
alter table public.appointments add column if not exists archived_at timestamptz;

-- 2) Historial de cambios de estado de cada turno.
--    Sin clave hacia appointments a propósito: si un turno sin cerrar se borra,
--    su historial queda igual (y anota el borrado).
create table if not exists public.appointment_status_log (
  id bigint generated always as identity primary key,
  appointment_id bigint not null,
  business_id bigint not null references public.businesses (id) on delete cascade,
  changed_by uuid,                      -- auth.uid() de quien hizo el cambio (null = sistema o Supabase a mano)
  changed_at timestamptz not null default now(),
  field text not null check (field in ('status', 'completed', 'no_show', 'archived', 'deleted')),
  old_value text,
  new_value text
);
create index if not exists appointment_status_log_appt_idx
  on public.appointment_status_log (appointment_id, changed_at desc);
create index if not exists appointment_status_log_business_idx
  on public.appointment_status_log (business_id, changed_at desc);

alter table public.appointment_status_log enable row level security;

-- El dueño lee el historial de su negocio. No hay políticas de insert, update ni delete:
-- solo escribe el trigger (que corre con permisos propios) y nadie edita ni borra desde la página.
drop policy if exists "status_log: el dueño lee el de su negocio" on public.appointment_status_log;
create policy "status_log: el dueño lee el de su negocio" on public.appointment_status_log
  for select to authenticated using (public.is_business_owner(business_id));

revoke insert, update, delete, truncate on public.appointment_status_log from anon, authenticated;
grant select on public.appointment_status_log to authenticated;

-- 3) Regla principal: qué cambios acepta un turno.
create or replace function public.protect_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  has_review boolean;
  window_closed_done boolean;
  window_closed_noshow boolean;
  appt_day date;
begin
  select exists (select 1 from public.reviews r where r.appointment_id = old.id) into has_review;

  if tg_op = 'DELETE' then
    if has_review then
      raise exception 'Este turno tiene una reseña y no se puede borrar.' using errcode = 'P0001';
    end if;
    if old.completed_at is not null or old.no_show_at is not null then
      raise exception 'Un turno Realizado o No asistió no se borra: se archiva.' using errcode = 'P0001';
    end if;
    -- Un turno confirmado que ya pasó se puede reseñar (decisión del 2/12): tampoco se borra.
    appt_day := old.date::date;
    if old.status = 'confirmed'
       and appt_day < (now() at time zone 'America/Argentina/Buenos_Aires')::date then
      raise exception 'Un turno que ya pasó no se borra: se archiva.' using errcode = 'P0001';
    end if;
    insert into public.appointment_status_log (appointment_id, business_id, changed_by, field, old_value, new_value)
    values (old.id, old.business_id, auth.uid(), 'deleted', old.status, null);
    return old;
  end if;

  -- UPDATE --------------------------------------------------------------

  -- a) Con reseña: lo único que puede cambiar es archived_at.
  if has_review and (to_jsonb(new) - 'archived_at') is distinct from (to_jsonb(old) - 'archived_at') then
    raise exception 'Este turno tiene una reseña y no se puede cambiar.' using errcode = 'P0001';
  end if;

  -- b) La hora de "Realizado" y "No asistió" la pone la base (no se puede atrasar ni adelantar).
  if new.completed_at is not null and new.completed_at is distinct from old.completed_at then
    new.completed_at := now();
  end if;
  if new.no_show_at is not null and new.no_show_at is distinct from old.no_show_at then
    new.no_show_at := now();
  end if;

  -- c) Ventana de 30 minutos para corregir.
  window_closed_done   := old.completed_at is not null and now() > old.completed_at + interval '30 minutes';
  window_closed_noshow := old.no_show_at   is not null and now() > old.no_show_at   + interval '30 minutes';

  if window_closed_done and (
       new.completed_at is distinct from old.completed_at   -- deshacer "Realizado"
       or new.no_show_at is not null                         -- pasarlo a "No asistió"
       or new.status is distinct from old.status)            -- cancelarlo o cambiarle el estado
  then
    raise exception 'Pasaron más de 30 minutos desde que se marcó Realizado: el turno quedó cerrado.' using errcode = 'P0001';
  end if;

  if window_closed_noshow and (
       new.no_show_at is distinct from old.no_show_at        -- deshacer "No asistió"
       or new.completed_at is not null                       -- pasarlo a "Realizado"
       or new.status is distinct from old.status)
  then
    raise exception 'Pasaron más de 30 minutos desde que se marcó No asistió: el turno quedó cerrado.' using errcode = 'P0001';
  end if;

  -- d) Anotar en el historial lo que cambió.
  if new.status is distinct from old.status then
    insert into public.appointment_status_log (appointment_id, business_id, changed_by, field, old_value, new_value)
    values (old.id, old.business_id, auth.uid(), 'status', old.status, new.status);
  end if;
  if (new.completed_at is null) <> (old.completed_at is null) then
    insert into public.appointment_status_log (appointment_id, business_id, changed_by, field, old_value, new_value)
    values (old.id, old.business_id, auth.uid(), 'completed',
            case when old.completed_at is null then 'no' else 'sí' end,
            case when new.completed_at is null then 'no' else 'sí' end);
  end if;
  if (new.no_show_at is null) <> (old.no_show_at is null) then
    insert into public.appointment_status_log (appointment_id, business_id, changed_by, field, old_value, new_value)
    values (old.id, old.business_id, auth.uid(), 'no_show',
            case when old.no_show_at is null then 'no' else 'sí' end,
            case when new.no_show_at is null then 'no' else 'sí' end);
  end if;
  if (new.archived_at is null) <> (old.archived_at is null) then
    insert into public.appointment_status_log (appointment_id, business_id, changed_by, field, old_value, new_value)
    values (old.id, old.business_id, auth.uid(), 'archived',
            case when old.archived_at is null then 'no' else 'sí' end,
            case when new.archived_at is null then 'no' else 'sí' end);
  end if;

  return new;
end;
$$;

-- La función solo la usa el trigger: nadie la llama desde la página.
revoke all on function public.protect_appointment() from public, anon, authenticated;

drop trigger if exists appointments_protect_update on public.appointments;
create trigger appointments_protect_update
  before update on public.appointments
  for each row execute function public.protect_appointment();

drop trigger if exists appointments_protect_delete on public.appointments;
create trigger appointments_protect_delete
  before delete on public.appointments
  for each row execute function public.protect_appointment();

-- 4) Borrar un turno nunca borra su reseña: la clave pasa a RESTRICT (sin ON DELETE CASCADE).
--    Busca el nombre real de la clave en vez de suponerlo, la reemplaza y no toca ninguna fila.
do $$
declare fk_name text;
begin
  select c.conname into fk_name
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
   where c.conrelid = 'public.reviews'::regclass
     and c.contype = 'f'
     and c.confrelid = 'public.appointments'::regclass
     and a.attname = 'appointment_id'
   limit 1;
  if fk_name is not null then
    execute format('alter table public.reviews drop constraint %I', fk_name);
  end if;
end $$;

alter table public.reviews
  add constraint reviews_appointment_id_fkey
  foreign key (appointment_id) references public.appointments (id)
  on delete restrict on update restrict;

-- 5) Qué puede hacer el negocio con las reseñas: leer y responder. Nada más.
--    El público ve las publicadas (política que ya existe en docs/resenas.md).
--    El dueño además ve las suyas ocultadas por moderación, para saber que existen.
drop policy if exists "reviews: el dueño lee las de su negocio" on public.reviews;
create policy "reviews: el dueño lee las de su negocio" on public.reviews
  for select to authenticated using (public.is_business_owner(business_id));

-- Nadie edita ni borra directo (ni el negocio ni la clienta). Responder va por reply_to_review,
-- que solo cambia reply y replied_at. Ocultar (status = 'hidden') lo hace Matias en Supabase.
revoke insert, update, delete, truncate on public.reviews from anon, authenticated;

-- Leer sí, pero sin user_id: ni el público ni el negocio ven el usuario de quien reseñó.
revoke select on public.reviews from anon, authenticated;
grant select (id, business_id, appointment_id, display_name, service_name, rating, comment,
              status, reply, replied_at, created_at)
  on public.reviews to anon, authenticated;

commit;
```

## Cada regla, en lenguaje simple

| Regla | Qué pasa si alguien lo intenta |
|---|---|
| Turno con reseña: cambiar estado, fecha, cliente, "Realizado" o "No asistió" | La base responde "Este turno tiene una reseña y no se puede cambiar." y no guarda nada. |
| Turno con reseña: borrarlo | "Este turno tiene una reseña y no se puede borrar." Además la clave entre reseña y turno también lo impide (doble cerrojo). |
| Deshacer "Realizado" o pasarlo a "No asistió" o "Cancelado" después de 30 minutos | "…el turno quedó cerrado." Antes de los 30 minutos se puede corregir (por si se tocó por error). |
| Corregir "No asistió" después de 30 minutos | Igual: queda cerrado. |
| Marcar "Realizado" con una hora vieja o futura para estirar la ventana | La base ignora la hora que manda el teléfono y pone la suya. |
| Borrar un turno Realizado, No asistió o confirmado que ya pasó | No se puede: se **archiva** (`archived_at`). Sigue existiendo y puede recibir su reseña. |
| Borrar un turno futuro o pendiente sin cerrar | Se puede (errores de carga, pruebas). Queda anotado en el historial. |
| Editar o borrar el historial | Nadie puede desde la página. El negocio solo lo lee. |
| El negocio edita, oculta o borra una reseña | No tiene permiso. Solo responde. |
| Ver quién reseñó (usuario interno) | No se ve. Se ve solo el nombre abreviado ("Camila P."). |

## Riesgos y cosas a tener en cuenta

- **Borrar un negocio entero se complica.** Hoy borrar un negocio borra en cascada sus turnos. Con estas reglas, si algún turno tiene reseña o está cerrado, la base no deja borrar el negocio. Es lo que queremos (que un negocio no se "reinicie" para borrar sus reseñas), pero si Matias alguna vez necesita borrar un negocio de prueba, Claude lo hace a mano desde Supabase desactivando los triggers en esa sola operación. **Propuesta: no borrar negocios reales; despublicarlos.**
- **Turnos sin cerrar que ya pasaron:** el negocio todavía puede marcar "No asistió" a un turno pasado que nadie reseñó, dentro de los primeros 30 minutos de marcarlo. Eso ya está previsto en la decisión del 2/12: Matias revisa los negocios con un porcentaje raro de "No asistió" y el cliente puede usar "Reportar". El historial nuevo ayuda a ver esos casos.
- **La ventana de 30 minutos es fija en la base.** Si Matias la quiere cambiar (15 minutos, 1 hora), es un número en la función; hay que cambiarlo también en el panel (tarea 290).
- **Cambiar los permisos de lectura de `reviews`** (sin `user_id`) puede romper una consulta que pida `select *`. Hoy `lib/reviews.ts` pide columnas con nombre y no pide `user_id`, así que no se rompe. Si alguna pantalla nueva usa `select *` sobre reseñas, va a fallar: hay que nombrar las columnas.
- **Arreglos legítimos de Matias:** si un negocio se equivocó y pide corregir un turno cerrado, lo hace Claude con okey de Matias desde Supabase. El cambio queda anotado con `changed_by` vacío (sistema).
- **El panel tiene que mostrar bien estos errores.** Si la base rechaza un cambio, el panel hoy muestra un error genérico. La tarea 290 ya esconde los botones; conviene que el mensaje de la base ("…no se puede cambiar") se muestre tal cual si alguna vez llega.

## Cómo probarlo (Claude, después de aplicar)

Con un turno de prueba del negocio de ejemplo, no con datos reales de clientes:

1. **Con reseña:** elegir un turno con reseña y correr `update appointments set no_show_at = now() where id = <id>;` → tiene que fallar con "tiene una reseña". Lo mismo con `delete from appointments where id = <id>;`.
2. **Archivar con reseña:** `update appointments set archived_at = now() where id = <id>;` → tiene que funcionar y aparecer una fila `archived` en `appointment_status_log`.
3. **Ventana de 30 minutos:** en un turno sin reseña, marcar `completed_at = now()`, y enseguida volver a `null` → funciona. Para probar el vencimiento sin esperar: con el trigger desactivado, poner `completed_at = now() - interval '31 minutes'`, reactivarlo y probar deshacer → tiene que fallar.
4. **Hora puesta por la base:** `update appointments set completed_at = '2020-01-01' where id = <id sin cerrar>;` → la fila tiene que quedar con la hora de ahora, no con 2020.
5. **Borrado de la reseña:** intentar borrar un turno con reseña (incluso desactivando el trigger) → tiene que fallar por la clave `reviews_appointment_id_fkey`.
6. **Permisos:** con la sesión de un dueño, `update reviews set comment = 'x'` y `delete from reviews` → sin permiso. `select user_id from reviews` → sin permiso. Leer `appointment_status_log` de otro negocio → no trae nada.
7. **Panel:** abrir el panel real y comprobar que la lista de turnos, "Realizado", "No asistió" y responder reseñas siguen funcionando.

## Decisión para Matias

**¿Aplicamos estas reglas en la base?** Propuesta: **sí, junto con la tarea 290** (o apenas se mergee), porque sin ellas los botones escondidos se pueden saltear.

Dos detalles para que confirme:
- **Ventana de corrección:** 30 minutos (propuesta) u otro número.
- **Borrar turnos futuros sin cerrar:** se sigue pudiendo (propuesta, para errores de carga) o también pasan a "Archivar" siempre.

Lo aplica Claude, el planificador, con el okey de Matias. El agente no toca Supabase.
