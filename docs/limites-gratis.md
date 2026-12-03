# Límites del plan gratis (Vercel y Supabase) y qué hacer

**Tarea 200. Solo documento: no se cambió nada y el SQL no se ejecutó.** Consultado el **3/12/2026** en las páginas oficiales; los números cambian, volver a mirarlos cada tanto.

## Qué mirar cada semana (5 minutos)

1. **Vercel → Usage:** Deployment Storage, Functions Storage, Fast Data Transfer y Active CPU.
2. **Supabase → Usage** (de la organización): tamaño de la base, Storage y Egress.
3. **Que Supabase no esté pausado:** abrir `/estado` en la página.

| Si algo está en… | Qué hacer |
|---|---|
| Menos de 60 % | Nada |
| 60 a 80 % | Anotarlo y mirarlo cada 2 o 3 días |
| **Más de 80 %** | Aplicar ese mismo día las acciones de la tabla y avisar al planificador |
| Más de 90 % | Frenar las tandas de agentes hasta que baje (si es de Vercel) |

## Vercel (plan Hobby)

| Límite | Incluido gratis | Qué lo consume acá | Si pasa de 80 % |
|---|---|---|---|
| Deployment Storage | 10 GB | Cada versión guardada (los PR y los agentes crean muchas) | Bajar la retención y borrar vistas previas viejas |
| Functions Storage | **(verificar en Usage;** usuarios reportan 10 GB**)** | El código de servidor de cada versión guardada | Igual que arriba, y menos versiones |
| Versiones por día | 100 | Cada push a una rama con vista previa | Agrupar commits; ampliar `ignoreCommand` |
| Transferencia (Fast Data Transfer) | 100 GB al mes | Fotos, música del Explorar, páginas | Comprimir fotos y audio; no cargar lo que no se ve |
| Transferencia al origen | 10 GB al mes | Pedidos que llegan hasta el servidor | Más páginas guardadas en caché |
| Pedidos al CDN | 1.000.000 al mes | Cada archivo que baja un visitante | Menos archivos por página |
| Llamadas a funciones | 1.000.000 al mes | Páginas dinámicas, `/api/redes`, `/api/keepalive` | Revisar qué página se arma en cada visita |
| CPU activa | 4 horas al mes | Igual; las imágenes para Instagram son lo más pesado | Igual |
| Memoria | 360 GB-hora al mes | Igual | Igual |
| Imágenes (transformaciones) | 5.000 al mes | La optimización de imágenes de Next | Subir imágenes ya del tamaño justo |
| Retención de versiones | 30 días por defecto | — | Bajarla (ver abajo) |

