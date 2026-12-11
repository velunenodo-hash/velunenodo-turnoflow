# Decisiones pendientes de Matias

**Tarea 247. 5/12/2026.** Ordenadas por lo que más destraba. Podés contestar por número ("1 sí, 2 el segundo..."). Salió de los documentos del repo, sin mirar la base real. Los precios son los anotados el 3 y 4/12. No es asesoramiento legal ni contable.

## Primero: abren el primer negocio real

| # | Pregunta | Opciones | Recomendación | Desbloquea | Si no se decide |
|---|---|---|---|---|---|
| 1 | ¿Hacemos el piloto, con quién y cuándo? | 1 o 2 negocios conocidos / 3 a 5 / esperar | Empezar con 1 o 2, gratis, y sumar hasta 5 (`lanzamiento.md`, `piloto-con-negocios.md`) | Prueba real, alta del negocio, apagar datos de ejemplo | Se sigue construyendo sin saber qué sirve |
| 2 | ¿Un abogado revisa términos y privacidad antes del piloto? | Antes / después / no | Antes: se guardan datos de personas reales (`legal-pendiente.md`) | Cargar clientes reales | Frena el piloto, o se corre un riesgo legal |
| 3 | ¿Cuándo asegurás las claves? | Ya / al lanzar | Ya: activar "leaked password protection" y cambiar las claves de los dueños de ejemplo (`seguridad.md`) | Datos reales | Alguien podría entrar a un panel |
| 4b | ¿Ponemos en la base las reglas que protegen las reseñas? (tarea 291) | Sí, junto con la 290 / después / no | Sí: un turno con reseña no se cambia ni se borra, "Realizado" y "No asistió" se corrigen solo 30 minutos, y queda un historial (`reseñas-protegidas-sql.md`). Confirmar los 30 minutos | Que las reseñas sean confiables aunque alguien saltee el panel | Los botones escondidos de la 290 se pueden saltear llamando a la base |
| 4 | ¿Pagás Supabase Pro (desde USD 25 por mes) en el piloto? | Sí / no, con copias a mano | Sí si el negocio depende de la agenda; si no, exportar cada semana (`costos-y-hosting.md`) | Copias diarias y sin pausas | Se puede pausar o perder datos sin copia |

## Segundo: nombre y correos

| # | Pregunta | Opciones | Recomendación | Desbloquea | Si no se decide |
|---|---|---|---|---|---|
| 5 | ¿Qué nombre y dominio? | 3 favoritos de la lista o uno propio; `.com.ar`, `.com` o ambos | Elegir 3, verificarlos y comprar `.com.ar` + `.com` (unos AR$ 8.500 + USD 11 al año). Marca: cuando haya negocios (`nombre-y-dominio.md`) | Correo propio, links y carteles QR definitivos | Los QR y links compartidos habrá que rehacerlos |
| 6 | ¿Configuramos correo propio y la plantilla de Auth? | Resend u otro / dejar el de Supabase | Resend (gratis hasta 100 por día) y plantilla en español que muestre el código (`resenas.md`). Necesita el punto 5 | Reseñas reales, código al reservar, alta de dueños | El correo actual no llega a clientes (2 por hora, solo al equipo) |
| 7 | ¿Se frenan las reservas falsas? | Límite por contacto / + código por email / + seña | Límite de **3** turnos futuros ya; código apagado por defecto y cada negocio lo prende, pidiendo email (`reservas-verificacion-sql.md`) | Aplicar el SQL y 3 o 4 tareas | Cualquiera puede llenar una agenda |
| 8 | ¿Se cierra el registro de usuarios en Supabase? | Cerrar / dejar abierto | **Dejarlo abierto si querés reseñas**: el código de reseña registra al cliente. `seguridad.md` sugería cerrarlo; que Claude revise los permisos | Ajuste final de seguridad | Queda sin revisar quién puede crear cuentas |

## Tercero: cobrar

| # | Pregunta | Opciones | Recomendación | Desbloquea | Si no se decide |
|---|---|---|---|---|---|
| 9 | ¿Cuánto sale el plan pago? ¿Y los días de gracia? | $10.000 / $20.000 / $30.000 por mes; en pesos o dólares | En pesos. Escuchar al piloto y partir de $20.000 (ejemplo: 5 negocios cubren unos $97.000 de costos). 7 días de gracia (`planes-y-precios.md`) | Publicar precios | La página sigue diciendo "consultá" |
| 10 | ¿Cómo se cobra? | Suscripción de Mercado Pago a mano / link mensual / transferencia / integrado | Suscripción creada a mano, con transferencia como alternativa; plata a 35 días (menor comisión) (`pagos-mercadopago.md`) | Primer ingreso | No se puede cobrar |
| 11 | ¿Hablás con un contador y pasás a Vercel Pro (USD 20 por mes)? | Antes del primer cobro / seguir gratis | Antes del primer cobro: el plan gratis es para uso no comercial | Cobrar en regla | No se debería cobrar |
| 12 | ¿Señas al reservar? | Ahora / después del piloto / nunca | Después, con el alias o link del propio negocio y confirmación a mano | Menos ausencias | Nada urgente |

## Puede esperar

| # | Pregunta | Recomendación | Desbloquea / costo de esperar |
|---|---|---|---|
| 13 | Avisos al celular (`notificaciones.md`) | Después del 1: solo "turno nuevo" al dueño. Sin tiendas de apps por ahora | Mientras, el dueño tiene que mirar el panel |
| 14 | Alta de negocios (`alta-de-negocios.md`) | Ya decidiste cómo es (2/12). Falta confirmar: alta a mano en el piloto y registro por invitación después | Sumar negocios sin programar; hoy cada alta lleva trabajo |
| 15 | Quién modera reseñas reportadas (`resenas.md`) | Vos, una vez por semana; se publican enseguida | Sin dueño de la tarea, los reportes se acumulan |
| 16 | Cancelación online y feriados (`cancelar-reserva.md`, `bloqueos-agenda.md`) | Cancelar hasta 2 horas antes; bloqueos por día completo, cada dueño carga los suyos | Menos mensajes y reservas en días cerrados |
| 17 | Estadísticas de visitas (`medicion.md`) | Después del piloto | Sin esto no se sabe cuánta gente entra |
| 18 | Video en Explorar (`explorar-video.md`) | Esperar a tener negocios reales | Nada por ahora; evita un gasto |
| 19 | Cerrar la tarea 136 de rendimiento (`rendimiento.md`) | Cerrarla: las pantallas públicas ya están cerca del mínimo | Limpia la lista de tareas |
| 20 | Cuentas de clientes con foto o avatar obligatorio (`cuentas-de-clientes.md`) | Mail con código, pedida solo al reseñar, guardar o ver turnos en otro celular (nunca para reservar). Empezar por los avatares ilustrados | Reseñas con persona real, turnos sincronizados | Todo sigue por celular y reseñas con nombre suelto |
