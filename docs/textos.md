# Revisión de textos (2 de diciembre de 2026)

Se revisaron los textos visibles de portada, `/negocios`, sitios de negocio, reserva, panel, avisos, páginas de error, términos y privacidad.

## Qué se encontró
- **Voseo:** todo está en español rioplatense ("Elegís", "Probá", "Recargá", "querés"). No se encontró tuteo ("elige", "puedes", "quieres").
- **Vocabulario:** se usa siempre "turno", "reservar" y "negocio". No aparecen "cita", "agendar", "empresa" ni "comercio".
- **Palabras en inglés** en pantalla: solo "Email" (de uso común) y "Error 404".
- **Tildes:** no se encontraron faltas de tilde en palabras habituales (teléfono, dirección, confirmación, etc.).

## Qué se cambió
Los avisos que le hablan al dueño o al cliente mencionaban "la base de datos", un tecnicismo. Ahora dicen "el sistema":
- Panel: "…el panel está en modo ejemplo porque no se pudo conectar con el sistema…"
- Nuevo turno: "No hay conexión con el sistema: este panel está en modo ejemplo y no guarda turnos."
- Ingreso y cambio de clave: "(falta conectar el sistema)".

## Qué se dejó igual (a propósito)
- `/estado`, el keepalive y los mensajes internos de `lib/storage.ts` nombran "Supabase" porque son para uso interno y no los ve el público.
- La política de privacidad nombra a Supabase y Vercel: es información que corresponde que figure.

## Para decidir (Matias)
- Los términos y la privacidad conviene que los revise un profesional (ya está en `docs/lanzamiento.md`).

## Textos legales (3 de diciembre de 2026, tarea 140)
`/privacidad` y `/terminos` se revisaron contra lo que la página guarda hoy. Son **borradores** (la nota se ve arriba de cada página): los tiene que revisar un profesional antes de lanzar.

| Dato | Dónde | Para qué |
|---|---|---|
| Nombre, teléfono y datos del turno | Sistema (Supabase) | Que el negocio gestione el turno |
| Favoritos (`tf-favoritos`) | Navegador | Lista de guardados |
| Mis turnos (`tf-mis-turnos`) | Navegador, sin nombre ni teléfono | Volver a ver las reservas |
| Datos recordados (`tf-reserva-datos`) | Navegador, solo si se tilda | Completar la próxima reserva |
| Contador de reservas (`tf-reservas-<día>-<teléfono>`) | Navegador | Frenar envíos repetidos |
| Modo claro u oscuro (`tf-theme`), búsqueda (`vn-directory-query`), vibración en Explorar (`lib/vibration.ts`) | Navegador | Preferencias |
| Sesión y preferencias del panel | Navegador | Que el dueño no vuelva a ingresar ni a configurar |
| Ubicación (orden «Cerca tuyo») | No se guarda ni se envía | Calcular distancias en el dispositivo |
| Archivos fijos (`public/sw.js`) | Navegador | Carga rápida y pantalla sin conexión |

La página no usa cookies de publicidad ni analítica. Si se suma algo que guarde datos (medición de visitas, fotos de clientas, etc.), actualizar estos textos en el mismo cambio.

Para decidir (Matias): el contador de reservas anota el teléfono en el navegador y los días viejos no se borran solos; conviene una tarea chica que los limpie.
