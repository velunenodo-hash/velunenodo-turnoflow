# Cobrar el plan pago y las señas con Mercado Pago (diseño)

**Tarea 197. Solo documento: no se cambió código ni base, y el SQL no se ejecutó.** Información pública consultada el 3/12/2026. Lo marcado **(verificar)** hay que confirmarlo en la cuenta real antes de decidir. No soy contador ni abogado: la parte impositiva la define un profesional.

## En pocas palabras

- **Hay dos cobros distintos.** (1) El negocio le paga a la plataforma la suscripción del plan pago. (2) El cliente le paga al negocio una seña al reservar.
- **Recomendado para la suscripción:** empezar con un **plan de suscripción de Mercado Pago creado a mano** (sin programar) y activar el plan pago desde la base cuando se ve el cobro.
- **Recomendado para la seña:** empezar con **el link o alias propio del negocio** y confirmación manual. La plata nunca pasa por la plataforma.
- La integración automática viene después, cuando el trabajo manual moleste (por ejemplo, más de 15 o 20 negocios pagos).

## 1. Cobrar la suscripción del plan pago

| Opción | Ventajas | Contras | Costo por cobro | Esfuerzo |
|---|---|---|---|---|
| **A. Plan de suscripción creado en Mercado Pago** (se comparte un link) | Sin programar; cobra solo cada mes; reintenta los pagos rechazados; el negocio paga con tarjeta o dinero en cuenta | La activación del plan en la plataforma es a mano; cambiar el precio se hace en Mercado Pago | Comisión de Mercado Pago según en cuánto tiempo se libera la plata (ver abajo) | Muy bajo (una tarde) |
| **B. Link de pago mensual a mano** | Lo más simple de entender; sirve para el primer mes de prueba | Hay que mandar el link y revisar todos los meses; muchos se van a atrasar | Comisión de Mercado Pago **(verificar la del link de pago)** | Nada de programación, trabajo mensual |
| **C. Transferencia con aviso** | Normalmente sin comisión **(verificar con tu cuenta y tu situación impositiva)** | Todo a mano: pedir comprobante, mirar que haya entrado, recordar | Sin comisión de cobro | Nada de programación, más trabajo mensual |
| **D. Suscripciones integradas** (la plataforma crea la suscripción y recibe avisos) | El plan se activa y se corta solo | Hay que programarlo, probarlo y cuidar la seguridad | Igual que A | Alto |

