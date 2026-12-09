# Cuentas de clientes: para qué se registraría alguien (tarea 268)

**Esto es solo un diseño.** No se cambió código ni base de datos, y no se ejecutó SQL. Todo lo que toca la base o el login **requiere okey de Matias**.

## En pocas palabras

Hoy el cliente reserva sin cuenta y sus turnos y guardados viven **solo en ese celular**. La idea de Matias (5/12): que pueda crearse un usuario con foto, y que hacerlo le sirva de algo.

**Recomendación:** una cuenta **simple, con mail y código (sin clave) y con foto o avatar obligatorios**, que se pida **solo cuando le sirve a la persona** (al dejar una reseña, al guardar favoritos o al querer ver sus turnos en otro celular), nunca para reservar. Primero va lo que ya está medio hecho: reseñas con nombre y foto.

## 1. Para qué se registraría un cliente

| Beneficio | Sin cuenta hoy | Con cuenta |
|---|---|---|
| Ver y repetir turnos | Solo en el celular donde reservó | En cualquier celular o computadora |
| "Reservar de nuevo" | Solo en ese celular | En todos los negocios donde fue |
| Guardados | Se pierden al cambiar de celular | Sincronizados |
| Reseñas | Con nombre suelto | Con su nombre y foto, verificadas |
| Avisos de turno | No hay | Recordatorio y cambios (cuando existan avisos, `notificaciones.md`) |
| Reservar más rápido | Escribe nombre y teléfono cada vez | Datos ya cargados; sin pedir código por mail en cada reserva (`reservas-verificacion-sql.md`) |
| A futuro | — | Descuentos o puntos que ponga **cada negocio** (no se hace ahora) |

Regla de oro: **nadie debería tener que registrarse para reservar.** La cuenta es un extra que se gana, no una puerta.

## 2. Para qué le sirve al negocio

- **Menos turnos falsos:** una cuenta con mail verificado frena a quien llena la agenda con datos inventados.
- **Reseñas verificadas:** cada reseña viene de una persona real con un turno realizado (`resenas.md`).
- **Clientes que vuelven:** "Reservar de nuevo" en un toque aumenta la repetición.
- **Mejor reputación visible:** reseñas con rostro o avatar se perciben más confiables.

## 3. Cómo se registra

- **Mail con código de 6 dígitos, sin clave.** Es lo que ya se diseñó para reseñas y reservas con código; no hay contraseñas que olvidar.
- **Google (opcional, después):** un toque en celulares Android. Hay que configurar el acceso en Google y Supabase; no es urgente.
- El registro se ofrece en el momento: al reseñar, al guardar un favorito o desde "Mis turnos". Se puede **cerrar y seguir como invitado**.
- Dato a vigilar: el correo de Supabase gratis manda pocos mails por hora; para clientes reales hace falta correo propio (decisión 6 en `decisiones-pendientes.md`).

## 4. Qué datos se guardan y qué habría que cambiar en la base

**Datos mínimos:** mail (lo guarda el login de Supabase), nombre para mostrar, foto o avatar, teléfono (opcional, para WhatsApp del negocio) y fecha de alta. Nada de documentos, direcciones ni medios de pago.

**Cambios en la base (solo descripción, sin SQL):**
- Una tabla de **perfiles** de cliente, una fila por usuario, con nombre, foto/avatar y teléfono. Cada persona solo lee y edita **su** fila; los negocios ven nombre y foto solo de quienes reservaron con ellos o reseñaron.
- Un **espacio de archivos privado de fotos** con límite de tamaño y tipo (solo imágenes), donde cada usuario escribe únicamente su propia foto.
- **Vincular turnos con la cuenta:** al registrarse, los turnos hechos con ese teléfono o mail pueden asociarse a la cuenta (con confirmación por código, para que nadie reclame turnos ajenos).
- Las **reseñas** ya guardan `user_id` y `display_name`; sumarían la foto o avatar del perfil.
- Todo con RLS activada y sin borrar datos existentes. El SQL se escribe recién con el okey, como los otros documentos.

### 4b. Foto de perfil obligatoria (pedido de Matias, 5/12)

Objetivo: que no haya usuarios "fantasma" con solo iniciales y que cada reseña parezca de una persona distinta.

- **Fácil de subir:** botón "Sacar foto" (cámara) y "Elegir de la galería". El recorte **circular** se hace solo y con un deslizador para encuadrar.
- **Achicada en el celular:** antes de subir se reduce a **~256 × 256 px** y se comprime (WebP o JPEG, ~20 a 40 KB). Así no pesa en la red del cliente ni en el espacio.
- **Cualquier imagen sirve:** paisaje, club, mascota, un dibujo. No hace falta la cara.
- **Sin foto propia: avatares ilustrados.** Los 12 dibujos de estilos musicales ya están en `public/avatares/` (SVG de 2-3 KB, sin personas ni marcas). Elegir uno cuenta como foto, así la obligación no frena a quien no quiere subir la suya. Rotan para todos y no ocupan espacio de base.
- **Moderación:**
  - Botón **"Reportar"** sobre cada foto o reseña, que le llega a Matias (igual que el de reseñas).
  - El negocio puede **reportar** pero no borrar; Matias (o quien él designe) revisa 1 vez por semana y reemplaza la foto por un avatar si es ofensiva.
  - Aviso en los términos: sin imágenes ofensivas, de terceros menores ni con datos personales.
  - Evaluar un filtro automático de imágenes más adelante; **no entra en la primera versión** porque suma costo y complejidad.
- **Reseñas de ejemplo:** siguen con su etiqueta "Ejemplo" y avatares ilustrados; no se mezclan con reseñas reales.
- **Costo en espacio:** a ~30 KB por foto, 1.000 usuarios son ~30 MB. El plan gratis de Supabase da **1 GB** de archivos: alcanza para decenas de miles de perfiles. Hay que mirar el uso (`limites-gratis.md`).
- **Costo en fricción (el verdadero):** pedir foto agrega un paso y algunos abandonarán. Por eso se pide **solo al crear cuenta**, nunca al reservar, y con la salida de los avatares en un toque.

## 5. Orden recomendado

1. **Decidir (Matias):** ¿cuenta con foto/avatar obligatorio, pedida solo cuando sirve? *Requiere okey de Matias.*
2. **Avatares ilustrados en reseñas** (tarea 269, ya en el backlog): sin base ni login, gratis y se ve enseguida.
3. **Reseñas con cuenta y foto elegida** (ya diseñadas en `resenas.md`): primer motivo real para registrarse. *Requiere okey de Matias* (base y login).
4. **Mis turnos y "Reservar de nuevo" sincronizados**, y guardados en la cuenta.
5. **Después, según uso:** foto propia subida, Google, avisos y descuentos o puntos por negocio.

## Decisión para Matias

> ¿Aprobás que el registro sea con **mail y código**, que se pida **solo al reseñar, guardar o ver turnos en otro celular** (nunca para reservar), y que la **foto o avatar sea obligatorio** al crear la cuenta?
>
> **Recomendación: sí.** Empezar por los avatares ilustrados (sin costo), y subir foto propia en una segunda etapa.
> **Si no se decide:** todo sigue por celular, y las reseñas con nombre suelto.
