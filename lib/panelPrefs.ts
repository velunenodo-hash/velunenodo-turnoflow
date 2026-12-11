// Preferencias del panel que por ahora se guardan solo en este navegador (no en la base).
// Con el almacenamiento bloqueado (modo privado, por ejemplo) no se guarda y nada se rompe.
export function readPref(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento: la elección vale mientras la pantalla siga abierta.
  }
}

// Se marca al copiar o compartir el link del negocio (lo usa "Primeros pasos").
export const sharedKey = (slug: string) => `tf-compartido-${slug}`;

export const reminderTemplateKey = (slug: string) => `tf-recordatorio-texto-${slug}`;
export const reminderDayKey = (slug: string) => `tf-recordatorio-dia-${slug}`;

export const confirmationTemplateKey = (slug: string) => `tf-confirmacion-texto-${slug}`;
export const rescheduleTemplateKey = (slug: string) => `tf-cambio-texto-${slug}`;
export const cancellationTemplateKey = (slug: string) => `tf-cancelacion-texto-${slug}`;

// Turnos a los que ya se les tocó "Recordar por WhatsApp" desde este navegador (clave "id|fecha|hora").
export const remindedKey = (slug: string) => `tf-recordados-${slug}`;

// Sonido al entrar un turno nuevo (apagado si no se eligió).
export const newSoundKey = (slug: string) => `tf-sonido-turno-${slug}`;

// Lunes de la última semana en la que ya se mostró el resumen semanal.
export const weeklySummaryKey = (slug: string) => `tf-resumen-semana-${slug}`;

// Filtros de la lista de "Hoy".
export const statusFilterKey = (slug: string) => `tf-filtro-estado-${slug}`;
export const staffFilterKey = (slug: string) => `tf-filtro-profesional-${slug}`;

// Nombre y teléfono de quien reserva, si pidió recordarlos en este dispositivo (nunca se envían a ningún servidor).
export const bookingMemoryKey = "tf-reserva-datos";

// "Completá tu página": cartel QR impreso, foto ya vista alguna vez y aviso "¡Listo!" ocultado.
export const qrDownloadedKey = (slug: string) => `tf-cartel-qr-${slug}`;
export const photoSeenKey = (slug: string) => `tf-primera-foto-${slug}`;
export const listoHiddenKey = (slug: string) => `tf-pagina-lista-oculta-${slug}`;

// Turnos protegidos (tarea 290), solo en este navegador hasta que la base lo guarde (tarea 291):
// a cuáles ya se les pidió reseña, cuáles se archivaron y el historial de cambios de estado.
export const reviewRequestedKey = (slug: string) => `tf-resena-pedida-${slug}`;
export const archivedKey = (slug: string) => `tf-turnos-archivados-${slug}`;
export const statusLogKey = (slug: string) => `tf-historial-turnos-${slug}`;
