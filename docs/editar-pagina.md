# Editar mi página desde el panel: diseño y SQL

**Esto es solo un diseño (tarea 67).** No se cambió el código ni la base. El SQL **no se ejecutó en Supabase**: se probó únicamente en una base local descartable que imita a Supabase. Lo aplica Claude (planificador) después de revisarlo.

## En pocas palabras

Hoy lo que ven los clientes sale de un archivo del programa (`data/businesses.ts`). La idea es que el dueño pueda cambiarlo solo desde su panel, y que su página lo muestre. Se hace en dos pasos: primero la base (este documento), después las pantallas.

## 1. Qué se va a poder editar

| Lo que ve el cliente | Dónde se guarda | ¿Ya existe en la base? | Qué usa hoy la página |
|---|---|---|---|
| Descripción del negocio | `businesses.description` | No, columna nueva | El archivo |
| Número de WhatsApp | `businesses.whatsapp` | No, columna nueva | El archivo (números **de ejemplo**, inventados) |
| Dirección | `businesses.address` | No, columna nueva | El archivo (ningún negocio la tiene cargada) |
| Color del negocio | `businesses.accent` | No, columna nueva | El archivo |
| Horario de cada profesional | `staff.start_hour` y `staff.end_hour` | **Sí**. El panel ya los edita | El archivo (por eso hoy los cambios no se ven) |

No se agrega un horario general del negocio: la página ya arma los horarios a partir de los de cada profesional.

Quedan fuera por ahora: nombre del negocio, dirección web (`slug`), rubro, ciudad, fotos, servicios y precios.

### Colores: una lista cerrada

El dueño elige entre colores preparados, no cualquier color. Así el texto blanco encima siempre se lee. Los primeros cinco son los que ya usan los negocios de ejemplo:

| Valor en la base | `main` | `to` | `soft` |
|---|---|---|---|
| `frambuesa` | `#9d174d` | `#7e22ce` | `#fce7f3` |
| `coral` | `#be123c` | `#a21caf` | `#ffe4e6` |
| `bosque` | `#115e59` | `#0f766e` | `#ccfbf1` |
| `terracota` | `#9a3412` | `#b45309` | `#ffedd5` |
| `oceano` | `#1d4ed8` | `#0e7490` | `#dbeafe` |

Sumar un color significa agregarlo en el código **y** en la regla `businesses_accent_valido`.

## 2. SQL

Se puede correr más de una vez sin romper nada. Supone aplicados los pasos A y B de `supabase-schema.md` (tabla `businesses` y función `is_business_owner`).

```sql
begin;

-- Columnas nuevas, todas opcionales: vacías, la página sigue mostrando lo del archivo.
alter table public.businesses add column if not exists description text;
alter table public.businesses add column if not exists whatsapp    text;
alter table public.businesses add column if not exists address     text;
alter table public.businesses add column if not exists accent      text;

-- Límites (se borran y se vuelven a crear para poder repetir el script).
alter table public.businesses drop constraint if exists businesses_description_corta;
alter table public.businesses add constraint businesses_description_corta
  check (description is null or char_length(description) <= 500);

alter table public.businesses drop constraint if exists businesses_whatsapp_formato;
alter table public.businesses add constraint businesses_whatsapp_formato
  check (whatsapp is null or whatsapp = '' or whatsapp ~ '^\+?[0-9 ()-]{8,25}$');

alter table public.businesses drop constraint if exists businesses_address_corta;
alter table public.businesses add constraint businesses_address_corta
  check (address is null or char_length(address) <= 120);

alter table public.businesses drop constraint if exists businesses_accent_valido;
alter table public.businesses add constraint businesses_accent_valido
  check (accent is null or accent in ('frambuesa', 'coral', 'bosque', 'terracota', 'oceano'));

-- Solo el dueño actualiza su fila. La segunda condición impide pasarle el negocio a otra cuenta.
drop policy if exists "businesses: el dueño edita el suyo" on public.businesses;
create policy "businesses: el dueño edita el suyo" on public.businesses
  for update to authenticated
  using (public.is_business_owner(id))
  with check (public.is_business_owner(id) and owner_id = auth.uid());

-- Y solo puede tocar estas cuatro columnas (ni la dirección web, ni el nombre, ni el dueño).
revoke update on public.businesses from anon, authenticated;
grant update (description, whatsapp, address, accent) on public.businesses to authenticated;

commit;
```

