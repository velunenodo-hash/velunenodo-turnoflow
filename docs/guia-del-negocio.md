# Guía para dueños de negocio

Cómo usar el panel de tu negocio en TurnoFlow, paso a paso. No hace falta saber nada técnico.

Los textos entre **negritas** son los que vas a ver en la pantalla.

## 1. Cómo ingresar

1. Abrí la dirección de la página que te pasaron.
2. Arriba de la página principal, tocá **Soy un negocio**.
3. Escribí tu **Email** y tu **Clave**.
4. Tocá **Ingresar al panel**.

*Qué se ve:* una pantalla blanca con el título "Ingreso para negocios", dos casilleros y un botón oscuro.

Para salir, tocá **Cerrar sesión** arriba en el panel. Hacelo siempre si usaste un teléfono o una computadora que no es tuya.

Tu cuenta solo puede ver tu negocio. Nadie de otro negocio ve tus turnos.

## 2. Cómo cambiar tu clave

Conviene hacerlo la primera vez que ingresás.

1. En el panel, tocá **Configuración**.
2. Tocá **Mi cuenta**.
3. Escribí la **Clave actual**, la **Nueva clave** (8 caracteres como mínimo) y repetila en **Repetir clave**.
4. Tocá **Cambiar clave**.

Si salió bien, aparece en verde: "Listo: tu clave se cambió".

**Si te olvidaste la clave:** todavía no hay un botón para recuperarla. Pedísela a quien te dio el alta.

## 3. Cómo es el panel

Arriba ves el nombre de tu negocio, el día de hoy y tres botones: **+ Nuevo turno**, **Configuración** y **Cerrar sesión**.

Debajo hay tres pestañas:

| Pestaña | Para qué sirve |
|---|---|
| **Hoy** | Los turnos del día, cuánto se factura y los recordatorios para mañana. |
| **Semana** | Cómo viene la semana (de lunes a domingo) y los servicios más pedidos. Tocá un día para ver sus turnos. |
| **Mi negocio** | Tus servicios, tu personal y la agenda de cada profesional. |

Arriba de todo tiene que decir **✔ Datos reales de Supabase** (en verde). Eso significa que estás viendo tus turnos de verdad. Si dice **MODO EJEMPLO**, mirá la sección "Si algo falla".

## 4. Ver y confirmar turnos

### Los turnos que reservan tus clientes

Cuando alguien reserva desde tu página, el turno aparece en el panel como **Pendiente**, con su nombre y teléfono. Queda así hasta que vos lo confirmes.

El panel no hace sonar ningún aviso ni se actualiza solo: entrá (o recargá la página) varias veces por día.

### Confirmar

- **Un turno:** tocá **Confirmar** en su tarjeta.
- **Todos los de hoy juntos:** tocá **Confirmar todos los pendientes de hoy**, revisá la lista que aparece y tocá **Sí, confirmar**.

El número amarillo al lado de la pestaña **Hoy** dice cuántos turnos de hoy faltan confirmar. Los pendientes de otros días no se cuentan ahí: miralos entrando a cada día.

Confirmar **no le avisa** a tu cliente. Para avisarle, mirá la sección 6.

### Moverse y buscar

- **← Día anterior**, **Día siguiente →** e **Ir a hoy** cambian el día que estás mirando.
- **Próximo turno** te lleva directo al siguiente turno que todavía no empezó.
- **Buscar cliente...** busca por nombre entre los turnos del día.
- **Todos / Pendientes / Confirmados / Cancelados** filtran la lista.
- **Descargar CSV** baja todos tus turnos en un archivo que se abre con Excel o Google Sheets.

### Cambiar, cancelar o eliminar

En cada turno, el botón **Más** abre las otras opciones:

- **Editar:** cambiar nombre, servicio, profesional, fecha, hora o estado. Al terminar, tocá **Guardar cambios**. (En los turnos confirmados y cancelados, **Editar** está a la vista.)
- **Marcar como pendiente:** si lo confirmaste por error.
- **Cancelar turno:** el turno queda registrado como cancelado y el horario se libera. Usá esta opción cuando tu cliente se baja.
- **Eliminar:** lo borra para siempre. Usalo solo para turnos cargados por error.

Si aparece **Alertas de agenda** en rojo, hay una profesional con dos turnos a la misma hora: revisá y mové uno.

### Cargar un turno que te pidieron por teléfono o en persona

1. Tocá **+ Nuevo turno**.
2. Escribí el nombre del cliente y elegí servicio, personal, fecha y horario. Solo se ofrecen horarios libres.
3. Revisá el resumen y tocá **Crear turno**.

Queda como **Confirmado**. Ojo: esta pantalla todavía **no pide teléfono**, así que esos turnos no tienen botón de WhatsApp ni recordatorio.

## 5. Servicios y personal

### Qué podés cambiar hoy

| Querés… | ¿Se puede desde el panel? |
|---|---|
| Cambiar el precio o la duración de un servicio | Sí |
| Cambiar el nombre o el horario de una profesional | Sí |
| Agregar o quitar un servicio | **No.** Pedíselo a quien te dio el alta. |
| Agregar o quitar una profesional | **No.** Pedíselo a quien te dio el alta. |
| Cambiar fotos, descripción, dirección o WhatsApp | **No.** Pedíselo a quien te dio el alta. |

