# Medir visitas y reservas sin romper la privacidad

**Tarea 169. Solo documento: no se cambió código ni base, y el SQL no se ejecutó.** Precios consultados el 3/12/2026; volver a mirarlos antes de decidir.

## Qué conviene medir

| Dato | Para qué sirve |
|---|---|
| Visitas al sitio de cada negocio | Mostrarle al dueño que la página le trae gente |
| Toques en "Reservar" | Saber si el sitio convence |
| Reservas completadas | Cuántas visitas terminan en turno |
| Origen del link (`?ref=compartido`, `qr`, `instagram`, `explorar`) | Saber de dónde llegan los clientes y, más adelante, armar "Destacado" |

**Qué no se mide:** nombre, teléfono, dirección IP, ubicación exacta, ni se sigue a una persona entre páginas o días. Sin cookies.

## Opciones

| Opción | A favor | En contra | Costo |
|---|---|---|---|
| **Vercel Web Analytics** | Se activa en minutos; sin cookies | En el plan gratis (Hobby): 50.000 eventos por mes entre todos los proyectos, 1 mes de historial y **sin eventos propios** (no cuenta toques en "Reservar"). El dueño de un negocio no ve los números | Gratis con esos límites. Con eventos propios hace falta Pro (US$20 por usuario por mes, más US$0,03 cada 1.000 eventos) |
| **Servicio externo de analítica** (Plausible, Umami y similares) | Panel lindo, pensado para privacidad | Otra cuenta, otro costo o un servidor que mantener; mostrarle a cada dueño lo suyo es trabajo extra | Variable; mirar sus precios |
| **Tabla propia en Supabase** (recomendada) | Cada dueño ve sus números en el panel; solo se guardan totales por día; gratis a esta escala | Hay que programarlo; los números se pueden inflar a propósito; no distingue personas (cuenta visitas, no visitantes) | US$0 dentro del plan gratis |

Fuentes: [precios de Vercel Web Analytics](https://vercel.com/docs/analytics/limits-and-pricing), [plan Hobby](https://vercel.com/docs/plans/hobby). Aparte de la medición: según las condiciones de Vercel, el plan Hobby es para uso no comercial; antes de cobrarle a un negocio hay que revisarlo en sus [términos](https://vercel.com/terms).

## Recomendación

**Tabla propia con totales diarios.** Un renglón por negocio, día, tipo de evento y origen, con un contador. Con 100 negocios, 3 eventos y 5 orígenes son como mucho 1.500 renglones chicos por día. Si además querés ver visitas generales de la plataforma, se puede sumar Vercel Web Analytics gratis.

## SQL propuesto (sin ejecutar; lo revisa y aplica Claude)

```sql
begin;

create table if not exists public.daily_stats (
  business_id bigint not null references public.businesses (id) on delete cascade,
  day date not null,
  event text not null check (event in ('visita', 'toque_reservar', 'reserva')),
  source text not null default 'directo'
    check (source in ('directo', 'compartido', 'qr', 'instagram', 'explorar')),
  total integer not null default 0 check (total >= 0),
  primary key (business_id, day, event, source)
);

alter table public.daily_stats enable row level security;
revoke all on public.daily_stats from anon, authenticated;
grant select on public.daily_stats to authenticated;

-- Solo el dueño lee los números de su negocio. Nadie escribe directo.
drop policy if exists "daily_stats: el dueño lee los suyos" on public.daily_stats;
create policy "daily_stats: el dueño lee los suyos" on public.daily_stats
  for select to authenticated using (public.is_business_owner(business_id));

-- Única forma de sumar: de a 1, con valores de la lista, en la fecha de Argentina.
create or replace function public.track_event(p_business_id bigint, p_event text, p_source text default 'directo')
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_event is null or p_event not in ('visita', 'toque_reservar', 'reserva') then return; end if;
  if not exists (select 1 from public.businesses b where b.id = p_business_id) then return; end if;
  insert into public.daily_stats (business_id, day, event, source, total)
  values (
    p_business_id,
    (now() at time zone 'America/Argentina/Buenos_Aires')::date,
    p_event,
    case when p_source in ('directo', 'compartido', 'qr', 'instagram', 'explorar') then p_source else 'directo' end,
    1
  )
  on conflict (business_id, day, event, source)
  do update set total = public.daily_stats.total + 1;
end;
$$;
revoke execute on function public.track_event(bigint, text, text) from public;
grant execute on function public.track_event(bigint, text, text) to anon, authenticated;

commit;
```

## Cómo se usaría (tareas chicas, más adelante)

1. Claude aplica el SQL.
2. El sitio llama a `track_event` al abrirse, al tocar "Reservar" y al confirmar. Una vez por pestaña para no contar recargas. Si falla, no pasa nada.
3. No contar los negocios de ejemplo ni las visitas del dueño con sesión.
4. El panel muestra "Esta semana: X visitas, Y reservas" y de dónde vinieron.
5. Sumar una línea a `/privacidad`: "contamos visitas en forma anónima, sin cookies".

**Cuidado:** cualquiera puede llamar a la función muchas veces e inflar los números. Sirven para orientarse, **no** para cobrar ni para premiar con "Destacado" sin una revisión.