### Qué cambia respecto de hoy

- Ya existe una regla para que el dueño edite su fila, pero hoy le deja cambiar **cualquier columna**, incluida la dirección web (`slug`). Si la cambiara, su página y su panel dejarían de encontrarse. Con este SQL queda limitado a las cuatro columnas nuevas.
- Leer sigue siendo público, igual que ahora. El panel y la tarea que mantiene despierta la base solo leen `businesses`: no se ven afectados.
- Desde el conector o el panel de Supabase se puede seguir editando todo.

### Para comprobar después de aplicarlo

```sql
select column_name from information_schema.column_privileges
where table_schema = 'public' and table_name = 'businesses'
  and grantee = 'authenticated' and privilege_type = 'UPDATE'
order by column_name;
-- Tiene que devolver: accent, address, description, whatsapp
```

### Cuidado si después se aplica `alta-de-negocios.md`

Ese diseño usa las mismas columnas `description` y `whatsapp`:

1. En su bloque 1, escribir `add column if not exists` (si no, falla porque ya existen).
2. En su bloque 3, agregar `address` y `accent` a la lista de `grant update (...)`: ese bloque quita todos los permisos de edición y vuelve a dar solo los de su lista.

## 3. Cómo se combina con los datos de ejemplo

Regla general: **la base manda si el dato está cargado; si no, se usa el archivo.**

| Dato | Vacío en la base (`null`) | Texto vacío (`''`) | Con valor |
|---|---|---|---|
| `description` | Archivo | Archivo (la página nunca queda sin descripción) | Base |
| `whatsapp` | Archivo | **Se oculta el botón** (el dueño lo borró a propósito) | Base, si es un número válido; si no, se oculta |
| `address` | Archivo | **Se oculta** la dirección y el mapa usa nombre y barrio | Base |
| `accent` | Archivo | No se permite | El color de la lista |
| Horarios del personal | Se lee la fila de cada profesional; si no está, archivo | — | Base, si inicio y fin son válidos y el fin es posterior |

- Si la base no responde en 3 segundos (por ejemplo, proyecto pausado), la página se muestra completa con el archivo.
- Los profesionales se cruzan por su número, con la traducción que ya hace `lib/dbIds.ts`.

## 4. Pasos siguientes (tareas sugeridas)

1. **Claude** aplica el SQL y hace la comprobación.
2. **Antes de que la página lea la base:** comparar los horarios de `staff` con los del archivo. Pueden haber cambiado desde el panel y empezarían a verse.
3. La página del negocio lee la base y la combina según la tabla de arriba: inicio, servicios, reserva (incluidos los horarios ofrecidos), colores, tarjeta para compartir y datos para buscadores. La pantalla de servicios hoy se arma en el navegador y va a necesitar recibir los datos ya combinados. Antes de programarlo, leer la guía de Next sobre cuánto tiempo se guardan las páginas (`node_modules/next/dist/docs/`).
4. El panel suma el formulario "Editar mi página", que avisa si no se pudo guardar.
5. La pantalla **Personal** tiene que avisar cuando falla el guardado y rechazar un fin anterior al inicio (hoy no hace ninguna de las dos cosas).

## Preguntas para Matias

1. ¿Alcanza con elegir entre cinco colores, o querés más?
2. ¿Hace falta marcar días cerrados (por ejemplo, domingo)? Hoy el horario es igual todos los días. Se relaciona con la tarea 86 (bloqueos de agenda).
3. ¿El dueño tiene que poder cambiar también el nombre del negocio?
4. Si el dueño cambia el nombre de una profesional en el panel, ¿la página pública tiene que mostrarlo?
