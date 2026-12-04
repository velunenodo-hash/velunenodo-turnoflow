# Piloto con negocios reales (guion para Matias)

**Tarea 198.** Para probar la plataforma con **3 a 5 negocios** durante dos semanas. Junta lo de `docs/guia-del-negocio.md`, `docs/medicion.md` y `docs/alta-de-negocios.md`.

## Antes de salir a buscar (hacelo una vez)

- [ ] Que un profesional revise `/privacidad` y `/terminos` (hoy dicen "borrador"; ver `docs/legal-pendiente.md`).
- [ ] Revisar que Supabase no esté pausado y hacer una reserva de prueba de punta a punta.
- [ ] Preguntarle a Claude (planificador) si el alta de un negocio nuevo está lista. **Hoy el alta se hace a mano:** dar de alta uno lleva trabajo previo, no se resuelve en la charla.
- [ ] Tener claro que durante el piloto **no se cobra**.

## 1. A quién elegir

- Cuidado personal: estética, uñas, barbería, masajes, depilación.
- De 1 a 4 profesionales.
- Hoy anota turnos por WhatsApp o en un cuaderno y se queja de eso.
- Tiene al menos 15 turnos por semana (si no, en dos semanas no se aprende nada).
- El dueño o dueña usa el celular con soltura y contesta mensajes.
- Cerca tuyo, para poder pasar en persona.
- Ideal: alguien que ya conocés o que te recomienden, y que se anime a decirte lo que no le gusta.

Evitá por ahora: cadenas, negocios que ya pagan un sistema y están conformes, y los que necesiten cobrar online sí o sí (todavía no existe).

## 2. Mensaje para proponerlo (copiar y pegar)

> Hola [nombre], soy Matias. Estoy armando una página de turnos para negocios como el tuyo: tus clientes reservan solos desde un link y vos ves la agenda en el celular. Busco pocos negocios para probarla gratis durante dos semanas y que me digan qué les falta. ¿Te puedo mostrar en 15 minutos esta semana?

Si no contesta en 3 días, un solo recordatorio:

> Hola [nombre], te dejo el recordatorio por si se te pasó. Si no es buen momento, no hay problema.

## 3. Primera charla (15 minutos)

Primero escuchar, después mostrar.

1. "¿Cómo te piden turno hoy?"
2. "¿Qué es lo que más te complica de la agenda?"
3. "¿Cuántas veces por semana alguien no viene?"
4. Mostrar en **tu** celular un negocio de ejemplo: entrar al sitio, elegir servicio y horario, reservar.
5. Mostrar el panel: turnos del día, confirmar, recordatorio por WhatsApp.
6. Decir con claridad **lo que no hace**: no cobra online, no manda mensajes solo (te deja el mensaje escrito y vos lo enviás), el panel no suena cuando entra una reserva (hay que mirarlo), y es una versión en prueba.
7. Proponer: "¿Probamos dos semanas, gratis, sin compromiso? Si no te sirve, damos de baja y borramos tus datos".

Si dice que sí, pedirle: nombre del negocio, dirección, WhatsApp, descripción corta, servicios con duración y precio, profesionales con sus horarios, 3 a 6 fotos **suyas** (con permiso de las personas que aparezcan) y el email para su ingreso.

## 4. Puesta en marcha (20 minutos, con el negocio ya cargado)

| Minutos | Qué hacer |
|---|---|
| 0 a 3 | Que ingrese con su email y **cambie la clave** (Configuración → Mi cuenta). La clave la escribe solo él o ella. |
| 3 a 7 | Revisar juntos su página: precios, duraciones, horarios, dirección y WhatsApp. Anotar lo que haya que corregir. |
| 7 a 11 | Que haga una reserva de prueba desde su celular. |
| 11 a 14 | Que la vea en el panel, la confirme, abra el aviso por WhatsApp y después la **elimine**. |
| 14 a 16 | Que cargue un turno de los que ya tenía anotados con **+ Nuevo turno**. |
| 16 a 18 | Compartir su link: estado de WhatsApp y perfil de Instagram. |
| 18 a 20 | Acordar dos cosas: mira el panel mañana, mediodía y tarde; y ante cualquier problema te escribe con una captura. |

**Muy importante:** que cargue los turnos futuros que ya tiene, o la página ofrecerá horarios ocupados. Y si ve el cartel **MODO EJEMPLO**, no anotar nada ahí.

## 5. Cartel QR para el mostrador

En el panel, en la tarjeta para compartir el negocio, está el cartel con el código QR para imprimir. Imprimilo en hoja A4, ponelo donde la gente espera o paga, y **probá el QR con tu celular** antes de irte. Frase para que el negocio diga: "La próxima podés reservar desde acá".

## 6. Qué medir en dos semanas

Anotalo en una hoja, una fila por negocio, los viernes.

| Dato | De dónde sale |
|---|---|
| Turnos totales | Panel, pestaña Semana o la descarga CSV |
| Turnos reservados por clientes en la página | Los que entraron como **Pendiente** (preguntarle, o mirar el CSV) |
| Cancelaciones | Filtro **Cancelados** |
| No asistencias | Turnos marcados **No asistió** |
| Reseñas recibidas | Panel, reseñas (si ya están activas) |
| Visitas a la página | **Todavía no se miden** (diseño en `docs/medicion.md`) |
| Veces que tuviste que ayudarlo | Tu propia nota, con el motivo |

**El piloto salió bien si** al final: sigue mirando el panel todos los días, entraron reservas desde la página sin que él las cargue, y contesta que sí a "¿lo seguirías usando?".

## 7. Seguimiento

- Día 2: "¿Entró alguna reserva? ¿Algo te trabó?"
- Día 7: pasar 15 minutos y mirarlo usar el panel, sin explicarle nada.
- Día 14: la charla de opinión.

## 8. Preguntas de opinión (día 14)

1. ¿Qué te ahorró tiempo?
2. ¿Qué te molestó o no entendiste?
3. ¿Qué te comentaron tus clientes?
4. ¿Qué hacías por fuera porque acá no se podía?
5. Si mañana desapareciera, ¿qué extrañarías?
6. De 0 a 10, ¿se lo recomendarías a otro negocio? ¿Por qué?
7. ¿Pagarías por usarlo? ¿Cuánto te parecería justo? (Escuchar, no negociar.)

## 9. Datos y privacidad: cómo explicarlo

Decilo así:

> De tus clientes se guarda el nombre, el teléfono y los datos del turno. Los ves vos desde tu panel; los otros negocios no. Yo administro el sistema y puedo entrar a la base si hace falta arreglar algo. No se venden ni se usan para publicidad. Se guardan en Supabase y la página funciona en Vercel. Si un cliente pide que borren sus datos, me avisás y los borramos.

- El detalle público está en `/privacidad`.
- Dejá por escrito (alcanza un mensaje de WhatsApp) que acepta probarlo, que es gratis, que puede cortar cuando quiera y qué pasa con sus datos.
- Antes de cargar su agenda vieja, pedí solo lo necesario: nombre, teléfono y turno. Nada de datos de salud ni notas personales.
- Si se baja del piloto: ofrecerle la descarga CSV de sus turnos y borrar sus datos.

## Después del piloto

Juntar las respuestas, elegir **los 3 problemas que más se repiten** y pasarlos al planificador como tareas. Recién ahí hablar de precio (`docs/planes-y-precios.md`).
