# Código por email para reservar sin cuenta y límites anti-abuso: SQL propuesto

**Tarea 237. Solo documento: no se ejecutó nada.** Lo revisa Claude (planificador) y, con okey de Matias, lo aplica. Sale de `docs/reservas-falsas.md` (opciones 1 y 2). Escrito a partir de los documentos del repo, sin mirar la base real. Solo agrega cosas: no borra ni cambia turnos.

## En pocas palabras

- **Para todos los negocios:** un mismo teléfono (o email) puede tener hasta **3 turnos futuros activos** en un negocio. Lo controla la base.
- **Por negocio, apagado al empezar:** "Pedir código". El cliente escribe su email, recibe 6 dígitos y con eso confirma. No crea cuenta.
- El código vence a los **10 minutos**, admite **5 intentos** y se guarda cifrado (hash), nunca en claro.
- El dueño sigue cargando turnos desde su panel sin código y sin estos límites.

## Cómo viaja una reserva con código

1. La página le pide un código a **nuestro servidor** (no a la base).
2. El servidor llama a `pedir_codigo_reserva` con la clave secreta, recibe el código y lo manda por email.
3. El cliente lo escribe. La página llama a `crear_turno_verificado`, que valida el código y crea el turno en un solo paso.
4. En los negocios con código, la base rechaza la creación directa del turno.

El navegador nunca puede ejecutar `pedir_codigo_reserva`: si pudiera, leería el código sin tener el email.

## Antes de aplicar

Confirmar que `appointments.date` y `time` son texto, y que existen las columnas usadas:

```sql
select table_name, column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name in ('appointments', 'businesses', 'services', 'staff')
order by 1, ordinal_position;
```

- Si ya se aplicó `docs/alta-de-negocios.md`, en `crear_turno_verificado` sumar las condiciones de esa política: negocio `published` y la combinación en `staff_services` (la función se salta las políticas, así que las repite).
- Si ya se aplicó el cambio de `docs/seguridad.md` que limita las columnas que lee un visitante, el `grant select (pedir_codigo)` de abajo es necesario. Si no, no molesta.

## SQL

