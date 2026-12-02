# Planes y precios: opciones para decidir

_Documento para Matias, 2 de diciembre de 2026. **Todavía no se cobra nada** y la página dice "consultá" en vez de precios. Los números de TurnoFlow son **ejemplos inventados para pensar**, no una propuesta cerrada. Los precios de la competencia salen de sus páginas públicas, consultadas el 2/12/2026; cambian seguido, hay que volver a mirarlos antes de decidir._

## 1. Qué cobra la competencia (fuentes públicas, 2/12/2026)

| Producto | Cómo cobra | Fuente |
|---|---|---|
| **Fresha** | Plan Independiente US$19,95/mes (1 persona); plan Equipo US$14,95/mes **por profesional**. Clientes nuevos que llegan por su marketplace: comisión única del 20% (mínimo US$6). Reservas por link propio, Instagram o Facebook: sin comisión. Cobros online: 2,79% + US$0,20. | [fresha.com/pricing](https://fresha.com/pricing) |
| **Booksy** | US$29,99/mes + US$20/mes por cada profesional extra. Su función "Boost" cobra 30% de la primera visita de un cliente nuevo (tope US$100). Cobros: 2,49% a 2,69% + centavos. | [biz.booksy.com/es-us/precios](https://biz.booksy.com/es-us/precios) |
| **AgendaPro (Argentina)** | En pesos, IVA incluido: Individual $9.900/mes (1 profesional; primeros 3 meses a $990), Básico $19.900 (2 profesionales; +$5.000 del 3.º al 5.º), Premium $39.900 (incluye ficha clínica), Pro IA $129.900. Recordatorios por WhatsApp limitados (50 al mes por profesional). Pago anual con 15% de ahorro. | [agendapro.com/ar/planes](https://agendapro.com/ar/planes) |
| **Calendly** | No es para peluquerías, pero marca el estándar de agenda: gratis, Standard US$12 por usuario/mes y Teams US$20 (facturación mensual). Dato de un sitio competidor (Cal.com): confirmar en calendly.com. | [cal.com/blog/calendly-pricing](https://cal.com/blog/calendly-pricing) |
| **Turnito** (y otros de Argentina) | **No se pudo confirmar un precio público** de Turnito. En la búsqueda aparecen otros turneros argentinos (Pedí Tu Turno, Turnera, TurnoBoost) sin precios claros. Habría que mirarlos a mano. | [Capterra: Pedí Tu Turno](https://www.capterra.es/software/1113334/Pedi-Tu-Turno) |

**Lo que se ve:** los internacionales cobran en dólares, por profesional, y los marketplaces suman comisión por clientes nuevos. En Argentina el rango de entrada es de unos $10.000 a $40.000 por mes en pesos, y el recordatorio por WhatsApp es lo que más se limita. El reclamo más repetido sobre Fresha (en `docs/competencia.md`) es la comisión por clientes que llegaron por el propio link del negocio.

## 2. Tres modelos posibles

Ejemplo para comparar (inventado): un negocio con 2 profesionales, 200 turnos por mes y $15.000 de precio promedio, o sea **$3.000.000 de facturación mensual**.

### A. Gratis con comisión
- Ejemplo: sin cuota; 3% de cada turno confirmado que **llegó por Velune Nodo** (no por el link propio del negocio).
- Con el ejemplo, si la mitad de los turnos vienen del directorio: 3% × $1.500.000 = **$45.000/mes**.
- **Pros:** sumar un negocio es fácil (nadie arriesga plata); el ingreso crece si el directorio funciona.
- **Contras:** hoy no hay forma de saber de dónde vino cada turno ni de cobrar la comisión (no hay pagos online); riesgo de enojo como con Fresha; sin clientes nuevos no entra nada.

### B. Plan mensual fijo
- Ejemplo: $20.000/mes por negocio con hasta 3 profesionales; $5.000 por profesional extra. Descuento del 15% por pago anual (como AgendaPro).
- **Pros:** fácil de entender y de proyectar; no depende de medir de dónde vino cada turno; parecido a lo que ya paga el mercado local.
- **Contras:** pedir plata antes de que el negocio vea resultados frena el alta; con pocos negocios, el ingreso es chico.

### C. Mixto
- Ejemplo: 2 o 3 meses gratis; después $10.000/mes (sitio, panel y reservas) y, **opcional**, destacarse en la portada por un monto fijo mensual. Sin comisión por turno.
- **Pros:** baja la barrera de entrada y deja una segunda fuente de ingresos (visibilidad) que ya está pensada en el backlog ("Destacado", con calificación mínima según `docs/resenas.md`).
- **Contras:** dos precios para explicar; "Destacado" solo vale la pena con tráfico real.

## 3. Qué incluiría cada plan con lo que ya existe

| Función (ya hecha) | A | B | C |
|---|---|---|---|
| Sitio propio del negocio con link para compartir | ✔ | ✔ | ✔ |
| Reservas online, "Cualquier profesional", sugerencia de horarios | ✔ | ✔ | ✔ |
| Panel: turnos, semana, clientes, estadísticas | ✔ | ✔ | ✔ |
| Recordatorios por WhatsApp (mensaje listo, lo manda el dueño) | ✔ | ✔ | ✔ |
| CSV por fechas e impresión de agenda | ✔ | ✔ | ✔ |
| Aparecer en el directorio | ✔ | ✔ | ✔ |
| Lugar destacado en la portada | por calificación | por calificación | pago opcional |
| Reseñas verificadas (diseñadas, no hechas) | futuro | futuro | futuro |

Los recordatorios por WhatsApp automáticos (sin que el dueño toque nada) **no existen**; si se hacen, tienen un costo por mensaje que habría que trasladar al plan.

## 4. Recomendación

**El modelo C (mixto), con un período de prueba gratis y sin comisión por turno.** Razones:
1. Hoy no se puede medir de dónde viene un turno ni cobrar pagos, así que la comisión (A) no es aplicable todavía.
2. Un fijo bajo (B) se entiende y cubre costos, y el período gratis ayuda a conseguir los primeros negocios, que es el verdadero cuello de botella.
3. Cobrar por destacarse solo cuando haya visitas reales evita prometer lo que todavía no existe. Hasta entonces, el único precio es el fijo.

Mientras no se defina nada, conviene seguir con "consultá", como hoy en `/para-negocios`.

## 5. Preguntas para Matias
1. ¿Preferís empezar **gratis para todos** un tiempo (y cuánto) o cobrar desde el primer mes?
2. ¿Te sirve cobrar en **pesos** con ajuste periódico, o en dólares como los internacionales?
3. ¿Cómo se cobraría: transferencia o Mercado Pago a mano al principio, o un cobro automático (más trabajo técnico)?
4. ¿El lugar **destacado** se compra, se gana por calificación, o las dos cosas?
5. ¿Cuántos negocios querés tener antes de poner precio, y quién va a atenderlos (soporte por WhatsApp)?

## 6. Decisiones de Matias (2/12/2026)

- Dirección elegida: **modelo C (mixto)**, sin comisión por turno.
- **Plan gratis permanente** ("armá tu página gratis"): sitio propio y servicios básicos con límites de uso; después, suscripción mensual para quien necesite más. Idea: engancha a más negocios pronto porque ya les sirve a emprendimientos chicos.
- **El lugar destacado no se cobra por ahora:** es un premio por mejores reseñas, para que los negocios compitan entre sí por calidad (ver `docs/resenas.md`, sección 9).
- Pendiente: qué límites tiene el plan gratis, precio del plan pago, cómo se cobra y el nombre/dominio definitivos.
