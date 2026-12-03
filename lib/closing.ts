// "Cerrar turnos": solo lo marcado como Realizado cuenta como facturado.
// Funciones puras: se prueban desde tests/qa.mjs.
import { hasEnded } from "./visits";

export type ClosingState = "pending" | "expected" | "unclosed" | "done" | "excluded";

type Closable = { status: string; date: string; time: string; completedAt?: string | null; noShowAt?: string | null };

/** false: la base no tiene la columna `completed_at`; el panel sigue como antes. */
export function tracksClosing(appointments: Closable[]): boolean {
  return appointments.some((appointment) => appointment.completedAt !== undefined);
}

/** El lunes de la semana de `date` ("AAAA-MM-DD"). */
export function mondayOf(date: string): string {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

export function closingState(appointment: Closable, durationMinutes: number, now = new Date()): ClosingState {
  if (appointment.status === "cancelled" || appointment.noShowAt) return "excluded";
  if (appointment.completedAt) return "done";
  // Sin confirmar: no cuenta, haya pasado o no.
  if (appointment.status === "pending") return "pending";
  return hasEnded(appointment.date, appointment.time, durationMinutes, now) ? "unclosed" : "expected";
}