```sql
begin;

-- 1) Columnas nuevas. "pedir_codigo" nace apagado.
alter table public.businesses   add column if not exists pedir_codigo boolean not null default false;
alter table public.appointments add column if not exists customer_email text;

-- El dueño puede prender y apagar la opción; el visitante la puede leer para mostrar el campo.
grant update (pedir_codigo) on public.businesses to authenticated;
grant select (pedir_codigo) on public.businesses to anon;

alter table public.appointments drop constraint if exists appointments_email_formato;
alter table public.appointments add constraint appointments_email_formato
  check (customer_email is null or (char_length(customer_email) <= 120 and customer_email ~ '^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$'));

-- 2) Códigos. Nadie los lee ni escribe desde la página: RLS activada y SIN políticas.
create table if not exists public.booking_codes (
  id          uuid primary key default gen_random_uuid(),
  business_id bigint not null references public.businesses (id) on delete cascade,
  email       text not null,
  code_hash   text not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '10 minutes',
  attempts    smallint not null default 0,
  used_at     timestamptz
);
alter table public.booking_codes enable row level security;
revoke all on public.booking_codes from public, anon, authenticated;

create index if not exists booking_codes_email_idx    on public.booking_codes (email, created_at desc);
create index if not exists booking_codes_business_idx on public.booking_codes (business_id, created_at desc);
create index if not exists booking_codes_created_idx  on public.booking_codes (created_at);
create index if not exists appointments_phone_idx
  on public.appointments (business_id, (regexp_replace(customer_phone, '\D', '', 'g')));
create index if not exists appointments_email_idx
  on public.appointments (business_id, lower(customer_email));

-- 3) Turnos futuros activos de un contacto en un negocio (uso interno).
create or replace function public.turnos_activos_contacto(p_business_id bigint, p_phone text, p_email text)
returns integer
language sql stable security definer set search_path = public
as $$
  select count(*)::int
  from public.appointments a
  where a.business_id = p_business_id
    and a.status in ('pending', 'confirmed')
    and a.date >= to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD')
    and (
      regexp_replace(a.customer_phone, '\D', '', 'g') = nullif(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), '')
      or lower(a.customer_email) = nullif(lower(trim(p_email)), '')
    );
$$;
revoke execute on function public.turnos_activos_contacto(bigint, text, text) from public, anon, authenticated;

-- 4) Límite por contacto, para toda reserva del público (con o sin código).
create or replace function public.enforce_contact_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') then return new; end if;
  if auth.uid() is not null then
    if public.is_business_owner(new.business_id) then return new; end if;
  end if;

  -- Reservas simultáneas del mismo negocio se cuentan de a una.
  perform pg_advisory_xact_lock(hashtext('contact_limit'), new.business_id::int);

  if public.turnos_activos_contacto(new.business_id, new.customer_phone, new.customer_email) >= 3 then
    raise exception 'limite_turnos_contacto';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_contact_limit() from public, anon, authenticated;

drop trigger if exists appointments_contact_limit on public.appointments;
create trigger appointments_contact_limit
  before insert on public.appointments
  for each row execute function public.enforce_contact_limit();

-- 5) Si el negocio pide código, no se acepta la creación directa.
--    A PROPÓSITO es "security invoker": un insert directo del navegador corre como anon o
--    authenticated; el que hace crear_turno_verificado corre como el dueño de esa función.
create or replace function public.enforce_booking_code()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if auth.uid() is not null then
    if public.is_business_owner(new.business_id) then return new; end if;
  end if;
  if exists (select 1 from public.businesses b where b.id = new.business_id and b.pedir_codigo) then
    raise exception 'codigo_requerido';
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_booking_code on public.appointments;
create trigger appointments_booking_code
  before insert on public.appointments
  for each row execute function public.enforce_booking_code();

-- 6) Pedir un código. SOLO el servidor (clave service_role).
--    estado: 'ok' | 'no_hace_falta' | 'email_invalido' | 'demasiados_pedidos'
create or replace function public.pedir_codigo_reserva(p_business_id bigint, p_email text)
returns table (estado text, codigo text)
language plpgsql security definer set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id    uuid := gen_random_uuid();
  v_code  text;
begin
  if v_email is null or char_length(v_email) > 120 or v_email !~ '^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$' then
    return query select 'email_invalido'::text, null::text; return;
  end if;
  if not exists (select 1 from public.businesses b where b.id = p_business_id and b.pedir_codigo) then
    return query select 'no_hace_falta'::text, null::text; return;
  end if;

  perform pg_advisory_xact_lock(hashtext('booking_codes'));
  -- Limpieza: pasadas 24 horas ya no sirven ni para contar límites.
  delete from public.booking_codes c where c.created_at < now() - interval '24 hours';

  -- Topes: 1 por minuto y 3 por hora por email; 30 por hora por negocio; 90 por día en total
  -- (el plan gratis del correo propuesto permite 100 por día).
  if exists (select 1 from public.booking_codes c where c.email = v_email and c.created_at > now() - interval '1 minute')
     or (select count(*) from public.booking_codes c where c.email = v_email and c.created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.booking_codes c where c.business_id = p_business_id and c.created_at > now() - interval '1 hour') >= 30
     or (select count(*) from public.booking_codes c) >= 90
  then
    return query select 'demasiados_pedidos'::text, null::text; return;
  end if;

  -- 6 dígitos a partir de un número al azar seguro.
  v_code := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint) % 1000000)::text, 6, '0');

  -- El código anterior de ese email en ese negocio deja de valer.
  update public.booking_codes c set expires_at = now()
  where c.email = v_email and c.business_id = p_business_id and c.used_at is null and c.expires_at > now();

  insert into public.booking_codes (id, business_id, email, code_hash)
  values (v_id, p_business_id, v_email, encode(sha256(convert_to(v_id::text || v_code, 'UTF8')), 'hex'));

  return query select 'ok'::text, v_code;
end;
$$;
revoke execute on function public.pedir_codigo_reserva(bigint, text) from public, anon, authenticated;
grant execute on function public.pedir_codigo_reserva(bigint, text) to service_role;

-- 7) Validar el código y crear el turno en un solo paso.
--    Devuelve: 'ok' | 'datos_invalidos' | 'codigo_vencido' | 'demasiados_intentos'
--              | 'codigo_incorrecto' | 'limite_turnos_contacto'
--    Los errores se DEVUELVEN (no se lanzan) para que el intento fallido quede contado.
--    Si el insert falla (horario ocupado 23505, tope del plan, etc.) el error sale tal cual y
--    todo se deshace: el código sigue sirviendo para elegir otro horario.
create or replace function public.crear_turno_verificado(
  p_business_id bigint, p_service_id bigint, p_staff_id bigint,
  p_date text, p_time text, p_customer text, p_phone text, p_email text, p_code text
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_row   public.booking_codes%rowtype;
begin
  if p_customer is null or char_length(trim(p_customer)) not between 2 and 80 or p_customer ~ '[<>]'
     or p_phone is null or trim(p_phone) !~ '^\+?[0-9 ()-]{8,25}$'
     or p_date is null or p_date !~ '^\d{4}-\d{2}-\d{2}$'
     or p_date < to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD')
     or p_time is null or p_time !~ '^([01]\d|2[0-3]):[0-5]\d$'
     or not exists (select 1 from public.services s where s.id = p_service_id and s.business_id = p_business_id)
     or not exists (select 1 from public.staff p where p.id = p_staff_id and p.business_id = p_business_id)
  then
    return 'datos_invalidos';
  end if;

  select c.* into v_row from public.booking_codes c
  where c.business_id = p_business_id and c.email = v_email and c.used_at is null and c.expires_at > now()
  order by c.created_at desc limit 1
  for update;

  if not found then return 'codigo_vencido'; end if;
  if v_row.attempts >= 5 then return 'demasiados_intentos'; end if;

  if v_row.code_hash is distinct from encode(sha256(convert_to(v_row.id::text || coalesce(trim(p_code), ''), 'UTF8')), 'hex') then
    update public.booking_codes c set attempts = c.attempts + 1 where c.id = v_row.id;
    return 'codigo_incorrecto';
  end if;

  perform pg_advisory_xact_lock(hashtext('contact_limit'), p_business_id::int);
  if public.turnos_activos_contacto(p_business_id, p_phone, v_email) >= 3 then
    return 'limite_turnos_contacto';
  end if;

  insert into public.appointments
    (business_id, service_id, staff_id, date, time, customer, customer_phone, customer_email, status)
  values
    (p_business_id, p_service_id, p_staff_id, p_date, p_time, trim(p_customer), trim(p_phone), v_email, 'pending');

  update public.booking_codes c set used_at = now() where c.id = v_row.id;
  return 'ok';
end;
$$;
revoke execute on function public.crear_turno_verificado(bigint, bigint, bigint, text, text, text, text, text, text) from public;
grant execute on function public.crear_turno_verificado(bigint, bigint, bigint, text, text, text, text, text, text) to anon, authenticated;

commit;
```

