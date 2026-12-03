# Video en el Explorar: cómo sería

**Tarea 177. Solo documento: sin código y sin ejecutar SQL.** Precios consultados el 3/12/2026; confirmarlos antes de decidir.

## En pocas palabras

**Recomendación: todavía no. Hacerlo cuando haya negocios reales que ya suban fotos.** Cuando llegue el momento, empezar con videos cortos en Supabase para probar y pasar a un servicio de video si se usan de verdad.

## Cómo se vería

- Arranca **mudo** y con subtítulos; un botón activa el sonido (el celular no deja reproducir audio solo). Si hay música del negocio sonando, se pausa mientras suena el video.
- Deslizar hacia arriba o abajo cambia de negocio (como hoy); **deslizar de costado** cambia entre los videos de ese negocio, con puntitos que muestran cuántos hay y botones para quien no desliza.
- Máximo **30 segundos y 30 MB** por video, vertical 9:16. Recomendado 720p (suelen quedar en 5 a 10 MB).

## Cuidado de los datos móviles

- Cargar solo el video actual y preparar el siguiente. Los demás muestran una imagen fija.
- Pausar y soltar los que salen de pantalla.
- Con "ahorro de datos" activado, no reproducir solo: mostrar la imagen y un botón.

## Dónde guardarlos

| Opción | Gratis | Después | A favor | En contra |
|---|---|---|---|---|
| **Supabase Storage** | 1 GB de archivos, 5 GB de descarga, 50 MB por archivo | Plan pago de Supabase | Ya lo usamos; mismas reglas de permisos | No convierte ni adapta el video a la conexión; la descarga se agota rápido |
| **Mux** | 100.000 minutos vistos por mes y hasta 10 videos guardados | Desde US$0,0024 por minuto guardado y US$0,0008 por minuto visto | Convierte y adapta solo | 10 videos es muy poco |
| **Cloudflare Stream** | No muestra cupo gratis | US$5 por cada 1.000 minutos guardados y US$1 por cada 1.000 vistos | Precio simple, convierte solo | Se paga desde el primer video |
| **Bunny Stream** | No es gratis (mínimo US$1 por mes) | Desde US$0,01 por GB guardado y US$0,005 por GB enviado | El más barato por volumen | Otra cuenta; el precio varía según la región (mirar Sudamérica) |

Fuentes: [facturación de Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase), [límite por archivo](https://supabase.com/docs/guides/storage/uploads/file-limits), [Mux](https://mux.com/pricing), [Cloudflare Stream](https://developers.cloudflare.com/stream/pricing/), [Bunny Stream](https://bunny.net/pricing/stream/).

**Un ejemplo para dimensionar** (20 negocios, 3 videos de 30 s y 8 MB cada uno = 60 videos, 30 minutos guardados):

- Guardar: 480 MB. Entra en Supabase gratis.
- Verlos: 5 GB alcanzan para unas **600 reproducciones completas por mes** (5.000 ÷ 8). Es lo primero que se acaba, y esa descarga se comparte con el resto de la página.
- Con 10.000 reproducciones de 30 s (5.000 minutos): Cloudflare serían unos US$10 por mes (US$5 guardado + US$5 visto). En Mux no entran 60 videos en el plan gratis. En Bunny serían unos 80 GB: alrededor de US$1.

**Recomendación de costos:** probar con 1 o 2 negocios en Supabase (US$0). Si se usa, pasar a **Bunny Stream** (el más barato) o a **Cloudflare Stream** (más simple de calcular). Guardar en la base solo la dirección del video, para poder cambiar de proveedor.

## Moderación y bajas

- Suben solo los dueños, de su negocio, con la casilla "Tengo permiso de las personas que aparecen y de la música".
- Al principio, cada video queda **en revisión** hasta que Matias lo aprueba.
- Se saca cambiando su estado a `oculto` (desaparece al instante) y borrando el archivo. El dueño puede borrar los suyos cuando quiera.
- Botón "Reportar" que llega a Matias.
- Sin música con derechos de terceros; sin menores.

## Accesibilidad

Botón visible de pausa y de sonido, usables con teclado; subtítulos o un texto que describa el video; con "reducir movimiento" activado no se reproduce solo; sin destellos.

## SQL propuesto (sin ejecutar; solo para la prueba con Supabase)

```sql
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('video', 'video', true, 31457280, array['video/mp4', 'video/webm'])
on conflict (id) do nothing;

create table if not exists public.business_videos (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses (id) on delete cascade,
  video_url text not null check (video_url ~ '^https://'),
  poster_url text check (poster_url is null or poster_url ~ '^https://'),
  caption text not null check (char_length(btrim(caption)) between 2 and 200),
  duration_seconds smallint not null check (duration_seconds between 1 and 30),
  status text not null default 'revision' check (status in ('revision', 'publicado', 'oculto')),
  created_at timestamptz not null default now()
);
create index if not exists business_videos_idx on public.business_videos (business_id, status, created_at desc);

alter table public.business_videos enable row level security;
revoke all on public.business_videos from anon, authenticated;
grant select on public.business_videos to anon, authenticated;
-- El dueño no puede escribir "status": nace en revisión y solo lo cambia Matias o Claude.
grant insert (business_id, video_url, poster_url, caption, duration_seconds) on public.business_videos to authenticated;
grant delete on public.business_videos to authenticated;

drop policy if exists "videos: se ven los publicados" on public.business_videos;
create policy "videos: se ven los publicados" on public.business_videos
  for select to anon, authenticated using (status = 'publicado' or public.is_business_owner(business_id));
drop policy if exists "videos: el dueño sube" on public.business_videos;
create policy "videos: el dueño sube" on public.business_videos
  for insert to authenticated with check (
    public.is_business_owner(business_id)
    and video_url ~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/video/' || business_id::text || '/')
  );
drop policy if exists "videos: el dueño borra" on public.business_videos;
create policy "videos: el dueño borra" on public.business_videos
  for delete to authenticated using (public.is_business_owner(business_id));

-- Archivos: carpeta con el número del negocio.
create or replace function public.owns_video_path(p_name text)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  if p_name !~ '^[0-9]{1,18}/[A-Za-z0-9_-]+\.(mp4|webm|jpg)$' then return false; end if;
  return public.is_business_owner(split_part(p_name, '/', 1)::bigint);
end;
$$;
drop policy if exists "video: el dueño gestiona lo suyo" on storage.objects;
create policy "video: el dueño gestiona lo suyo" on storage.objects
  for all to authenticated
  using (bucket_id = 'video' and public.owns_video_path(name))
  with check (bucket_id = 'video' and public.owns_video_path(name));

commit;
```

Notas: la imagen fija (`poster_url`) iría en el bucket de fotos de `docs/fotos-historias-antes-despues.md`; la dirección con `supabase.co` se cambia si se pasa a otro proveedor. Los 30 segundos los declara el navegador: la revisión previa es la que lo confirma. Antes de aplicarlo, sumar un tope de videos por negocio.

## Cuándo hacerlo

Cuando se cumplan las tres: al menos 5 negocios reales activos, que ya estén subiendo fotos, y que alguno pida video.

## Preguntas para Matias

1. ¿Esperamos a tener negocios reales, como propone este documento?
2. ¿Revisás vos cada video antes de publicarlo?
3. ¿El video es del plan pago?
4. ¿Hasta cuánto por mes pagarías por un servicio de video?
5. ¿Cuántos videos por negocio? (Propuesta: 3.)
