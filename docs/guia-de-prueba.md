# Guía de prueba (10 minutos)

Para Matias. Qué abrir, qué tocar y qué tiene que pasar. Escrita el 4/12/2026 con lo que hay en el código de `main`.

**Página publicada:** https://velunenodo-turnoflow.vercel.app

**Antes de empezar**

- Probalo en el celular: es como lo va a ver la mayoría.
- Si el panel dice "MODO EJEMPLO" o algo "tardó demasiado", puede que Supabase esté pausado (pasa tras 7 días sin uso). Se reanuda desde supabase.com/dashboard.
- Las reservas que hagas se guardan como turnos pendientes. Usá un nombre como "Prueba" y un teléfono inventado, y después cancelalas en el panel.

## 1. Portada (1 minuto)

Abrí la [portada](https://velunenodo-turnoflow.vercel.app/).

- [ ] Se ve el aviso de que los negocios son de ejemplo.
- [ ] El buscador ("Buscar negocio, barrio o servicio") filtra al escribir.
- [ ] Tocando una tarjeta se entra al sitio de ese negocio.

## 2. Sitio de un negocio (2 minutos)

Abrí [Glow Esthetic](https://velunenodo-turnoflow.vercel.app/site/glowesthetic).

- [ ] Arriba: foto, logo, nombre y una frase, sin tener que bajar.
- [ ] Si hay lugar en los próximos 14 días, aparece "Próximo turno libre". Al tocarlo se abre la reserva con ese horario.
- [ ] Botones "Reservar un turno", "Servicios" y "Ver ubicación" (si tiene dirección cargada; despliega un mapa).
- [ ] Más abajo: servicios, galería, profesionales, reseñas (si hay) y datos del negocio.
- [ ] El corazón lo guarda y el botón de compartir ofrece el link.
- [ ] Las reseñas, historias y fotos de antes y después ficticias dicen "Ejemplo", y al pie está el aviso "Datos de ejemplo".

## 3. Servicios (1 minuto)

Tocá "Reservar un turno".

- [ ] Las categorías se abren y se cierran.
- [ ] "Buscar servicio..." filtra la lista.
- [ ] Cada servicio muestra precio, duración y seña si corresponde.

## 4. Reserva en 3 pasos y calendario (2 minutos)

Elegí un servicio.

- [ ] Arriba se ve el avance: Servicios, Día y hora, Tus datos.
- [ ] Elegís profesional, día y horario libre.
- [ ] En el último paso ves el resumen y el cartel "Reserva de prueba".
- [ ] Al confirmar aparece "¡Tu turno está listo!", con estado "Pendiente de que el negocio lo confirme".
- [ ] "Agregar al calendario" baja un archivo que abre tu calendario con la fecha y hora correctas.
- [ ] En [Mis turnos](https://velunenodo-turnoflow.vercel.app/mis-turnos) aparece ese turno, con "Agregar al calendario", "Cómo llegar" y "Cancelar".
- [ ] "Cancelar" pide confirmación y lo saca de tu lista. En un negocio de ejemplo no avisa a nadie; en uno real abre WhatsApp para avisarle (**no se anula solo en la agenda**).
- [ ] Los turnos que ya pasaron quedan plegados abajo, en "Pasados".

## 5. Explorar (2 minutos)

Desde la portada tocá "Explorar", o abrí [/explorar](https://velunenodo-turnoflow.vercel.app/explorar).

- [ ] Deslizando hacia arriba o abajo pasás de un negocio a otro.
- [ ] En los negocios de muestra hay reseñas flotando, una fila de historias arriba y antes y después, todo marcado "Ejemplo".
- [ ] "Reservar" abre la reserva sin salir de Explorar.
- [ ] "Ver su página" lleva al sitio y el corazón lo suma a [Guardados](https://velunenodo-turnoflow.vercel.app/guardados).
- [ ] "Cerrar" te devuelve a donde estabas.

## 6. Panel del negocio (1 minuto y medio)

En la portada tocá "Soy un negocio" e ingresá con la cuenta de Glow que te pasó Claude. (La clave no se anota en ningún documento.)

- [ ] Aparece tu turno de prueba como pendiente.
- [ ] Podés confirmarlo o cancelarlo (cancelá los de prueba al terminar).
- [ ] Secciones: Hoy, Turnos, Servicios, Mi página y Más (clientes, mensajes y recordatorios).
- [ ] Un turno con teléfono tiene el botón "Llamar".
- [ ] En "Mi página" se ve cómo completar y compartir la página.
- [ ] "Cerrar sesión" te saca.

Glow es el negocio que tiene datos cargados de antes en la base: no borres turnos que no sean tuyos.

El panel con datos ficticios ("MODO EJEMPLO") solo aparece en los negocios de muestra cuando la base no responde: no hace falta provocarlo para esta prueba.

## 7. Ayuda (30 segundos)

Abrí [/ayuda](https://velunenodo-turnoflow.vercel.app/ayuda).

- [ ] Hay preguntas para clientes y para negocios, y las respuestas se entienden.

## Mis notas

| Pantalla | Me gusta | Lo cambiaría |
|---|---|---|
| Portada | | |
| Sitio del negocio | | |
| Servicios | | |
| Reserva | | |
| Calendario y Mis turnos | | |
| Explorar | | |
| Panel | | |
| Ayuda | | |

## Mantenimiento

Actualizar esta guía cada vez que se publique algo grande (en el mismo PR).
