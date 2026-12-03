# Avisos a dueños y clientes sin pagar la API de WhatsApp

**Tarea 174. Solo documento: sin código y sin ejecutar SQL.** Precios consultados el 3/12/2026.

## 1. App instalable y notificaciones push, en simple

- Una **PWA** es la misma web que se puede "Agregar a la pantalla de inicio": queda con ícono y se abre como una app.
- Una **notificación push** la manda nuestro servidor y el celular la muestra aunque la página esté cerrada.

**Se puede:** avisar en Android y en computadora desde el navegador; en iPhone/iPad (iOS 16.4 o más) **solo si la persona agregó la web a la pantalla de inicio**; sin pagar a Apple ni a Google ([WebKit](https://webkit.org/?p=13878)).

**No se puede:** mandar sin permiso (y hay que pedirlo después de un toque, no apenas entra); programar desde la web alarmas confiables sin conexión (los avisos salen del servidor); asegurar la hora exacta (el celular puede demorarlos por ahorro de batería). Los **botones dentro de la notificación** no andan en todos los celulares (en iPhone no conviene contar con ellos).

**Relación con la tarea 135** (app instalable y página sin conexión): esa tarea prepara el manifest y el *service worker*. Los avisos usan **ese mismo** service worker; no hay que crear otro. Primero la 135.

## 2. Qué avisar

| A quién | Aviso | Cuándo | Prioridad |
|---|---|---|---|
| Dueño | Turno nuevo | Al reservarse | Alta |
| Dueño | "Tu próximo turno es en 30 minutos" | 30 min antes | Media |
| Dueño | Turnos por cerrar | Una vez al día | Baja |
| Dueño | Cliente avisa que llega tarde | Al avisar | Media |
| Cliente | Recordatorio | El día anterior | Alta |
| Cliente | Recordatorio | 30 min antes | Media |
| Cliente | El negocio canceló o viene demorado | Al marcarlo | Alta |

El texto de un aviso se ve con el celular bloqueado: no poner teléfonos ni apellidos.

## 3. Botones y respaldo

- "Llego tarde" y "Cancelar": tocar la notificación abre la página del turno (con su link propio, ver `docs/cancelar-reserva.md`), donde están los botones. Donde el celular permita botones en la notificación, son un atajo a esa misma página. **Nunca cancelar sin una confirmación.**
- **Si el cliente no instaló ni dio permiso:** el panel muestra el botón de WhatsApp con el mensaje escrito (ya existe) y el dueño lo manda a mano.
- **Email (opcional):** pedir un email no obligatorio al reservar. Hay servicios con cuota gratis, pero suelen pedir dominio propio. Es una segunda etapa y obliga a cambiar `/privacidad`.

## 4. Cómo funcionaría por dentro

1. La persona toca "Avisarme". El navegador crea una **suscripción** (una dirección secreta de ese celular).
2. Se guarda en una tabla.
3. Claves **VAPID** (identifican a nuestro servidor): la pública va en una variable de entorno de Vercel; la **privada, solo como secreto de la función de Supabase**. Nunca en el repo. Las generan y cargan Matias o Claude.
4. Una **Edge Function** de Supabase, llamada cada 5 minutos por `pg_cron`, busca qué avisos tocan (hora de Argentina), los manda y los anota para no repetir. Turno nuevo puede dispararse al instante con un *Database Webhook*.
5. Si el celular responde que la suscripción ya no existe, se borra.

**Costos y límites (plan gratis de Supabase):** 500 MB de base y 500.000 llamadas de Edge Functions por mes ([facturación](https://supabase.com/docs/guides/platform/billing-on-supabase)). Cada 5 minutos son unas 8.900 llamadas por mes: sobra. El envío push en sí no se paga. Un proyecto gratis puede pausarse por inactividad, y pausado no manda nada.

## 5. SQL propuesto (sin ejecutar; lo revisa y aplica Claude)

Necesita antes `appointments.cancel_token` (`docs/cancelar-reserva.md`): es lo que permite que un cliente sin cuenta se suscriba **solo a su turno**.

```sql
begin;

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses (id) on delete cascade,
  appointment_id bigint references public.appointments (id) on delete cascade,  -- cliente
  user_id uuid references auth.users (id) on delete cascade,                    -- dueño
  endpoint text not null check (endpoint ~ '^https://' and char_length(endpoint) <= 600),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth_key text not null check (char_length(auth_key) <= 100),
  created_at timestamptz not null default now(),
  check ((appointment_id is null) <> (user_id is null))
);
create unique index if not exists push_sub_cliente on public.push_subscriptions (endpoint, appointment_id) where appointment_id is not null;
create unique index if not exists push_sub_duenio on public.push_subscriptions (endpoint, business_id, user_id) where user_id is not null;

-- Para no mandar dos veces el mismo aviso.
create table if not exists public.notification_log (
  subscription_id bigint not null references public.push_subscriptions (id) on delete cascade,
  appointment_id bigint not null references public.appointments (id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (subscription_id, appointment_id, kind)
);

alter table public.push_subscriptions enable row level security;
alter table public.notification_log enable row level security;  -- sin reglas: solo la función del servidor
revoke all on public.push_subscriptions from anon, authenticated;
revoke all on public.notification_log from anon, authenticated;

-- El dueño ve, crea y borra las suyas.
grant select, insert, delete on public.push_subscriptions to authenticated;
drop policy if exists "push: el dueño gestiona las suyas" on public.push_subscriptions;
create policy "push: el dueño gestiona las suyas" on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid() and public.is_business_owner(business_id))
  with check (user_id = auth.uid() and appointment_id is null and public.is_business_owner(business_id));

-- El cliente se suscribe solo con el código secreto de su turno; no puede leer nada.
create or replace function public.subscribe_booking_push(p_token uuid, p_endpoint text, p_p256dh text, p_auth text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare a public.appointments%rowtype;
begin
  select * into a from public.appointments where cancel_token = p_token and status <> 'cancelled';
  if not found then return false; end if;
  if (select count(*) from public.push_subscriptions where appointment_id = a.id) >= 3 then return false; end if;
  insert into public.push_subscriptions (business_id, appointment_id, endpoint, p256dh, auth_key)
  values (a.business_id, a.id, p_endpoint, p_p256dh, p_auth)
  on conflict do nothing;
  return true;
end;
$$;

create or replace function public.unsubscribe_booking_push(p_token uuid, p_endpoint text)
returns void
language sql security definer set search_path = public
as $$
  delete from public.push_subscriptions s
  using public.appointments a
  where a.cancel_token = p_token and s.appointment_id = a.id and s.endpoint = p_endpoint;
$$;

revoke execute on function public.subscribe_booking_push(uuid, text, text, text) from public;
revoke execute on function public.unsubscribe_booking_push(uuid, text) from public;
grant execute on function public.subscribe_booking_push(uuid, text, text, text) to anon, authenticated;
grant execute on function public.unsubscribe_booking_push(uuid, text) to anon, authenticated;

commit;
```

La función que envía debe aceptar solo direcciones de los servicios de push conocidos (Google, Mozilla, Apple, Microsoft), porque la dirección la manda el navegador. El horario programado (`pg_cron`) se configura aparte, al implementar.

## 6. Relación con los planes

Propuesta: **turno nuevo para el dueño, gratis** (es lo que hace útil a la página) y **recordatorios automáticos al cliente, en el plan pago** (`docs/planes-y-precios.md`). Lo decide Matias.

## 7. Pasos, en orden

| # | Tarea | Quién |
|---|---|---|
| 1 | App instalable y service worker (tarea 135) | Agente |
| 2 | Aplicar cancelar-reserva (si falta) y este SQL | Claude |
| 3 | Generar claves VAPID y cargarlas | Matias con Claude |
| 4 | Botón "Avisarme" en el panel y recepción del aviso | Agente |
| 5 | Edge Function para "turno nuevo" | Agente escribe, Claude despliega |
| 6 | Recordatorios programados (dueño y cliente) | Agente escribe, Claude despliega |
| 7 | Suscripción del cliente al confirmar la reserva | Agente |
| 8 | Texto de privacidad | Agente, con revisión de Matias |

## 8. Riesgos

- En iPhone poca gente va a agregar la web al inicio: el WhatsApp manual sigue siendo necesario.
- Un aviso que no llega genera reclamos: presentarlos como ayuda, no como garantía.
- Demasiados avisos hacen que la persona los apague.
- Se guardan datos del celular: hay que informarlo y borrarlos cuando el turno pasa.

## Ruta hacia una app de tienda

| Nivel | Qué es | A favor | En contra | Costo de publicar |
|---|---|---|---|---|
| 1. PWA + push del servidor | La web, instalable | Un solo código, sin revisión de tiendas, actualiza al instante | No está en las tiendas; iPhone exige pasos extra; sin alarmas locales confiables | US$0 |
| 2. La web envuelta (Capacitor; TWA solo para Android) | La misma web dentro de una app | Está en Google Play y App Store. Con Capacitor puede programar **alarmas locales sin conexión**, como los juegos (una TWA no suma eso por sí sola) | Mantener dos publicaciones; Apple puede rechazar apps que son solo una web sin nada propio; hace falta una Mac o un servicio que compile para iPhone | Google **US$25 una sola vez**; Apple **US$99 por año** |
| 3. App nativa | Programada aparte | La mejor experiencia y acceso total al celular | Varias veces más trabajo y mantenimiento | Lo mismo que el 2, más el desarrollo |

Fuentes: [registro en Google Play](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en), [membresía de Apple](https://developer.apple.com/programs/whats-included/). Dato importante: las cuentas **personales** nuevas de Google necesitan una prueba cerrada con **al menos 12 personas durante 14 días seguidos** antes de publicar ([requisito](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB)). Verificar todo otra vez antes de pagar.

**Cuándo pasar de nivel (propuesta):**
- Quedarse en el 1 mientras se consiguen los primeros negocios reales.
- Pasar al 2 cuando haya negocios que usen la agenda todos los días y pidan avisos que el 1 no resuelve, o cuando muchos clientes vuelvan a reservar.
- Pensar en el 3 solo si la app es el producto principal y hay ingresos para mantenerla.

Como Mercado Libre, que empezó en la web y hoy se usa mucho desde la app: la web primero permite aprender barato.

## Preguntas para Matias

1. ¿Empezamos solo con "turno nuevo" para el dueño?
2. ¿Los recordatorios automáticos al cliente son del plan pago?
3. ¿Querés pedir email opcional al reservar?
4. ¿Con cuántas horas de anticipación se puede cancelar desde el aviso?
5. ¿Te interesa estar en las tiendas dentro del próximo año? ¿Tenés 12 personas para la prueba de Google?
6. ¿La cuenta de las tiendas sería a tu nombre o al de una empresa?
