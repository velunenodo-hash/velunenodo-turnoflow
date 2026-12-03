# Plan gratis y límites: SQL propuesto

**Tarea 160. Solo documento: el SQL no se ejecutó.** Lo revisa y aplica Claude (planificador). Escrito a partir de los documentos del repo, sin mirar la base real. Solo agrega cosas: no borra ni cambia turnos ni negocios.

## En pocas palabras

- Cada negocio tiene un **plan**: `gratis` (el de todos al empezar) o `pago`. Solo Matias lo cambia.
- El plan gratis permite **50 turnos por mes**. El pago no tiene tope.
- Cuando un negocio gratis llega al tope, **las reservas online de ese mes se rechazan** con un aviso claro. El dueño puede seguir cargando turnos desde su panel.
- El panel puede mostrar "12 de 50 turnos este mes".

Decisiones de Matias (2/12): modelo mixto, plan gratis permanente, "Destacado" como premio por reseñas, sin comisión por turno. El número 50 es la propuesta del backlog y se cambia en una sola línea.

**Antes de aplicar:** los negocios que ya existen quedan en `gratis`. Si alguno (por ejemplo Glow) no debe tener tope, pasarlo a `pago` en el mismo momento (ver "Cambiar de plan").

## Qué hace cada parte

1. **Columna `businesses.plan`.** Dice qué plan tiene cada negocio. Los dueños la pueden leer pero no editar: la base solo les deja cambiar descripción, WhatsApp, dirección y color (`docs/editar-pagina.md`), y `plan` no está en esa lista.
2. **Tabla `plan_limits`.** Un renglón por plan con su tope. Vacío significa "sin tope". Cualquiera la lee; nadie la escribe desde la página.
3. **Conteo del mes.** Cuenta los turnos no cancelados cuya **fecha del turno** cae en un mes. "Este mes" se calcula con la hora de Argentina.
4. **Control al crear un turno.** Antes de guardar una reserva del público, la base cuenta cuántas hay en el mes de ese turno. Si ya se llegó al tope, la rechaza con el código `limite_mensual_alcanzado`. No frena: negocios pagos, turnos que carga el propio dueño, ni lo que se hace desde Supabase.
5. **Lectura para el panel.** Devuelve plan, turnos usados y tope. Solo la puede pedir el dueño del negocio.

## SQL propuesto (sin ejecutar)

Se puede correr más de una vez. Usa `is_business_owner` de `docs/supabase-schema.md`.

