# Fotos del negocio, historias de 24 horas y antes/después

**Tarea 187. Solo documento: el SQL no se ejecutó.** Lo revisa y aplica Claude (Matias dio el okey el 3/12: solo agregados, sin borrar datos existentes). Escrito a partir de los documentos del repo, sin mirar la base real.

## En pocas palabras

- El dueño sube fotos desde su panel. Cualquiera las ve; solo él las agrega o las borra.
- **Historias:** una foto con un texto corto que se ve 24 horas.
- **Antes y después:** dos fotos de un mismo trabajo que se comparan deslizando una línea.
- Plan gratis: **3 historias activas y 6 antes/después**.

## 1. Subida de fotos (Supabase Storage)

- Un solo espacio de archivos (*bucket*) llamado `media`: lectura pública, escritura solo del dueño en la carpeta de su negocio.
- Carpetas: `media/<número del negocio>/stories/…` y `media/<número del negocio>/before-after/…`.
- Peso máximo por archivo: **2 MB**. Tipos: JPG, PNG y WebP. Sin SVG (puede traer código).
- **Achicar en el navegador antes de subir:** se dibuja la foto en un `canvas` con el lado más largo de 1600 px y se guarda como JPG o WebP al 80%. Una foto de celular de 5 MB queda en unos 200–400 KB y, de paso, pierde los datos ocultos de la cámara (como la ubicación).
- Nombre de archivo al azar (`crypto.randomUUID()`), para no pisar otro ni revelar el nombre original.

## 2. Historias

| Columna de `stories` | Para qué |
|---|---|
| `business_id` | De qué negocio es |
| `media_url` | La foto (tiene que estar en la carpeta de ese negocio) |
| `media_type` | `image` por ahora; `video` queda para más adelante (`docs/explorar-video.md`) |
| `caption` | Texto opcional, hasta 120 letras |
| `created_at`, `expires_at` | Las pone la base; vence a las 24 horas |

El público solo puede leer las **vigentes**. El dueño no puede estirar el vencimiento (la base no le deja escribir las fechas) ni editar: borra y sube otra.

**En el panel, "Mis historias":** botón "Subir historia" (elegir foto, vista previa, texto, publicar), lista de vigentes con "quedan 5 h" y botón "Borrar" con confirmación. Contador "2 de 3 activas".

**Borrar** es en dos pasos: primero la fila y después el archivo (con `supabase.storage.from("media").remove([...])`). Si falla el segundo queda un archivo suelto, que no se ve en ningún lado.

## 3. Antes y después

| Columna de `before_after` | Para qué |
|---|---|
| `business_id` | De qué negocio es |
| `service_id` | Opcional: servicio con el que se hizo |
| `before_url`, `after_url` | Las dos fotos |
| `title` | Hasta 60 letras ("Lifting de pestañas") |

**En el panel, "Mis trabajos":** subir las dos fotos, título y servicio; casilla obligatoria "Tengo permiso de la persona para publicar estas fotos"; lista con "Borrar".

**En el Explorar y en el sitio:** una sola pieza con las dos fotos superpuestas y una línea vertical que se arrastra. Debajo tiene que haber un control deslizante accesible (`input type="range"`, con etiqueta "Comparar antes y después") y texto alternativo en cada foto ("Antes: <título>", "Después: <título>"). Conviene pedir las dos fotos desde el mismo ángulo y mostrar ambas recortadas a la misma proporción (4:5).

## 4. Límites

| | Gratis | Pago (propuesta) |
|---|---|---|
| Historias activas a la vez | 3 | 10 |
| Pares antes/después | 6 | 40 |
| Peso por foto ya achicada | 2 MB | 2 MB |

Los controla la base, no solo la pantalla. Si todavía no se aplicó `docs/planes-sql.md`, todos cuentan como plan gratis. Cuando se llega al tope, la base responde `limite_historias` o `limite_antes_despues` y el panel muestra: "Llegaste al máximo de tu plan. Borrá una para subir otra".

