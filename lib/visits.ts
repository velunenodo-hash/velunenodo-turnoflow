// Qué se puede hacer con un turno según el reloj (hora del dispositivo del negocio, como el resto del panel).

/** Días después del turno en los que se puede marcar "No asistió" y en los que vive el link de reseña. */
export const REVIEW_WINDOW_DAYS = 30;

/** El turno ya terminó (pasó su hora más lo que dura el servicio). */
export function hasEnded(date: string, time: string, durationMinutes: number, now = new Date()): boolean {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute + durationMinutes).getTime() <= now.getTime();
}

/** Turno confirmado, ya terminado y de los últimos 30 días: se puede reseñar o marcar "No asistió". */
export function isReviewable(
  appointment: { status: string; date: string; time: string },
  durationMinutes: number,
  now = new Date()
): boolean {
  if (appointment.status !== "confirmed" || !hasEnded(appointment.date, appointment.time, durationMinutes, now)) return false;
  const [year, month, day] = appointment.date.split("-").map(Number);
  return now.getTime() < new Date(year, month - 1, day + REVIEW_WINDOW_DAYS + 1).getTime();
}
