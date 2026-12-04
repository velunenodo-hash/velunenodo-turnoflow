# Cómo evitar reservas falsas sin pedir cuenta

**Tarea 213. Solo documento: no se cambió código ni base.** 4/12/2026. Los esfuerzos son estimaciones.

## Cómo está hoy

La página frena robots simples y errores: campo trampa, 3 segundos de espera y 3 reservas por día por teléfono **en ese navegador** (`lib/bookingGuard.ts`). Alguien que quiera molestar puede borrar el navegador o mandar pedidos directo a la base (ver `docs/seguridad.md`). El turno ya entra como **pendiente** y no se pueden tomar dos veces el mismo profesional y horario de inicio.

## Para elegir

| Opción | Para el cliente | Para el negocio | Frena | No frena | Esfuerzo | Base de datos |
|---|---|---|---|---|---|---|
| **1. Límites** por teléfono, email y dispositivo | Nada nuevo, salvo que se pase | Elige poco o nada | Que una persona llene la agenda; repeticiones | Quien inventa teléfonos y emails distintos | Bajo (1 a 2 tareas) | Que **la base** cuente turnos futuros activos por teléfono y email y rechace de más; guardar el email del cliente. El límite por dispositivo sigue siendo solo del navegador |
| **2. Código de 6 dígitos** por email, sin cuenta | Escribe su email, copia el código y confirma | Activa un interruptor | Emails inventados y robots simples | Quien usa muchos emails reales o descartables | Medio (3 a 4 tareas) y un servicio de correo propio | Códigos guardados cifrados, con vencimiento e intentos; la reserva solo entra por una función que valide el código; cerrar la creación directa en esos negocios |
| **3. Seña** con Mercado Pago | Paga una parte antes | Carga alias o link y **revisa a mano** al empezar | Casi todas las bromas y muchas ausencias | Comprobantes truchos si no se revisan; turnos pendientes sin pagar si no vencen | Manual: bajo a medio. Automática: alto | Monto y alias del negocio, estado del pago por turno; automática: permisos de cada negocio y avisos de pago (`docs/pagos-mercadopago.md`) |
| **4. Vence solo** si no se confirma | Ve "pendiente de confirmación" y un plazo | Tiene que confirmar a tiempo | Que la basura ocupe horarios para siempre | La creación de turnos falsos; puede cancelar turnos buenos si el negocio no mira | Medio (2 tareas) | Fecha de vencimiento por turno, plazo por negocio y una tarea programada que cancele; los horarios vencidos dejan de contar como ocupados |

## Recomendación

1. **Primero 1 y 2** (como propuso el planificador). Los límites en la base son baratos y valen para todos; el código se activa por negocio.
2. **Después 3**, cuando se resuelvan los cobros. Cada negocio elige: pedir seña **o** pedir código.
3. **4 solo si hace falta**, apagada por defecto.

**Costos y avisos:**
- El correo que trae Supabase no sirve para clientes (2 por hora y solo al equipo, `docs/limites-gratis.md`). Hace falta uno propio. Por ejemplo, [Resend](https://resend.com/pricing) publica un plan gratis de 3.000 correos al mes con tope de 100 por día (consultado el 4/12/2026), y conviene tener dominio propio (`docs/costos-y-hosting.md`).
- El código lo tiene que generar y enviar algo del lado del servidor, con una clave que va en las variables de entorno, nunca en el código. También necesita tope de pedidos de código, o se usa para mandar correos a terceros.
- Guardar el email del cliente obliga a actualizar `/privacidad`.
- Si aparece un ataque automático, sumar un control anti-robots (por ejemplo Cloudflare Turnstile).

## Tareas listas para copiar al backlog (en orden)

Los números los pone el planificador. El SQL va en un documento, lo revisa y aplica Claude. Todas requieren okey de Matias porque tocan datos reales.

- **A. Límites en la base.** Escribir el SQL para rechazar más de N turnos futuros activos por teléfono en un mismo negocio, y un tope por negocio y por hora. *Listo cuando:* el documento trae el SQL sin borrar datos y cómo probarlo.
- **B. Mensaje de límite.** La reserva muestra un texto claro y el botón de WhatsApp cuando la base rechaza. *Listo cuando:* hay prueba en qa con la base simulada.
- **C. Correo propio.** Documentar el servicio elegido, dominio, costos y claves necesarias. *Listo cuando:* Matias sabe qué cuenta crear.
- **D. Base para el código.** SQL de códigos con vencimiento (10 min), 5 intentos y función que crea la reserva solo con código válido. *Listo cuando:* revisado y con RLS.
- **E. Pantalla del código.** Pedir email y código al reservar, solo si el negocio lo activó; reenviar y corregir email. *Listo cuando:* qa cubre código bueno, malo y vencido.
- **F. Interruptor en el panel.** "Pedir código por email antes de reservar". *Listo cuando:* se guarda y la reserva lo respeta.
- **G. Seña manual** (más adelante). Alias o link y monto; el turno queda pendiente hasta que el negocio confirma.
- **H. Vencimiento** (opcional). Plazo por negocio y cancelación automática de pendientes.

## Decisiones para Matias

1. ¿Empezamos con **1 + 2**?
2. ¿Cuántos turnos futuros por teléfono en un mismo negocio? (propuesta: **3**)
3. El código, ¿apagado o encendido por defecto? (propuesta: **apagado**)
4. ¿Se acepta pedir email al cliente cuando el negocio activa el código?
5. ¿Los pendientes vencen solos? Si sí, ¿en cuántas horas? (propuesta: **no por ahora**)
6. ¿Compramos dominio para el correo?
