# Seguridad: qué le puede pedir el navegador a Supabase (tarea 93)

**Esto es solo una auditoría (documento).** No se tocó el código ni la base y **no se ejecutó nada en Supabase** (el agente no se conecta). Se hizo leyendo el código y los documentos de esquema (`docs/supabase-schema.md`, `docs/supabase-tarea-10.sql`, `docs/editar-pagina.md`). **Claude (planificador) revisa y aplica el SQL** de más abajo; antes conviene comprobar con el conector que la base real coincide con lo que dicen esos documentos (no pude verlo desde acá).

Fecha de la revisión: 2/12/2026.

## 1. Idea general, en simple

La página corre en el navegador de cualquier persona. Todo lo que el navegador sabe (la dirección de Supabase y la clave pública) **lo puede ver cualquiera** abriendo las herramientas del navegador. Eso es normal y está previsto: la clave pública no da permisos por sí sola. **Lo que protege los datos son las reglas de la base (RLS)**, no los botones ni las pantallas del sitio. Por eso la pregunta útil es: *"si alguien se salta la página y le habla directo a la base, ¿qué puede hacer?"*

Hoy:

- La clave que usa el navegador es solo la pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, en `lib/supabase.ts`). No hay claves secretas en el código ni en el repo.
- La pantalla de ingreso (`AuthGate`) solo decide qué mostrar; si alguien la esquiva, la base igual le niega los datos de otros negocios.

## 2. Qué puede hacer cada persona, tabla por tabla

"Visitante" = cualquiera, sin iniciar sesión (rol `anon`). "Dueño" = persona con sesión y con `owner_id` en ese negocio.

| Tabla | Visitante | Dueño de ese negocio | Dueño de otro negocio |
|---|---|---|---|
| `businesses` | Leer todo (incluido `owner_id`, ver riesgo 3) | Leer; editar `description`, `whatsapp`, `address`, `accent` de su fila | Leer; no puede editar |
| `services` | Leer | Leer, crear, editar y borrar los suyos | Solo leer |
| `staff` | Leer | Leer, crear, editar y borrar los suyos | Solo leer |
| `appointments` | **Crear** un turno con estado `pending` en cualquier negocio que exista. No puede leer, editar ni borrar | Leer, crear, editar y borrar los de su negocio | Nada (no ve ni toca los turnos ajenos) |
| Función `taken_slots` | Ejecutar: devuelve solo hora y duración de los turnos ocupados (nunca nombres ni teléfonos) | Igual | Igual |

Todo esto sale de las reglas que ya están aplicadas (paso B de `docs/supabase-schema.md` y `docs/editar-pagina.md`). Nadie, ni dueños, puede crear ni borrar negocios desde el navegador (no hay regla que lo permita).

### Qué pasa si alguien abre la consola y manda pedidos a mano

| Intento | Resultado según las reglas | ¿Está bien? |
|---|---|---|
| Leer los turnos de otros negocios (`select` sobre `appointments`) | La base devuelve una lista vacía | Sí |
| Crear un turno ya `confirmed` | Rechazado: el visitante solo puede crear `pending` | Sí |
| Editar o borrar turnos | Rechazado para visitantes y para dueños de otro negocio | Sí |
| Editar el negocio de otro | Rechazado (la regla exige ser su dueño) | Sí |
| Cambiar el nombre o la dirección web (`slug`) del propio negocio | Rechazado: el dueño solo puede tocar 4 columnas | Sí |
| Pasarle el negocio a otra cuenta (`owner_id`) | Rechazado por la regla y por los permisos de columna | Sí |
| **Mandar cientos de reservas falsas** como visitante | **Se aceptan**: no hay límite ni vigilancia | **No: riesgo 1** |
| **Reservar un horario ya ocupado** | **Se acepta** como `pending`: no hay una regla que lo impida | **No: riesgo 1** |
| **Reservar con un `staff_id` o `service_id` de otro negocio** | **Se acepta** | **No: riesgo 2** |
| **Textos larguísimos o con formatos raros en `customer`/`customer_phone`** | **Se aceptan** (el límite está solo en la página) | **No: riesgo 1** |
| Ver el `owner_id` (identificador interno de la cuenta del dueño) | Cualquiera lo puede leer | Riesgo 3 |

## 3. Riesgos encontrados

Cada uno con su nivel (alto, medio o bajo) y su arreglo. El SQL de la sección 4 está pensado para ser **idempotente** (se puede correr más de una vez).

### Riesgo 1 (ALTO): las reservas públicas no tienen límites en la base
- **Qué pasa:** la página limita el largo del nombre y valida el teléfono, pero eso se puede saltear. Un script puede: (a) mandar miles de turnos `pending` y llenar la agenda de un negocio de basura; (b) crear turnos en horarios ya ocupados (queda una doble reserva); (c) crear turnos en fechas pasadas o con formatos inválidos; (d) guardar textos enormes.
- **Por qué es alto:** el dueño tiene que limpiar a mano, la agenda se ensucia y un competidor podría "bloquear" horarios con pedidos falsos (un `pending` también ocupa el horario en `taken_slots`).
- **Arreglo:** (1) restricciones de largo y formato en `appointments`, (2) una regla que rechace un turno nuevo que se superponga con otro del mismo profesional, (3) fecha no anterior a hoy en Argentina. El límite de **cantidad** de pedidos por persona no se puede resolver solo con SQL en el plan gratuito: la opción simple es una Edge Function que reciba las reservas con un control anti-robots (por ejemplo Cloudflare Turnstile) y revisar `get_advisors`. Mientras tanto, la tarea 95 del backlog agrega un freno en la página (útil contra spam casual, no contra alguien que mande pedidos a mano).

