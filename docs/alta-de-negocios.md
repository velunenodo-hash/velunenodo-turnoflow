# Alta de negocios: cómo lo haríamos

**Esto es solo un diseño (tarea 22).** No se cambió el código ni la base. El SQL de este documento **no se ejecutó en Supabase**: se probó únicamente en una base local descartable que imita a Supabase. Lo que se dice de la base real sale de los documentos y el código del repo (30/11/2026), no de mirarla.

## En pocas palabras

Hoy los 5 negocios están escritos a mano en un archivo del programa (`data/businesses.ts`). Para sumar uno hay que tocar código. La idea es que un dueño pueda hacerlo solo:

1. Crea su cuenta con email y clave.
2. Confirma su email.
3. Carga su negocio, servicios, equipo y horarios.
4. El negocio queda **en revisión**: lo ve solo su dueño.
5. Matias lo aprueba y recién ahí aparece en la portada y recibe reservas.

## Antes de empezar: 3 cosas para arreglar

| Problema | Qué pasa | Cómo se arregla |
|---|---|---|
| **"Nuevo turno" no muestra profesionales** (pasa hoy, si la base está como indican los documentos) | La base no guarda quién hace cada servicio y el panel supone que todas hacen solo los servicios 1, 2 y 3. Con los servicios reales (101, 2101…) la lista de personal queda vacía y no se puede cargar el turno. Se reprodujo con datos simulados en Manos de Seda; "Editar turno" usa el mismo filtro. En Glow solo funciona con los 3 servicios viejos. | Conviene una tarea corta ya (tarea 0 de la lista de abajo), sin tocar la base. |
| **Contadores de ids atrasados** | La base numera sola cada servicio y profesional nuevo, pero los datos se cargaron con números puestos a mano y el contador no se enteró. Después de unas 97 altas de servicios (o 198 de profesionales) chocaría con un número ocupado y daría error. Se vio en la prueba local; falta confirmarlo en la real. | Primeras líneas del bloque 1. |
| **Ciudades distintas** | El SQL que creó los negocios puso Calma en Belgrano, Piel Suave en Caballito y Brisa en Recoleta. El sitio muestra Caballito, Belgrano y Núñez. Si el sitio empezara a leer la base, las ciudades cambiarían. | Al cargar los datos (paso 2), manda lo que dice el sitio. |

## 1. Pasar los sitios a la base de datos

### Qué dato va a cada lugar

| Dato del sitio | Dónde queda en la base |
|---|---|
| Dirección, nombre, rubro, ciudad | `businesses` (ya está) |
| Línea corta, descripción, WhatsApp, foto principal, cartelito | `businesses` (columnas nuevas) |
| Galería | `businesses.gallery` (una lista de título + imagen) |
| Nombre y horario de cada profesional | `staff` (ya está) |
| Rol y foto de cada profesional | `staff` (columnas nuevas) |
| Nombre, precio y duración del servicio | `services` (ya está; la duración se guarda en minutos y el sitio la escribe como "1 h 30 min") |
| Categoría (Uñas, Pestañas…), seña, destacado | `services` (columnas nuevas) |
| Qué profesional hace qué servicio | `staff_services` (**tabla nueva**) |

### En orden, sin romper lo que funciona

1. **Preparar la base** (bloque 1): solo agrega cosas; el sitio sigue igual.
2. **Copiar los datos**: se amplía `scripts/generate-seed-sql.mjs` para que genere el SQL con todos los datos nuevos, los vínculos profesional–servicio, las ciudades correctas y los contadores al día. Claude lo revisa y lo aplica.
3. **El sitio y la portada leen de la base.** El archivo actual queda como respaldo para las vistas previas, las pruebas y cuando la base no responde. El respaldo tiene que usar los mismos números (ids) que la base; si no, las reservas saldrían cruzadas.
4. **El panel lee de la base** y desaparece la "traducción de números" (`lib/dbIds.ts`). Hay que quitar también la regla "si no conozco el negocio, usar Glow".

Detalles a respetar:

- Un negocio nuevo tiene que verse **sin volver a publicar la página**. Antes de programarlo, leer la guía de Next sobre cuánto tiempo se guardan las páginas (`node_modules/next/dist/docs/`).
- Si un negocio no tiene galería o cartelito, esa parte no se muestra. Sin servicios destacados, se muestran los primeros 3.
- **Fotos:** al principio cada negocio nuevo usa una ilustración genérica. Subir fotos propias queda para después, porque necesita sus propias reglas de seguridad.

## 2. Pantallas de registro

Entrada: botón "Registrá tu negocio" en `/negocios` y en `/ingresar`, que lleva a `/registro`.

| Paso | Qué se pide | Reglas |
|---|---|---|
| 1. Cuenta | Email, clave, repetir clave | Clave de 8 o más. Llega un email para confirmar. |
| 2. Tu negocio | Nombre, rubro, ciudad o barrio, dirección web; opcionales: WhatsApp y descripción | La dirección se propone sola (ver punto 4). El WhatsApp se revisa con la función que ya existe. |
| 3. Servicios | Nombre, categoría, precio, duración, seña | Al menos 1. Precio y seña no negativos. |
| 4. Equipo y horarios | Nombre, rol, hora de entrada y salida, qué servicios hace | Al menos 1 persona; cada servicio con alguien que lo haga; la salida después de la entrada. |
| 5. Revisar y enviar | Resumen | Queda "en revisión". |

- Cada paso se guarda al avanzar: si el dueño cierra la página, sigue donde estaba.
- Hoy, una cuenta sin negocio recibe "Esta cuenta todavía no tiene un negocio asignado" y se cierra la sesión. Habrá que llevarla al paso 2.
- Falta **"Olvidé mi clave"**. Sin eso, cada clave perdida la tiene que resolver Matias.
- Los horarios actuales son iguales todos los días: no se puede marcar "domingo cerrado" (ver preguntas).

### Emails (importante)