**Limpieza:** cada pedido nuevo borra los códigos de más de 24 horas. Si se quiere que se borren aunque nadie pida, y `pg_cron` está activado:

```sql
select cron.schedule('limpiar-codigos', '17 * * * *',
  $$delete from public.booking_codes where created_at < now() - interval '24 hours'$$);
```

## Cómo probar

Con un negocio de ejemplo y borrando al final los turnos de prueba.

| Prueba | Resultado esperado |
|---|---|
| Visitante: `select * from booking_codes` | Permiso denegado |
| Visitante: llamar a `pedir_codigo_reserva` | Permiso denegado |
| Código apagado: reservar como hoy | Entra |
| 4.ª reserva futura con el mismo teléfono (aunque cambie espacios o guiones) | `limite_turnos_contacto` |
| Dueño con ese teléfono desde el panel | Entra |
| Prender `pedir_codigo` con la sesión del dueño; con la de otro dueño | La suya cambia; la ajena no |
| Código prendido: insert directo como visitante | `codigo_requerido` |
| Servidor: pedir código dos veces en menos de un minuto | La segunda da `demasiados_pedidos` |
| Código equivocado 5 veces y después el correcto | 5 `codigo_incorrecto` y `demasiados_intentos` |
| Código con `expires_at` en el pasado | `codigo_vencido` |
| Código correcto y horario ocupado, después otro horario | Error 23505; con el otro horario, `ok` |
| Reusar un código ya usado | `codigo_vencido` |

