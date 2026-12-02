# Checklist de lanzamiento

Escrito el 1/12/2026 (tarea 87), según el estado real del `BACKLOG.md` de ese día. Pedido de Matias: que al salir al mercado la página tenga **la mejor aceptación posible** de los negocios y de sus clientes. Está escrito para entenderse sin saber programar.

**Cómo leerlo:** cada ítem dice quién lo hace (Matias, Claude = planificador, Agente = el programa que corre solo), si ya está hecho y qué lo bloquea. "Hecho" significa que está en la página publicada, no que esté revisado por un profesional.

La idea de fondo: un negocio acepta la página si **le ahorra trabajo desde el primer día** y sus clientes la aceptan si **reservar es rápido y no da desconfianza**. Por eso lo primero es que lo que ya existe sea sólido, antes de sumar funciones.

## 1. Producto: qué tiene que estar sólido

| Ítem | Quién | Estado | Qué lo bloquea |
|---|---|---|---|
| Reserva en el celular, sin cuenta, con confirmación clara | Agente | Hecho | — |
| Panel con turnos, semana, clientes y recordatorios por WhatsApp | Agente | Hecho | — |
| Que el dueño cambie su descripción, WhatsApp, dirección y color | Agente | Hecho (1/12) | Probarlo con un dueño real |
| Horarios del personal editables, con aviso si falla | Agente | Hecho (1/12) | — |
| Que el cliente pueda cancelar o pedir cambio sin escribir | Agente | Solo diseño (`docs/cancelar-reserva.md`) | Que Matias responda las preguntas y Claude aplique el SQL |
| Bloquear feriados y vacaciones | Agente | Solo diseño (`docs/bloqueos-agenda.md`) | Ídem. Sin esto un negocio puede recibir reservas en un feriado |
| Cargar servicios y personal desde el panel (hoy solo se cambia lo existente) | Agente | Pendiente, sin tarea | Falta crear la tarea; es clave para un negocio real |
| Alta de un negocio nuevo sin tocar código | Agente | Solo diseño (`docs/alta-de-negocios.md`) | Decisión de Matias y SQL aplicado por Claude. Mientras tanto, el alta es manual |
| Reseñas y reputación | Agente | Solo diseño pendiente (tarea 47) | Okey de Matias; no es imprescindible para el primer día |
| Pantallas revisadas en celulares reales (iPhone y Android) | Matias | Pendiente | Las pruebas automáticas cubren tamaños, no aparatos |

## 2. Confianza: que nadie dude

| Ítem | Quién | Estado | Qué lo bloquea |
|---|---|---|---|
| Términos y privacidad revisados por un abogado (hoy son textos propios) | Matias | **Pendiente** | Contratar a un profesional. Importante: se guardan nombre y teléfono de clientes |
| Que el sitio no muestre datos inventados (teléfonos, direcciones, cuentas) | Matias + Agente | Parcial | Los 5 negocios de ejemplo tienen WhatsApp inventados; antes de mostrarlos hay que cambiarlos o no promocionarlos |
| Seguridad: cada dueño ve solo lo suyo | Claude | Hecho (login y permisos aplicados el 29/11) | Revisar de nuevo cada vez que se cambie la base |
| Activar la protección contra contraseñas filtradas en Supabase (Authentication → Sign In / Providers → Password) | Matias | **Pendiente** | Solo hay que activarla en el panel de Supabase |
| Cambiar las claves compartidas de los dueños de ejemplo antes de cargar datos reales | Matias | **Pendiente** | Hacerlo antes del primer negocio real |
| Copias de seguridad de la base | Matias | Pendiente | El plan gratis de Supabase no incluye copias automáticas; decidir si se paga un plan o se exporta a mano cada tanto |
| Que el proyecto de Supabase no se pause | Agente | Hecho (aviso diario) | Con clientes reales conviene un plan pago |

## 3. Operación: qué pasa cuando hay clientes