El plan gratis de Supabase tiene alrededor de 1 GB de archivos y un límite de descarga mensual ([precios oficiales](https://supabase.com/pricing), volver a mirarlos antes de lanzar). Con fotos de 300 KB entran unas 3.000: de sobra para empezar. Lo primero que se agotaría es la descarga: por eso el Explorar tiene que cargar solo las fotos que están por verse.

## 5. SQL propuesto (sin ejecutar)

Se puede correr más de una vez. Usa `is_business_owner`. No borra datos existentes (los `drop` son solo de reglas que el mismo script vuelve a crear).

```sql
begin;

-- 5.1 Espacio de archivos: lectura pública, 2 MB, solo imágenes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- ¿El archivo está en una carpeta de un negocio de quien tiene la sesión?
create or replace function public.owns_media_path(p_name text)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  if p_name !~ '^[0-9]{1,18}/(stories|before-after)/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$' then
    return false;
  end if;
  return public.is_business_owner(split_part(p_name, '/', 1)::bigint);
end;
$$;

-- El dueño ve (para poder borrar), sube y borra solo lo suyo. La vista pública usa la URL del bucket.
drop policy if exists "media: el dueño lista lo suyo" on storage.objects;
create policy "media: el dueño lista lo suyo" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.owns_media_path(name));
drop policy if exists "media: el dueño sube lo suyo" on storage.objects;
create policy "media: el dueño sube lo suyo" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.owns_media_path(name));
drop policy if exists "media: el dueño borra lo suyo" on storage.objects;
create policy "media: el dueño borra lo suyo" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.owns_media_path(name));

-- ¿La dirección apunta a la carpeta de ese negocio? (evita links a cualquier sitio)
create or replace function public.is_business_media_url(p_url text, p_business bigint)
returns boolean
language sql immutable
as $$
  select p_url ~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/'
                  || p_business::text || '/(stories|before-after)/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$');
$$;

-- 5.2 Historias
create table if not exists public.stories (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses (id) on delete cascade,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  caption text check (caption is null or char_length(caption) <= 120),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  constraint stories_url_propia check (public.is_business_media_url(media_url, business_id))
);
create index if not exists stories_business_idx on public.stories (business_id, expires_at desc);
create index if not exists stories_expires_idx on public.stories (expires_at);

alter table public.stories enable row level security;
revoke all on public.stories from anon, authenticated;
grant select on public.stories to anon, authenticated;
-- Sin permiso para escribir fechas ni para editar.
grant insert (business_id, media_url, media_type, caption) on public.stories to authenticated;
grant delete on public.stories to authenticated;

drop policy if exists "stories: se leen las vigentes" on public.stories;
create policy "stories: se leen las vigentes" on public.stories
  for select to anon, authenticated using (expires_at > now() or public.is_business_owner(business_id));
drop policy if exists "stories: el dueño sube" on public.stories;
create policy "stories: el dueño sube" on public.stories
  for insert to authenticated with check (public.is_business_owner(business_id));
drop policy if exists "stories: el dueño borra" on public.stories;
create policy "stories: el dueño borra" on public.stories
  for delete to authenticated using (public.is_business_owner(business_id));

-- 5.3 Antes y después
create table if not exists public.before_after (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses (id) on delete cascade,
  service_id bigint references public.services (id) on delete set null,
  before_url text not null,
  after_url text not null,
  title text not null check (char_length(btrim(title)) between 2 and 60),
  created_at timestamptz not null default now(),
  constraint before_after_urls_propias check (
    public.is_business_media_url(before_url, business_id)
    and public.is_business_media_url(after_url, business_id)
  )
);
create index if not exists before_after_business_idx on public.before_after (business_id, created_at desc);

alter table public.before_after enable row level security;
revoke all on public.before_after from anon, authenticated;
grant select on public.before_after to anon, authenticated;
grant insert (business_id, service_id, before_url, after_url, title) on public.before_after to authenticated;
grant update (service_id, title) on public.before_after to authenticated;
grant delete on public.before_after to authenticated;

drop policy if exists "before_after: lectura pública" on public.before_after;
create policy "before_after: lectura pública" on public.before_after
  for select to anon, authenticated using (true);
drop policy if exists "before_after: el dueño escribe" on public.before_after;
create policy "before_after: el dueño escribe" on public.before_after
  for all to authenticated
  using (public.is_business_owner(business_id))
  with check (
    public.is_business_owner(business_id)
    and (service_id is null or exists (
      select 1 from public.services s
      where s.id = before_after.service_id and s.business_id = before_after.business_id))
  );

-- 5.4 Topes por plan (funciona con o sin la columna businesses.plan)
create or replace function public.enforce_media_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_pago boolean;
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtext('media_limit'), new.business_id::int);
  select coalesce(to_jsonb(b) ->> 'plan', 'gratis') = 'pago' into v_pago
  from public.businesses b where b.id = new.business_id;

  if tg_table_name = 'stories' then
    select count(*) into v_count from public.stories
    where business_id = new.business_id and expires_at > now();
    if v_count >= (case when v_pago then 10 else 3 end) then raise exception 'limite_historias'; end if;
  else
    select count(*) into v_count from public.before_after where business_id = new.business_id;
    if v_count >= (case when v_pago then 40 else 6 end) then raise exception 'limite_antes_despues'; end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_media_limit() from public, anon, authenticated;

drop trigger if exists stories_limit on public.stories;
create trigger stories_limit before insert on public.stories
  for each row execute function public.enforce_media_limit();
drop trigger if exists before_after_limit on public.before_after;
create trigger before_after_limit before insert on public.before_after
  for each row execute function public.enforce_media_limit();

commit;
```

### Limpieza de historias vencidas

Las vencidas ya no se ven; limpiarlas solo libera espacio. **Importante:** borrar filas de `storage.objects` con SQL no borra el archivo de verdad; hay que borrarlo con la API de Storage. Por eso:

1. Al abrir "Mis historias", el panel borra las vencidas **de ese negocio**: primero los archivos con `storage.remove`, después las filas.
2. De vez en cuando, quien administra puede revisar lo que quedó y borrar esos archivos desde la pantalla de Storage de Supabase, y después las filas:

```sql
-- Ver qué hay vencido hace más de un día
select id, business_id, media_url from public.stories where expires_at < now() - interval '1 day';
-- Después de borrar esos archivos en Storage:
delete from public.stories where expires_at < now() - interval '1 day';

-- Archivos sueltos (sin historia ni antes/después que los use)
select o.name from storage.objects o
where o.bucket_id = 'media'
  and not exists (select 1 from public.stories s where s.media_url like '%/media/' || o.name)
  and not exists (select 1 from public.before_after b
                  where b.before_url like '%/media/' || o.name or b.after_url like '%/media/' || o.name);
```

## 6. Qué ve el cliente

- **Explorar:** si un negocio tiene historias vigentes, su avatar lleva un anillo de color. Al tocarlo se abre a pantalla completa, con barras de progreso, toque a los lados para avanzar o volver, mantener apretado para pausar y deslizar hacia abajo para cerrar (con botón "Cerrar" visible y teclas para quien no usa pantalla táctil).
- **Guardados:** arriba, una fila de anillos de los negocios guardados; primero los no vistos. Lo visto se recuerda **solo en el navegador** (clave `tf-historias-vistas`): hay que sumarlo a `/privacidad`.
- **Antes/después:** una pieza dentro del Explorar y una sección en el sitio. Si no hay, no se muestra nada.
- **Negocios de ejemplo:** historias y pares con ilustraciones propias, definidos en el código, no en la base.

## 7. Cuidados

- Publicar la cara o el cuerpo de alguien necesita su permiso, y el negocio tiene que poder demostrarlo. Si la persona pide que se baje, el dueño la borra; Matias también puede hacerlo desde Supabase. El texto legal hay que revisarlo con un profesional.
- Un archivo del bucket público lo puede abrir cualquiera que tenga la dirección, también después de las 24 horas si todavía no se limpió.

## Tareas que se desbloquean

Con el SQL aplicado se desbloquean la **188 (historias)** y la **189 (antes y después)**. Hasta entonces siguen BLOQUEADAS.