**Importante:** por ahora, lo que cambiás en el panel se usa **en el panel** (turnos nuevos que cargás vos, facturación y estadísticas). **La página que ven tus clientes no cambia sola**: sigue mostrando los precios, duraciones y horarios anteriores. Cuando cambies algo, avisale también a quien te dio el alta para que actualice tu página.

### Cambiar un servicio

1. **Configuración** → **Servicios**.
2. Tocá **Editar** en el servicio.
3. Cambiá la **Duración** (en minutos; por ejemplo, 90 es una hora y media) y el **Precio** (solo números, sin puntos ni signo $).
4. Tocá **Guardar cambios**.

### Cambiar una profesional

1. **Configuración** → **Personal**.
2. Tocá **Editar**.
3. Cambiá el **Nombre**, la hora de **Inicio** o la de **Fin**.
4. Tocá **Guardar cambios**.

**Revisá siempre que haya quedado guardado:** estas dos pantallas todavía no avisan si el cambio falló. Después de guardar, recargá la página y fijate que figure el valor nuevo.

## 6. Avisos y recordatorios por WhatsApp

El panel **no manda mensajes solo**. Te deja el mensaje escrito y vos lo enviás desde tu WhatsApp.

### Avisar sobre un turno

1. En la tarjeta del turno, tocá **Avisar por WhatsApp**.
2. Se abre WhatsApp con el mensaje armado. Cambia según el estado: confirmado, pendiente o cancelado.
3. Leelo y tocá enviar.

Conviene confirmar o cancelar **primero** y avisar **después**, así el mensaje dice lo correcto.

### Recordatorios para mañana

1. En la pestaña **Hoy**, bajá hasta **Recordatorios para mañana**.
2. Tocá **Recordar por WhatsApp** en cada turno y enviá el mensaje.

Un buen hábito: hacerlo todos los días a la misma hora.

**Si no aparece el botón:** ese turno no tiene teléfono, o el número está incompleto. Tiene que incluir el código de área (por ejemplo, 11 5555 0000).

## 7. Si algo falla

| Qué ves | Qué hacer |
|---|---|
| **Email o clave incorrectos** | Revisá que no haya espacios de más ni mayúsculas activadas. Si sigue, pedí ayuda para recuperar la clave. |
| **Esta cuenta todavía no tiene un negocio asignado** o **No tenés acceso a este negocio** | Probablemente entraste con otro email. Si es el correcto, avisá a quien te dio el alta. |
| **MODO EJEMPLO** (cartel amarillo) | El panel no pudo conectarse y muestra turnos inventados. **No anotes nada ahí:** no se guarda. Revisá tu internet y recargá la página. Si sigue, avisá y mandá una foto del cartel con el "Motivo". |
| **No se pudo guardar** en un turno | El cambio no se hizo. Revisá tu internet, recargá la página y probá otra vez. |
| La pantalla queda cargando o en blanco | Recargá. Si sigue, cerrá sesión y volvé a ingresar. |
| Un cliente dice que reservó y no lo ves | Buscalo en el día que eligió, con el filtro en **Todos**. Recargá la página. Si no está, la reserva no se guardó: cargala vos con **+ Nuevo turno**. |
| Un cliente no puede elegir un horario | Ese horario ya está ocupado o queda fuera del horario publicado en tu página. |

Cuando pidas ayuda, contá qué estabas haciendo, qué día y hora pasó, y mandá una captura de pantalla. **Nunca mandes tu clave.**

## 8. Reseñas de tus clientes

> **Borrador:** las reseñas todavía no están activas del todo. Antes de lanzar, estas reglas y los textos legales tiene que revisarlos un profesional.

**Quién puede opinar.** Quien tuvo un turno **confirmado** cuyo horario ya pasó. No pueden los turnos cancelados ni los que marques como **No asistió** (podés hacerlo hasta 30 días después del turno). Marcá "No asistió" solo cuando la persona no vino: la plataforma revisa los negocios que lo usan demasiado.

**Cómo llega.** Cada turno tiene su link para opinar, que **vence 30 días después del turno**. Vos se lo podés mandar por WhatsApp. Pedíselo igual a todos, no solo a quienes salieron contentos, y no ofrezcas nada a cambio.

**Qué podés hacer.** Leerlas, **responderlas** (hasta 600 caracteres; la respuesta es pública) y **reportar** las que te parezcan falsas o abusivas, explicando el motivo.

**Qué no podés hacer.** Borrarlas, editarlas ni ocultarlas. Solo quien administra la plataforma puede ocultar una reseña, y solo si tiene insultos, datos personales, publicidad o no trata del servicio. Una opinión negativa no se oculta por ser negativa.

**Qué ves de tu clienta.** Su nombre con la inicial del apellido, las estrellas, el comentario y el servicio. Su email no se te muestra.

**Consejo:** respondé las críticas con calma, agradecé, explicá qué vas a mejorar y no publiques datos del turno ni de la persona.
