# Qué falta para el primer negocio real

Actualizado el 4/12/2026 (tarea 236), según el repo y `BACKLOG.md`; no se miró la base real. Lo marcado **(verificar)** hay que confirmarlo antes de contar con eso. "Listo" es que está hecho, no que lo revisó un profesional o que se probó con un dueño real.

## Listo

- Sitio del negocio y reserva en el celular, sin cuenta.
- Panel con ingreso por clave: turnos, clientes, estadísticas, recordatorios por WhatsApp, "No asistió".
- Editar descripción, WhatsApp, dirección, color y horarios del personal.
- Cada dueño ve solo lo suyo (aplicado el 29/11).
- Portada, Explorar, historias y antes y después (base aplicada el 3/12), instalable como app.
- Pantallas de reseñas, plan gratis y `/planes`. Que su SQL esté aplicado y funcione en la base real: **(verificar)**.
- Borradores de términos y privacidad.

## Falta, en este orden

| # | Qué | Quién | ¿Frena el primer negocio gratis? |
|---|---|---|---|
| 1 | Probar de punta a punta en la base real: reserva, panel, reseña, plan | Matias + Claude | Sí |
| 2 | Contraseñas: activar la protección de Supabase y cambiar las claves de los dueños de ejemplo | Matias | Sí |
| 3 | Términos y privacidad revisados (`docs/legal-pendiente.md`) | Matias + abogado | Sí: se guardan datos de personas reales |
| 4 | Alta del negocio. Hoy es a mano, con código y SQL (`docs/alta-de-negocios.md`) | Claude | Sí, lleva trabajo previo |
| 5 | Apagar los datos de ejemplo (`lib/demo.ts`) y revisar los WhatsApp inventados | Agente + Matias | Sí |
| 6 | Que el dueño agregue servicios y personal solo (hoy el panel solo cambia los que ya existen) | Tarea por crear | No, si aceptamos hacerlo nosotros |
| 7 | Correo y WhatsApp de soporte definitivos, y plan "si algo falla" | Matias | Conviene |
| 8 | Copia de la base (a mano o Supabase Pro) | Matias | Conviene |
| 9 | Bloqueo de feriados y cancelación que libere el horario (`docs/bloqueos-agenda.md`, `docs/cancelar-reserva.md`) **(verificar el estado)** | Claude + Agente | Conviene |
| 10 | Nombre definitivo y dominio | Matias | No |
| 11 | Reseñas reales: activar el código por email y el envío de correos (`docs/resenas.md`) | Claude | No |
| 12 | Cobros: precio, contador, Mercado Pago, Vercel Pro (`docs/pagos-mercadopago.md`) | Matias | No: sí antes de cobrar |
| 13 | Cuenta propia para el cliente (hoy "Mis turnos" vive en su navegador) | Por decidir | No |
| 14 | Estadísticas de visitas (`docs/medicion.md`) | Por decidir | No |

## Costo mensual (`docs/costos-y-hosting.md`, precios del 4/12)

| Etapa | Por mes | Aparte |
|---|---|---|
| Piloto sin cobrar | USD 0 | Dominio opcional |
| Al cobrar: Vercel Pro (USD 20) + Supabase Pro (desde USD 25) | desde USD 45 (unos $96.000 al 3/12) | Dominio (`.com` unos USD 11 al año), impuestos y comisiones de cobro |

Con datos reales de terceros conviene Supabase Pro aunque todavía no se cobre (copias diarias): desde USD 25.

## Cronograma sugerido

| Semana | Qué | Pasa a la siguiente si |
|---|---|---|
| 1 | Puntos 1 y 2; llevar los textos al abogado; elegir el negocio | La reserva de prueba funciona de punta a punta |
| 2 | Puntos 3, 4, 5, 7 y 8 | Su página está cargada y revisada por él |
| 3 y 4 | Piloto gratis con 1 o 2 negocios (`docs/piloto-con-negocios.md`) | Usan el panel y no hay reservas perdidas |
| 5 y 6 | Arreglar lo que moleste (puntos 6 y 9); sumar hasta 5 | El dueño quiere seguir |
| 7 en adelante | Dominio, precio, contador y cobros | — |

Son estimaciones: el abogado puede correr las fechas.

## Decide Matias

1. ¿Quién es el primer negocio y para cuándo?
2. ¿Contratás al abogado antes del piloto?
3. ¿Pagás Supabase Pro desde el piloto?
4. ¿Qué nombre y dominio?
5. ¿Cuánto sale el plan pago y cuánto dura gratis para los primeros?
6. ¿Las señas entran ahora o después del piloto?
7. ¿Cómo se entera el dueño de un turno nuevo con el panel cerrado (`docs/notificaciones.md`)?

## Cómo saber si va bien (primeros 30 días)

El dueño sigue usando el panel después de la primera semana, pocas reservas quedan sin confirmar y cuántas se cancelan o no se presentan. Lo que pida por WhatsApp ordena las próximas tareas.