### Riesgo 2 (MEDIO): un turno puede apuntar a servicios o personal de otro negocio
- **Qué pasa:** la regla de reservas públicas solo comprueba que el negocio exista. No verifica que `service_id` y `staff_id` pertenezcan a ese negocio. Se puede crear un turno de "Manos de Seda" con un profesional de Glow.
- **Impacto:** datos incoherentes y, en la agenda de Glow, turnos que no le corresponden (`taken_slots` filtra por `business_id`, así que Glow no se ve afectado, pero queda basura).
- **Arreglo:** el mismo disparador (trigger) del riesgo 1 comprueba que servicio y profesional sean del negocio.

### Riesgo 3 (MEDIO): `businesses.owner_id` se puede leer sin iniciar sesión
- **Qué pasa:** `businesses` es de lectura pública y la consulta del sitio puede traer todas las columnas, incluida `owner_id` (el identificador interno de la cuenta del dueño, no su email).
- **Impacto:** no da acceso a nada por sí solo, pero es un dato interno que no tiene por qué ser público.
- **Arreglo:** quitarle al visitante el permiso de leer esa columna y dejarle solo las públicas. El dueño con sesión sigue pudiendo leerla (el ingreso la usa para buscar "mi negocio"). Antes de aplicarlo hay que confirmar que ninguna consulta pública pide `select *` ni `owner_id` (hoy `lib/siteBusiness.ts`, `app/api/keepalive/route.ts` y el ingreso piden columnas sueltas, pero `lib/storage.ts` hace `select("*")` en algunas tablas; hay que revisar `businesses` con una prueba antes de aplicar).

### Riesgo 4 (MEDIO): el registro de usuarios nuevos podría estar abierto
- **Qué pasa:** si en Authentication se permite que cualquiera cree una cuenta, un visitante puede registrarse. Con las reglas actuales esa cuenta **no ve ni edita nada** (solo es dueño quien figura en `owner_id`), pero se pueden crear cuentas basura y usar el envío de correos.
- **Arreglo:** como los dueños los crea Claude, desactivar "Allow new users to sign up" en Authentication → Sign In / Providers. Hay que **comprobarlo en el panel de Supabase** (no lo puedo ver desde acá).

### Riesgo 5 (MEDIO): claves de los dueños de ejemplo y protección contra claves filtradas
- Los dueños de prueba comparten una clave que está anotada en una conversación (no en el repo). Hay que cambiarla antes de cargar datos reales.
- Falta activar la protección contra contraseñas filtradas (Authentication → Sign In / Providers → Password), ya anotado en `docs/lanzamiento.md`.
- Ambas cosas se hacen desde el panel de Supabase, no con SQL.

### Riesgo 6 (BAJO): `taken_slots` es pública a propósito
- Devuelve horas y duraciones, no personas. Alguien podría consultar la ocupación de cualquier día de cualquier profesional. Es necesario para que el cliente vea horarios libres. Se acepta. Está fijada con `set search_path = public` (buena práctica). Mejora opcional: que no devuelva fechas muy lejanas.

### Riesgo 7 (BAJO): la sesión del dueño vive en el navegador
- La biblioteca guarda la sesión en `localStorage`. Si alguna vez entrara código ajeno a la página (XSS), podría leerla. Hoy no se encontró ningún punto de entrada: **no hay `innerHTML` y el único `dangerouslySetInnerHTML` es el de los datos estructurados** (`app/site/[slug]/page.tsx`), que arma el JSON con datos propios y escapa `<` como `<`. React escapa todo lo demás. Se suma la tarea 94 (cabeceras de seguridad) como segunda defensa.

### Riesgo 8 (BAJO): mensajes en la consola con datos de turnos
- `lib/storage.ts` (`testSupabaseConnection` y `createAppointmentInSupabase`) escribe en la consola del navegador datos de turnos (`console.log`). Solo los ve la persona que usa el panel, pero conviene borrarlos: queda anotado para la tarea 107 (limpieza).

### Riesgo 9 (BAJO): `is_business_owner` se puede ejecutar sin iniciar sesión
- Por defecto, las funciones nuevas las puede ejecutar cualquiera. Para un visitante siempre devuelve `false`, así que no filtra nada. Se puede restringir a `authenticated` por prolijidad (incluido en el SQL).

## 4. SQL propuesto (no se ejecutó: lo revisa y aplica Claude)