**Comisiones publicadas para suscripciones** ([página de suscripciones](https://www.mercadopago.com.ar/herramientas-para-vender/suscripciones)), más IVA: al instante 6,99 %; a 10 días 4,49 %; a 18 días 3,39 %; a 35 días 1,49 %. **(Verificar:** la tabla de la página se lee con dificultad, cambia seguido y puede haber impuestos provinciales.)

Ejemplo con un precio **inventado** de $10.000: a 35 días Mercado Pago se queda con unos $180 (1,49 % + IVA); al instante, con unos $846.

**Conviene A**, con C como alternativa para quien no quiera usar tarjeta. Más información: [planes de suscripción](https://www.mercadopago.com.ar/developers/es/docs/subscription-plans/landing).

### Cómo sería el mes a mes con A

1. El negocio pide el plan pago por WhatsApp (el botón de `/planes`).
2. Matias le manda el link de suscripción.
3. Cuando ve el cobro en Mercado Pago, Claude marca el negocio como pago en la base con fecha de vencimiento.
4. Si un mes no entra, hay unos días de gracia (**decide Matias**) y después vuelve al plan gratis. **Nunca se borran datos** por no pagar: solo vuelven los límites del plan gratis.

## 2. Señas al reservar (la plata es del negocio)

| Opción | Cómo funciona | Ventajas | Contras |
|---|---|---|---|
| **1. Alias o link propio del negocio** (recomendada para empezar) | El negocio carga en su panel el alias o su link de pago y cuánto pide de seña. Al reservar, el cliente lo ve y el turno queda pendiente hasta que el negocio revisa el pago y confirma | La plataforma no toca plata; poco trabajo; cada negocio usa lo que ya tiene | Revisión a mano; el monto del link puede no coincidir |
| **2. El negocio conecta su cuenta** (autorización de Mercado Pago, "OAuth") | El negocio autoriza a la plataforma una vez; cada reserva genera un cobro **en la cuenta del negocio**; Mercado Pago avisa y el turno se confirma solo | Automático y prolijo | Mucho más trabajo; hay que guardar y renovar permisos muy sensibles; soporte cuando algo falla |

En la opción 2, el permiso que entrega Mercado Pago dura 180 días y se renueva con un segundo código ([documentación](https://www.mercadopago.com.ar/developers/es/docs/security/oauth/creation)). La plataforma **no** cobraría comisión: ya está decidido que no hay comisión por turno.

**Antes de pedir señas hay que decidir y escribir:** cuándo se devuelve, con cuánta anticipación se puede cancelar y quién responde (siempre el negocio). Los textos de `/terminos` hoy dicen que la página no cobra nada: habría que actualizarlos. **(Verificar con un profesional** las reglas de defensa del consumidor sobre devoluciones.)

## 3. Qué habría que agregar (propuesta, SIN ejecutar)

### SQL

Supone que `docs/planes-sql.md` puede estar aplicado o no: lo revisa Claude antes de correrlo y ajusta los nombres. Solo agrega; no borra nada.

```sql
begin;

-- Historial de cobros del plan pago. Solo lo escribe quien administra la plataforma.
create table if not exists public.subscription_payments (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses (id) on delete restrict,
  method text not null check (method in ('mp_suscripcion', 'mp_link', 'transferencia')),
  amount numeric(12, 2) not null check (amount > 0),
  paid_at timestamptz not null,
  covers_until date not null,
  external_id text unique,           -- número de operación de Mercado Pago: evita cargarlo dos veces
  note text,
  created_at timestamptz not null default now()
);
alter table public.subscription_payments enable row level security;
revoke all on public.subscription_payments from anon, authenticated;
grant select on public.subscription_payments to authenticated;
drop policy if exists "pagos: el dueño ve los suyos" on public.subscription_payments;
create policy "pagos: el dueño ve los suyos" on public.subscription_payments
  for select to authenticated using (public.is_business_owner(business_id));

-- Datos de seña del negocio (opción 1). Es público: el cliente tiene que verlos al reservar.
create table if not exists public.deposit_settings (
  business_id bigint primary key references public.businesses (id) on delete cascade,
  active boolean not null default false,
  amount numeric(12, 2) check (amount is null or amount > 0),
  alias text check (alias is null or alias ~ '^[A-Za-z0-9.-]{6,20}$'),
  payment_link text check (
    payment_link is null or payment_link ~ '^https://(mpago\.la|(www\.)?mercadopago\.com\.ar)/'
  ),
  policy text check (policy is null or char_length(policy) <= 300)
);
alter table public.deposit_settings enable row level security;
revoke all on public.deposit_settings from anon, authenticated;
grant select on public.deposit_settings to anon, authenticated;
grant insert, update on public.deposit_settings to authenticated;
drop policy if exists "seña: se lee si está activa" on public.deposit_settings;
create policy "seña: se lee si está activa" on public.deposit_settings
  for select to anon, authenticated using (active or public.is_business_owner(business_id));
drop policy if exists "seña: el dueño crea" on public.deposit_settings;
create policy "seña: el dueño crea" on public.deposit_settings
  for insert to authenticated with check (public.is_business_owner(business_id));
drop policy if exists "seña: el dueño cambia" on public.deposit_settings;
create policy "seña: el dueño cambia" on public.deposit_settings
  for update to authenticated
  using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id));

commit;
```

Más adelante (opción 2 o D) harían falta además: una tabla de permisos de cada negocio (guardados cifrados y **sin ningún acceso** para el público ni el navegador), una tabla de avisos recibidos (para no procesar dos veces el mismo) y una columna de estado de la seña en los turnos.

### Avisos automáticos (webhooks), solo para D y la opción 2

Mercado Pago llama a una dirección de la plataforma cuando pasa algo con un pago ([documentación](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/payment-notifications)):

- La dirección responde 200 o 201 en menos de 22 segundos; si no, Mercado Pago reintenta.
- Cada aviso trae una firma (`x-signature`) que se valida con una clave secreta guardada en Vercel, nunca en el código.
- Interesan los avisos de pagos y de suscripciones **(verificar los nombres exactos de cada evento al implementar)**.

### Cómo evitar fraudes y errores

- **Nunca** dar por pagado algo porque el cliente volvió a la página o mandó una captura: las capturas se falsifican. En el circuito manual, el negocio mira el movimiento **en su cuenta**.
- Con avisos automáticos: validar la firma, y además preguntarle a Mercado Pago por ese pago y comprobar monto, moneda, cuenta que cobra y a qué turno corresponde.
- Guardar el número de operación y no aceptarlo dos veces.
- El link de pago del negocio solo puede ser de Mercado Pago (la propuesta de SQL lo exige), para que no se cuele un link engañoso.
- Si alguien cambia el alias de un negocio, la plata iría a otro lado: pedir la clave otra vez para cambiarlo y avisarle al dueño.
- La plataforma no pide ni guarda datos de tarjetas.

## 4. Qué hace falta de Matias

- Una cuenta de Mercado Pago de vendedor a su nombre, con la identidad verificada.
- Hablar con un contador sobre **monotributo**, categoría, **factura** al negocio por la suscripción e Ingresos Brutos **(verificar)**.
- Precio del plan pago, días de gracia y política de devoluciones.
- Revisar los términos de Vercel: el plan gratis (Hobby) es para uso no comercial, así que **antes de cobrar el primer peso** habría que pasar a un plan que lo permita ([plan Hobby](https://vercel.com/docs/plans/hobby), [términos](https://vercel.com/terms)).

## Recomendación y orden de pasos

1. Matias define precio y habla con el contador.
2. Crear el plan de suscripción en Mercado Pago (opción A) y probarlo con un monto chico.
3. Resolver el plan de Vercel antes del primer cobro.
4. Registrar los cobros en la base (tabla de pagos) y marcar a mano quién es pago.
5. Si los negocios del piloto piden señas: opción 1 (alias o link propio).
6. Recién con volumen: suscripciones integradas y, después, conexión de la cuenta del negocio.

## Decide Matias

1. ¿Va la opción A (y transferencia como alternativa)?
2. ¿Qué precio y cuántos días de gracia?
3. ¿Las señas entran ahora (opción 1) o después del piloto?
4. ¿En cuánto tiempo querés que se libere la plata? (define la comisión)