Fuentes: [plan Hobby](https://vercel.com/docs/plans/hobby), [Deployment Storage](https://vercel.com/docs/deployment-storage), [retención](https://vercel.com/docs/deployment-retention). Los minutos de build no figuran en la tabla oficial consultada **(verificar en Usage)**.

**Ojo:**

- Si te pasás de los 10 GB de Deployment Storage, Vercel **puede bloquear nuevas publicaciones** hasta liberar espacio.
- En general, al superar un límite hay que esperar 30 días para volver a usar esa función.
- El 3/12 hubo **114 versiones en un día**, por encima de las 100 diarias que publica Vercel.
- El plan Hobby es para **uso no comercial**: revisar antes de cobrarle a un negocio ([términos](https://vercel.com/terms)).

### Acciones para bajarlo (en este orden)

1. **Retención:** en el proyecto, *Settings → Build and Deployment → Deployment Retention Policy*. Poner el plazo más corto que ofrezca para vistas previas, canceladas y con error. Vercel igual conserva la publicada y las últimas 3. Lo borrado se puede restaurar por un tiempo.
2. **Borrar a mano** vistas previas viejas. El número de Usage **no baja de golpe**: se mide por día.
3. **Cerrar PR y borrar ramas ya mergeadas:** la última vista previa de una rama con PR abierto se conserva.
4. **Menos versiones:** `vercel.json` ya saltea las ramas `plan/*` y los commits "Corrida en curso" con `ignoreCommand`. Se puede sumar: commits que solo cambian documentos (`docs/`, `BACKLOG.md`). Ojo: el integrador exige Vercel en verde, así que probarlo antes.
5. **Archivos más livianos:** hoy `public/` pesa unos 3,8 MB (seis audios de 240 a 385 KB y algunas fotos; `public/demo/team3.jpg` pesa unos 800 KB y es la primera candidata a comprimir).

## Supabase (plan Free)

| Límite | Incluido gratis | Qué lo consume acá | Cuándo avisar y qué hacer (80 %) |
|---|---|---|---|
| Base de datos | 500 MB por proyecto | Turnos, reseñas, servicios | 400 MB. Falta mucho; revisar tablas que crecen solas |
| Archivos (Storage) | 1 GB (máx. 50 MB por archivo) | Historias y fotos de antes/después | 800 MB. Limpiar historias vencidas |
| Descarga (Egress) | 5 GB, más 5 GB de caché | Cada foto y cada consulta | 4 GB. Es **lo primero que se puede agotar** con fotos: cargar solo las que se ven |
| Usuarios activos | 50.000 al mes | Dueños y quienes reseñan | Muy lejos |
| Proyectos activos | 2 | Este proyecto | No crear proyectos de prueba de más |
| Pausa por inactividad | Tras 1 semana sin actividad | — | El aviso diario `/api/keepalive` lo evita; si se pausa, reanudar desde el panel |
| Correos de ingreso (envío incluido) | **2 por hora**, y **solo a direcciones del equipo** del proyecto | El código para reseñar | Antes de lanzar, configurar un envío de correo propio (SMTP) |
| Registro de eventos | 1 día | — | Si falla algo, mirar el mismo día |

Fuentes: [precios](https://supabase.com/pricing), [límites de ingreso](https://supabase.com/docs/guides/auth/rate-limits), [envío de correo](https://supabase.com/docs/guides/auth/auth-smtp).

**Importante sobre los correos:** con el envío incluido, una clienta cualquiera **no recibe** el código. Confirmar en *Authentication* si ya hay un SMTP propio **(verificar)**; con SMTP propio el límite inicial es de 30 por hora y se puede ajustar.

## Limpieza de historias vencidas

El panel ya borra las historias vencidas de un negocio cuando su dueño lo abre (`lib/ownerStories.ts`). Quedan las de quienes no entran. **No ejecutar sin revisión de Claude.**

Los archivos **no** se deben borrar con SQL: borrar la fila de `storage.objects` puede dejar el archivo ocupando lugar. Se borran desde *Storage* en el panel de Supabase (o con su API).

```sql
-- 1) Solo mira: cuántas hay vencidas hace más de 7 días y cuáles son sus archivos.
select id, business_id, expires_at,
       split_part(media_url, '/object/public/media/', 2) as archivo
from public.stories
where expires_at < now() - interval '7 days'
order by expires_at;

-- 2) Solo mira: archivos de historias que ya no tienen fila (sueltos), y cuánto pesan.
select o.name, (o.metadata->>'size')::bigint as bytes
from storage.objects o
where o.bucket_id = 'media'
  and o.name like '%/stories/%'
  and o.created_at < now() - interval '1 day'
  and not exists (
    select 1 from public.stories s
    where split_part(s.media_url, '/object/public/media/', 2) = o.name
  );

-- 3) BORRA filas (solo historias vencidas hace más de 7 días).
--    Correr después de anotar los archivos de la consulta 1, y borrar esos archivos desde Storage.
delete from public.stories where expires_at < now() - interval '7 days';
```

## Si no alcanza

Primero las acciones de arriba. Si aun así se pasa de forma sostenida, o se empieza a cobrar, toca evaluar los planes pagos de [Vercel](https://vercel.com/docs/plans/hobby) y [Supabase](https://supabase.com/pricing). Matias quiere seguir gratis hasta cerrar el diseño definitivo.