## Cómo deshacer

Para frenar sin borrar nada (alcanza con esto):

```sql
update public.businesses set pedir_codigo = false;
drop trigger if exists appointments_contact_limit on public.appointments;
drop trigger if exists appointments_booking_code on public.appointments;
```

Para quitarlo del todo (solo se pierden códigos temporales y los emails guardados en turnos; confirmar antes con Matias):

```sql
drop function if exists public.crear_turno_verificado(bigint, bigint, bigint, text, text, text, text, text, text);
drop function if exists public.pedir_codigo_reserva(bigint, text);
drop function if exists public.enforce_booking_code();
drop function if exists public.enforce_contact_limit();
drop function if exists public.turnos_activos_contacto(bigint, text, text);
drop table if exists public.booking_codes;
-- Opcional: alter table public.appointments drop column customer_email;
--           alter table public.businesses  drop column pedir_codigo;
```

## Envío de emails (hay que configurarlo aparte)

- **El SQL no manda correos.** Hace falta un servicio propio (por ejemplo Resend, ver `docs/reservas-falsas.md`), un dominio verificado y una función de servidor (ruta de la página o Edge Function) que llame a `pedir_codigo_reserva` y envíe el email.
- Claves en variables de entorno de Vercel o Supabase, nunca en el código: la del servicio de correo y la `service_role` de Supabase.
- El servidor responde igual exista o no el email y nunca devuelve ni registra el código.
- Texto sugerido: asunto "Tu código para reservar en {negocio}"; cuerpo "Tu código es 123456. Vence en 10 minutos. Si no lo pediste, ignorá este mensaje."
- **Alternativa:** usar el código de Supabase Auth (como en las reseñas). Evita la tabla de códigos, pero crea una cuenta interna por cada cliente, requiere igual un SMTP propio, usa la plantilla de Auth y el largo del código es el mismo para toda la plataforma. Este documento no la desarrolla.

## Para tener en cuenta

- La página (otra tarea) tiene que traducir los resultados nuevos, incluido `limite_turnos_contacto` y `codigo_requerido` que también llegan como error al insertar.
- Guardar el email obliga a actualizar `/privacidad` antes de prender el código.
- Quien inventa teléfonos distintos esquiva el límite por teléfono: para eso es el código.
- Un atacante puede gastar los topes de envío y dejar sin códigos a clientes reales por un rato. Si pasa, apagar la opción o sumar un control anti-robots.

## Decisiones para Matias

1. ¿Aplicamos el límite de **3 turnos futuros** por teléfono o email en todos los negocios? ¿Otro número?
2. ¿El código nace **apagado** y cada negocio lo prende? (propuesta: sí)
3. ¿Aceptamos pedirle el **email** al cliente cuando el negocio activa el código?
4. ¿Servicio de correo propio (propuesta: Resend) y compra de **dominio**?
5. ¿Alcanzan los topes de envío (3 por hora por email, 30 por hora por negocio, 90 por día)?