```sql
begin;

-- Riesgo 1a: largos y formatos. "not valid" no revisa los turnos que ya existen,
-- pero sí todos los nuevos.
alter table public.appointments drop constraint if exists appointments_customer_largo;
alter table public.appointments add constraint appointments_customer_largo
  check (char_length(customer) between 2 and 80 and customer !~ '[<>]') not valid;

alter table public.appointments drop constraint if exists appointments_telefono_formato;
alter table public.appointments add constraint appointments_telefono_formato
  check (customer_phone is null or (char_length(customer_phone) <= 25 and customer_phone ~ '^\+?[0-9 ()-]{8,25}$')) not valid;

alter table public.appointments drop constraint if exists appointments_fecha_hora_formato;
alter table public.appointments add constraint appointments_fecha_hora_formato
  check (date ~ '^\d{4}-\d{2}-\d{2}$' and time ~ '^([01]\d|2[0-3]):[0-5]\d$') not valid;

-- Riesgos 1b, 1c y 2: antes de guardar un turno nuevo se comprueba que
--  - el servicio y el profesional sean de ese negocio,
--  - la fecha no sea anterior a hoy (hora de Argentina),
--  - no se superponga con otro turno no cancelado del mismo profesional.
-- Si bloqueos-agenda.md se aplica, sumar acá la comprobación de bloqueos (una sola función).
create or replace function public.appointments_validar_nuevo()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  dur int;
  ini int;
  fin int;
begin
  if new.service_id is not null and not exists (
    select 1 from public.services s where s.id = new.service_id and s.business_id = new.business_id
  ) then
    raise exception 'Ese servicio no es de este negocio.';
  end if;

  if new.staff_id is not null and not exists (
    select 1 from public.staff p where p.id = new.staff_id and p.business_id = new.business_id
  ) then
    raise exception 'Ese profesional no es de este negocio.';
  end if;

  if new.date < to_char((now() at time zone 'America/Argentina/Buenos_Aires')::date, 'YYYY-MM-DD') then
    raise exception 'Esa fecha ya pasó.';
  end if;

  if new.status <> 'cancelled' and new.staff_id is not null then
    select coalesce(duration, 60) into dur from public.services where id = new.service_id;
    dur := coalesce(dur, 60);
    ini := substr(new.time, 1, 2)::int * 60 + substr(new.time, 4, 2)::int;
    fin := ini + dur;

    if exists (
      select 1
      from public.appointments a
      left join public.services s on s.id = a.service_id
      where a.business_id = new.business_id
        and a.staff_id = new.staff_id
        and a.date = new.date
        and a.status <> 'cancelled'
        and ini < (substr(a.time, 1, 2)::int * 60 + substr(a.time, 4, 2)::int + coalesce(s.duration, 60))
        and fin > (substr(a.time, 1, 2)::int * 60 + substr(a.time, 4, 2)::int)
    ) then
      raise exception 'Ese horario ya no está disponible.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists appointments_validar_nuevo on public.appointments;
create trigger appointments_validar_nuevo
  before insert on public.appointments
  for each row execute function public.appointments_validar_nuevo();

-- Riesgo 3: el visitante lee solo las columnas públicas de businesses.
-- El dueño (authenticated) sigue leyendo todas, incluida owner_id.
revoke select on public.businesses from anon;
grant select (id, slug, name, rubro, city, description, whatsapp, address, accent, created_at)
  on public.businesses to anon;

-- Riesgo 9
revoke execute on function public.is_business_owner(bigint) from public, anon;
grant execute on function public.is_business_owner(bigint) to authenticated;

commit;
```

**Cosas a revisar antes de aplicarlo (para Claude):**
1. Que el nombre de las columnas (`date`, `time`) y su tipo (texto) coincidan con la base real. En el documento aparecen como texto.
2. Que `is_business_owner` no se use dentro de una regla que corra como `anon` (las reglas de `anon` de las tablas públicas no la usan, pero conviene confirmarlo antes del `revoke`).
3. Que el panel del dueño (que también inserta turnos con `createAppointmentInSupabase`) funcione con el trigger: el dueño no puede crear un turno superpuesto ni en fecha pasada. Hoy el panel ya avisa si se superpone; **crear turnos del pasado desde el panel (por ejemplo, cargar uno ya atendido) quedaría bloqueado**: si Matias quiere permitirlo, el trigger debe saltarse la validación de fecha cuando `public.is_business_owner(new.business_id)` sea verdadero.
4. Que los textos de error del trigger lleguen bien a la página (la reserva ya muestra el mensaje de la base).
5. Después de aplicarlo, pasar de nuevo `get_advisors` (seguridad) y repetir las pruebas de la tabla de la sección 2.

## 5. Para Matias (decisiones)

1. ¿Se desactiva el registro de usuarios nuevos en Supabase? (Recomendado: sí, porque los dueños los crea Claude.)
2. ¿Los dueños pueden cargar turnos de fechas pasadas desde el panel? Cambia una línea del SQL.
3. ¿Se quiere un control anti-robots (Turnstile) en la reserva antes del lanzamiento? Implica una función en Supabase y una tarea nueva de código.
4. ¿Cuándo se cambian las claves compartidas de los dueños de ejemplo?