El envío de emails que Supabase trae incluido **solo manda a las personas del equipo del proyecto y tiene un límite muy bajo (2 por hora al momento de escribir esto)**. Para un registro abierto hay que conectar un servicio de envío propio (SMTP), que normalmente pide un dominio propio. Fuente: [documentación de Supabase](https://supabase.com/docs/guides/auth/auth-smtp).

Además, a mano en el panel de Supabase: exigir confirmación de email, cargar las direcciones del sitio permitidas para volver desde el email y activar una verificación contra robots (captcha).

## 3. Seguridad

### Quién puede hacer qué

| | Visitante | Dueño | Matias / Claude |
|---|---|---|---|
| Ver un negocio publicado, sus servicios y equipo | Sí | Sí | Sí |
| Ver un negocio en revisión | No | Solo el suyo | Sí |
| Crear un negocio | No | Uno por cuenta, con email confirmado | Sí |
| Editar datos, servicios y equipo | No | Solo el suyo | Sí |
| Publicar, cambiar la dirección o el dueño | No | No | Sí |
| Pedir un turno | Solo "pendiente", en un negocio publicado y con un servicio y profesional de ese negocio | Además, gestiona los de su negocio | Sí |

Hoy una reserva pública puede mezclar el profesional de un negocio con otro, porque la base solo mira que sea "pendiente" y que el negocio exista. El bloque 3 lo cierra.

### SQL propuesto (para Claude; no ejecutado en Supabase)

Orden obligatorio: **bloque 1 → bloque 2 (datos generados en el paso 2) → bloque 3**. Si el bloque 3 se aplica sin los vínculos profesional–servicio, **dejan de entrar las reservas**. Desde el 30/10/2026 Supabase pide permisos explícitos para las tablas nuevas ([aviso](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)); ya están incluidos.

```sql
-- BLOQUE 1: preparar la base (solo agrega; el sitio actual sigue igual)

-- Los contadores de ids quedaron atrasados al cargar datos con id fijo: ponerlos al día.
select setval(pg_get_serial_sequence('public.services', 'id'), coalesce(max(id), 0) + 1, false) from public.services;
select setval(pg_get_serial_sequence('public.staff', 'id'),    coalesce(max(id), 0) + 1, false) from public.staff;

alter table public.businesses
  add column category      text,
  add column description   text,
  add column whatsapp      text,
  add column hero_image    text,
  add column badge_title   text,
  add column badge_text    text,
  add column gallery       jsonb   not null default '[]',
  add column published     boolean not null default false;

-- Los 5 negocios que ya existen siguen visibles.
update public.businesses set published = true where id between 1 and 5;

alter table public.businesses
  add constraint businesses_slug_formato
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 40),
  add constraint businesses_textos_cortos
    check (length(btrim(name)) between 2 and 60 and length(coalesce(description, '')) <= 500);

alter table public.services
  add column category text,
  add column deposit  integer not null default 0 check (deposit >= 0),
  add column featured boolean not null default false;
alter table public.staff
  add column role  text,
  add column image text;

-- Qué profesional hace qué servicio (hoy la base no lo sabe).
alter table public.services add constraint services_id_negocio_unico unique (id, business_id);
alter table public.staff    add constraint staff_id_negocio_unico    unique (id, business_id);

create table public.staff_services (
  business_id bigint not null references public.businesses (id) on delete cascade,
  staff_id    bigint not null,
  service_id  bigint not null,
  primary key (staff_id, service_id),
  foreign key (staff_id, business_id)   references public.staff (id, business_id)    on delete cascade,
  foreign key (service_id, business_id) references public.services (id, business_id) on delete cascade
);
create index staff_services_negocio_idx on public.staff_services (business_id);

alter table public.staff_services enable row level security;
revoke all on public.staff_services from anon, authenticated;
grant select on public.staff_services to anon;
grant select, insert, update, delete on public.staff_services to authenticated;
grant select, insert, update, delete on public.staff_services to service_role;
create policy "staff_services: lectura pública" on public.staff_services
  for select to anon, authenticated using (true);
create policy "staff_services: el dueño escribe" on public.staff_services
  for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- Direcciones que ningún negocio puede usar.
create table public.reserved_slugs (slug text primary key);
alter table public.reserved_slugs enable row level security;  -- sin políticas: la app no la lee directo
revoke all on public.reserved_slugs from anon, authenticated;
insert into public.reserved_slugs (slug) values
  ('admin'), ('api'), ('ayuda'), ('dashboard'), ('demo'), ('ingresar'), ('negocios'), ('nuevo'),
  ('registro'), ('site'), ('soporte'), ('turnoflow'), ('velune'), ('velune-nodo'), ('velunenodo');
```

**Bloque 2** (datos): lo genera el script. Tiene que terminar volviendo a poner al día los contadores (las dos líneas `setval` del bloque 1).

```sql
-- BLOQUE 3: seguridad para el registro (aplicar DESPUÉS de cargar staff_services)

-- 3.1 Un negocio sin publicar solo lo ve su dueño.
drop policy "businesses: lectura pública" on public.businesses;
create policy "businesses: lectura pública" on public.businesses
  for select to anon, authenticated using (published or owner_id = auth.uid());

-- Estas consultas internas respetan la regla de arriba: solo pasan los negocios visibles.
drop policy "services: lectura pública" on public.services;
create policy "services: lectura pública" on public.services
  for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = services.business_id));
drop policy "staff: lectura pública" on public.staff;
create policy "staff: lectura pública" on public.staff
  for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = staff.business_id));
drop policy "staff_services: lectura pública" on public.staff_services;
create policy "staff_services: lectura pública" on public.staff_services
  for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = staff_services.business_id));

-- 3.2 El dueño edita los datos de su negocio, pero no la dirección, el dueño ni "publicado".
revoke insert, update, delete on public.businesses from anon, authenticated;
grant update (name, rubro, city, category, description, whatsapp, hero_image, badge_title, badge_text, gallery)
  on public.businesses to authenticated;

-- 3.3 Una reserva pública tiene que ser de un negocio publicado y combinar
--     un servicio y un profesional de ESE negocio.
drop policy "appointments: el público crea turnos pendientes" on public.appointments;
create policy "appointments: el público crea turnos pendientes" on public.appointments
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and exists (select 1 from public.businesses b
                where b.id = appointments.business_id and b.published)
    and exists (select 1 from public.staff_services ss
                where ss.business_id = appointments.business_id
                  and ss.staff_id    = appointments.staff_id
                  and ss.service_id  = appointments.service_id)
  );

-- 3.4 Saber si una dirección está libre (incluye negocios sin publicar).
create or replace function public.slug_disponible(p_slug text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select p_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     and length(p_slug) between 3 and 40
     and not exists (select 1 from public.reserved_slugs r where r.slug = p_slug)
     and not exists (select 1 from public.businesses b where b.slug = p_slug);
$$;

-- 3.5 Única forma de crear un negocio desde la app. Siempre nace sin publicar.
create or replace function public.create_business(p_name text, p_slug text, p_rubro text, p_city text)
returns bigint
language plpgsql security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_id bigint;
begin
  if v_user is null then
    raise exception 'sin_sesion';
  end if;
  if not exists (select 1 from auth.users u where u.id = v_user and u.email_confirmed_at is not null) then
    raise exception 'email_sin_confirmar';
  end if;

  -- Evita que dos clics simultáneos creen dos negocios para la misma cuenta.
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  if exists (select 1 from public.businesses b where b.owner_id = v_user) then
    raise exception 'ya_tiene_negocio';
  end if;
  if exists (select 1 from public.reserved_slugs r where r.slug = p_slug) then
    raise exception 'direccion_reservada';
  end if;

  insert into public.businesses (slug, name, rubro, city, owner_id)
  values (p_slug, btrim(p_name), btrim(p_rubro), btrim(p_city), v_user)
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'direccion_ocupada';
end;
$$;

revoke execute on function public.slug_disponible(text) from public, anon;
revoke execute on function public.create_business(text, text, text, text) from public, anon;
grant execute on function public.slug_disponible(text) to authenticated;
grant execute on function public.create_business(text, text, text, text) to authenticated;
```

Para aprobar un negocio (Claude, cuando Matias dé el visto bueno):

```sql
update public.businesses set published = true where slug = '<direccion>';
```

**Probado en la base local:** se rechaza crear un negocio sin email confirmado, con dirección reservada, ocupada o mal escrita, o un segundo negocio en la misma cuenta; el dueño no puede publicarse ni cambiar dirección o dueño; el público no ve negocios en revisión; se rechazan reservas mezcladas, "confirmadas" o a negocios sin publicar; una vez aprobado, el negocio se ve y recibe reservas.

**A verificar contra la base real antes de aplicar:** tipos de las columnas, permisos y políticas actuales, y que ningún dato existente choque con las reglas nuevas.

## 4. Que dos negocios no tengan la misma dirección

La dirección (`slug`) es la parte final del link: `/site/luz-spa`.

- Se propone sola a partir del nombre: minúsculas, sin tildes, espacios cambiados por guiones, de 3 a 40 caracteres. El dueño puede ajustarla antes de crear.
- Mientras escribe se le avisa si está libre. Si está ocupada se sugiere agregar el barrio y después un número (`luz-spa-flores`, `luz-spa-2`).
- La garantía final la da la base, que **no admite repetidas** (esa regla ya existe). Si dos personas eligen la misma a la vez, una la obtiene y a la otra se le pide elegir otra.
- Hay palabras reservadas (`admin`, `ingresar`, `registro`, `velunenodo`…).
- **No se puede cambiar después**, porque rompería los links ya compartidos. Si hace falta, lo hace Claude a mano.

## 5. Tareas chicas, en orden

| # | Tarea | Quién | ¿Okey de Matias? |
|---|---|---|---|
| 0 | Arreglar la lista de profesionales en "Nuevo turno" y "Editar turno" usando los datos del sitio (solución temporal) | Agente | No |
| 1 | Aplicar el bloque 1 | Claude | Sí |
| 2 | Generador de datos completo y su SQL (bloque 2); Claude lo aplica | Agente y Claude | Sí |
| 3 | El sitio de cada negocio lee de la base, con respaldo | Agente | Sí |
| 4 | La portada lee de la base | Agente | Sí |
| 5 | El panel lee de la base (incluye quién hace qué); se quita `lib/dbIds.ts` | Agente | Sí |
| 6 | Panel: agregar, editar y quitar servicios y profesionales sin perder turnos viejos (definir cómo "ocultar") | Agente, con SQL si hace falta | Sí |
| 7 | Aplicar el bloque 3 y comprobar que las reservas siguen entrando | Claude | Sí |
| 8 | Conectar el envío de emails y ajustes de ingreso en Supabase | Matias y Claude | Sí |
| 9 | "Olvidé mi clave" | Agente | Sí |
| 10 | Registro: cuenta, confirmación de email y continuar el alta | Agente | Sí |
| 11 | Registro: datos del negocio y dirección | Agente | Sí |
| 12 | Registro: servicios, equipo, horarios y envío a revisión | Agente | Sí |
| 13 | Aviso "en revisión" en el panel y prueba completa de punta a punta | Agente y Matias | Sí |

Cada tarea de código suma sus pruebas a `npm run qa` y amplía la base simulada. El botón de registro no se muestra al público hasta terminar la 13.

## 6. Riesgos y preguntas

### Riesgos

- **Negocios falsos o que se hacen pasar por otros.** Frenos: confirmar email, uno por cuenta, aprobación manual y captcha.
- **Reservas falsas** (ya es posible hoy): cualquiera puede pedir turnos sin límite. Conviene pensar un tope por teléfono.
- **Turnos superpuestos:** la base solo rechaza el mismo horario exacto. Con negocios reales importa más.
- **Cambios en la base:** `git revert` no los deshace. Antes de cada bloque, guardar una copia de los datos y tener escrito cómo volver atrás.
- **Plan gratis de Supabase:** tiene límites y se pausa sin actividad.
- **Costo de Vercel:** antes de cobrar, revisar en sus términos si el plan gratis permite uso comercial (no se pudo confirmar).
- **Datos personales:** se guardan nombres y teléfonos de clientas de terceros. En Argentina rige la Ley 25.326; antes de sumar negocios reales conviene tener política de privacidad y términos, revisados por alguien que sepa de leyes.

### Preguntas para Matias

1. ¿Aprobás cada negocio antes de publicarlo, o se publica solo? (Sugerido: aprobás vos.)
2. ¿Registro abierto o, al principio, solo por invitación? (Sugerido: por invitación.)
3. ¿Un solo negocio por cuenta alcanza? (Sugerido: sí.)
4. ¿Tenés un dominio propio para enviar los emails? ¿"Velune Nodo" es el nombre definitivo?
5. ¿Rubros fijos de una lista, o el dueño puede escribir el suyo? (Sugerido: lista con "Otro".)
6. ¿Hace falta marcar días cerrados en la primera versión? Si es así, se suma una tarea.
7. ¿Alcanza con ilustraciones al principio, o las fotos propias son imprescindibles?
8. Cuando haya negocios reales, ¿los 5 de ejemplo siguen en la portada? (Sus números de WhatsApp son inventados.)
9. ¿Pensás cobrarles a los negocios? ¿Desde cuándo?
10. ¿Ponemos ya la tarea 0 (el error de "Nuevo turno") primera en el backlog?

### Decisiones de Matias (2/12/2026)

1. Cada negocio se aprueba antes de publicarse (lo aprueba Matias).
2. Registro por invitación al principio.
3. Un solo negocio por cuenta.
5. Rubros: lista fija con la opción "Otro".
6. Días cerrados (feriados, vacaciones): no en la primera versión.
7. **Las fotos propias son imprescindibles:** hay que sumar la subida de fotos (Supabase Storage, con límites de tamaño y tipo, y permisos para que cada dueño toque solo las suyas) antes de lanzar.
8. Los 5 negocios de ejemplo se sacan de la portada al lanzar (sus WhatsApp son inventados).
10. La tarea 0 va primera en el backlog (el agente la verifica y la arregla si hace falta).
4 y 9 (dominio/nombre definitivo y si se cobra): pendientes de respuesta.