```sql
begin;

-- 1) Plan de cada negocio
alter table public.businesses add column if not exists plan text not null default 'gratis';
alter table public.businesses drop constraint if exists businesses_plan_valido;
alter table public.businesses add constraint businesses_plan_valido check (plan in ('gratis', 'pago'));

-- Por las dudas: los dueños no crean ni borran negocios, y no tocan "plan".
-- (La lista de columnas editables la define docs/editar-pagina.md; no agregar "plan".)
revoke insert, delete on public.businesses from anon, authenticated;
-- Freno de seguridad: si alguien pudiera editar TODA la tabla, también podría editar "plan".
-- En ese caso no se aplica nada: primero hay que correr el SQL de docs/editar-pagina.md.
do $$
begin
  if has_table_privilege('authenticated', 'public.businesses', 'UPDATE')
     or has_table_privilege('anon', 'public.businesses', 'UPDATE') then
    raise exception 'businesses permite editar todas las columnas: aplicar antes docs/editar-pagina.md';
  end if;
end;
$$;

-- 2) Topes por plan (null = sin tope)
create table if not exists public.plan_limits (
  plan text primary key check (plan in ('gratis', 'pago')),
  turnos_por_mes integer check (turnos_por_mes is null or turnos_por_mes >= 0)
);
insert into public.plan_limits (plan, turnos_por_mes) values ('gratis', 50), ('pago', null)
on conflict (plan) do nothing;

alter table public.plan_limits enable row level security;
revoke all on public.plan_limits from anon, authenticated;
grant select on public.plan_limits to anon, authenticated;
drop policy if exists "plan_limits: lectura pública" on public.plan_limits;
create policy "plan_limits: lectura pública" on public.plan_limits
  for select to anon, authenticated using (true);

-- 3) Turnos no cancelados de un negocio en un mes ('AAAA-MM'; por defecto, el mes actual en Argentina).
--    Es de uso interno: nadie la llama desde la página.
create or replace function public.monthly_booking_count(p_business_id bigint, p_month text default null)
returns integer
language sql stable security definer set search_path = public
as $$
  select count(*)::int
  from public.appointments a
  where a.business_id = p_business_id
    and a.status <> 'cancelled'
    and left(a.date, 7) = coalesce(p_month, to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'));
$$;
revoke execute on function public.monthly_booking_count(bigint, text) from public, anon, authenticated;

-- 4) Control al crear un turno
create or replace function public.enforce_plan_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_limit integer;
begin
  -- Solo se controla lo que llega desde la página (no lo que se carga a mano en Supabase).
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') then return new; end if;
  -- El dueño puede cargar turnos en su panel sin tope.
  if auth.uid() is not null and public.is_business_owner(new.business_id) then return new; end if;
  if new.status = 'cancelled' then return new; end if;

  select l.turnos_por_mes into v_limit
  from public.businesses b
  join public.plan_limits l on l.plan = b.plan
  where b.id = new.business_id;
  if v_limit is null then return new; end if;  -- plan sin tope

  -- Dos reservas al mismo tiempo no pueden pasar las dos el último lugar.
  perform pg_advisory_xact_lock(hashtext('plan_limit'), new.business_id::int);

  if public.monthly_booking_count(new.business_id, left(new.date, 7)) >= v_limit then
    raise exception 'limite_mensual_alcanzado'
      using hint = 'Este negocio ya completó sus reservas online de ese mes.';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_plan_limit() from public, anon, authenticated;

drop trigger if exists appointments_plan_limit on public.appointments;
create trigger appointments_plan_limit
  before insert on public.appointments
  for each row execute function public.enforce_plan_limit();

-- 5) "Usados / límite" para el panel (solo el dueño)
create or replace function public.booking_usage(p_business_id bigint)
returns table (plan text, used integer, monthly_limit integer)
language sql stable security definer set search_path = public
as $$
  select b.plan, public.monthly_booking_count(b.id), l.turnos_por_mes
  from public.businesses b
  left join public.plan_limits l on l.plan = b.plan
  where b.id = p_business_id and public.is_business_owner(b.id);
$$;
revoke execute on function public.booking_usage(bigint) from public, anon;
grant execute on function public.booking_usage(bigint) to authenticated;

commit;
```

## Cambiar de plan (solo Matias o Claude, desde Supabase)

```sql
update public.businesses set plan = 'pago' where slug = '<direccion>';
-- Cambiar el tope del plan gratis:
update public.plan_limits set turnos_por_mes = 50 where plan = 'gratis';
```

## Cómo probar que quedó bien

| Prueba | Resultado esperado |
|---|---|
| Con la sesión de un dueño, intentar cambiar `plan` | La base responde "permiso denegado" |
| Poner el tope gratis en 1, reservar dos veces el mismo mes desde el sitio | La primera entra; la segunda da `limite_mensual_alcanzado` |
| Con el tope alcanzado, cargar un turno desde el panel del dueño | Entra |
| Pasar el negocio a `pago` y reservar otra vez | Entra |
| Cancelar un turno y reservar | Entra (los cancelados no cuentan) |
| `booking_usage` con la sesión de otro dueño | No devuelve nada |

Al terminar, volver el tope a 50 y cancelar los turnos de prueba. Para confirmar que `plan` no es editable:

```sql
select column_name from information_schema.column_privileges
where table_schema = 'public' and table_name = 'businesses'
  and grantee = 'authenticated' and privilege_type = 'UPDATE';
-- "plan" no tiene que aparecer
```

## Para tener en cuenta

- **Reservas falsas:** cualquiera puede crear turnos pendientes y gastar el cupo de un negocio. El dueño los cancela y el cupo se libera. Si pasa seguido, habrá que contar solo confirmados o sumar un control contra robots.
- **Mensaje al cliente:** hasta la tarea 163, el sitio muestra el aviso genérico "No pudimos guardar tu reserva".
- **Panel:** la tarea 162 tiene que tratar "la columna no existe" como plan pago.
- **Para volver atrás:** `drop trigger appointments_plan_limit on public.appointments;` desactiva el tope sin borrar nada.
