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