| Ítem | Quién | Estado | Qué lo bloquea |
|---|---|---|---|
| Dirección propia (dominio) para la plataforma | Matias | Pendiente | Elegir el nombre definitivo (hoy "Velune Nodo" es provisorio) y comprar el dominio |
| Correo de contacto y soporte | Matias | Pendiente | Crear la casilla y mostrarla en la página |
| WhatsApp de la plataforma (el botón "Quiero sumar mi negocio" usa uno de prueba) | Matias | Pendiente | Tener el número definitivo |
| Qué hacer si algo falla (la página cae, no llegan reservas) | Matias + Claude | Pendiente | Escribir un plan simple: dónde mirar primero (Vercel y Supabase), cómo volver atrás un cambio y a quién avisar |
| A quién le avisa un dueño si tiene un problema | Matias | Pendiente | Definir canal y horarios de respuesta, y decirlo en la guía del negocio |
| Guía simple para dueños | Agente | Hecho (`docs/guia-del-negocio.md`) | Actualizarla: ya se puede editar la página y hay pestaña de clientes |
| Aviso de turnos nuevos al dueño (hoy solo los ve entrando al panel) | Agente | Pendiente, sin tarea | Decidir cómo: WhatsApp, correo o aviso en el teléfono |

## 4. Primer negocio real

Apoyarse en `docs/alta-de-negocios.md`. Conviene empezar con **uno o dos negocios amigos**, no con cinco a la vez.

1. **Elegir** un negocio cercano que quiera probar y que ya reciba reservas por WhatsApp (Matias).
2. **Pedirle** nombre, rubro, barrio y dirección, WhatsApp real, Instagram, servicios con precio y duración, profesionales con horarios y 4 a 6 fotos propias (Matias).
3. **Cargarlo** (Claude y Agente): hoy implica código y SQL, por eso este paso es lento hasta que exista el alta sin código.
4. **Probar con el dueño** reservas reales de ida y vuelta, en su celular y en el de un cliente (Matias).
5. **Ajustar** lo que moleste en la primera semana: textos, horarios, mensajes de WhatsApp (Agente, con tareas chicas).
6. **Pedirle permiso** para mostrarlo como ejemplo y, si quiere, una frase sobre cómo le fue (sin inventar testimonios).

## 5. Promoción

Sin prometer cifras de reservas ni de usuarios.

- Mostrarla en persona: llevarles a los dueños el celular con su propia página lista, es lo más convincente.
- Instagram y WhatsApp de la plataforma y de cada negocio: el panel ya tiene los textos listos para pegar en la bio.
- Un grupo chico de negocios de una misma zona (el filtro por barrio ya existe) para que el escaparate se vea lleno.
- Condiciones de lanzamiento para los primeros negocios: **decisión de Matias** (precio, gratis por un tiempo, etc.). La portada hoy no promete nada.

Quién lo hace: Matias. El agente puede preparar material (textos, imágenes para compartir) si se lo pide como tarea.

## 6. Medición: qué mirar los primeros 30 días

Hoy la página **no mide nada** (no hay estadísticas de visitas). Con lo que ya existe, se puede mirar a mano en el panel y en Supabase:

- Negocios que cargaron un primer turno de prueba y los que siguen usando el panel después de la primera semana.
- Reservas hechas por la página por negocio y cuántas quedan pendientes sin confirmar (si muchas quedan sin atender, el aviso al dueño es urgente).
- Cuántas reservas se cancelan o no se presentan.
- Qué le piden los dueños por WhatsApp: esa lista ordena las próximas tareas mejor que cualquier número.
- Visitas y origen: hace falta sumar una herramienta de estadísticas respetuosa con la privacidad (tarea por crear; ya requiere actualizar la política de privacidad).

## Preguntas abiertas para Matias

1. ¿Cuál es el nombre definitivo y el dominio? Casi todo lo de operación depende de eso.
2. ¿Qué condiciones de lanzamiento ofrecés a los primeros negocios (gratis un tiempo, precio fijo)?
3. ¿Quién es el primer negocio real y para cuándo lo querés funcionando?
4. ¿Contratás a un abogado para términos y privacidad antes de lanzar? Es lo único que no se puede resolver con código.
5. ¿Cómo querés que le avise el sistema al dueño cuando entra una reserva: WhatsApp, correo o ninguno por ahora?
6. ¿Pagás un plan de Supabase al sumar clientes reales (copias de seguridad y sin pausas)?
7. ¿Conviene priorizar "cargar servicios y personal desde el panel" antes que cancelar y bloquear agenda? Para un negocio real, sin eso cada cambio de precio pasa por nosotros.
