// Reglas para que un turno cerrado no se pueda "arreglar" después (tarea 290): protegen las reseñas.
// - Con reseña (recibida o ya pedida por WhatsApp) el turno queda bloqueado: nada lo cambia ni lo borra.
// - "Realizado" y "No asistió" se pueden deshacer solo durante 30 minutos (por si se tocó por error).
// - Un turno realizado o "No asistió" no se elimina: se archiva (se oculta de la lista, no se borra).
// La base todavía no lo exige (eso es la tarea 291): acá solo se ocultan los botones del panel.

export const UNDO_WINDOW_MINUTES = 30;
const UNDO_WINDOW_MS = UNDO_WINDOW_MINUTES * 60 * 1000;

type Closable = { completedAt?: string | null; noShowAt?: string | null };

export type AppointmentLock = {
  /** Tiene reseña recibida o pedida: no se puede cambiar ni borrar. */
  reviewed: boolean;
  /** Cómo quedó cerrado (o null si todavía no se cerró). */
  closedAs: "done" | "noShow" | null;
  /** Cerrado y dentro de los 30 minutos: todavía se puede deshacer. */
  canUndo: boolean;
  /** Cerrado y pasados los 30 minutos (sin reseña): ya no se cambia, pero se puede archivar. */
  sealed: boolean;
};

/** true mientras no pasaron 30 minutos desde la marca. Una fecha inválida no da margen. */
export function withinUndoWindow(stamp: string | null | undefined, now = Date.now()): boolean {
  if (!stamp) return false;
  const time = new Date(stamp).getTime();
  if (Number.isNaN(time)) return false;
  return now - time < UNDO_WINDOW_MS && now - time > -UNDO_WINDOW_MS;
}

export function appointmentLock(appointment: Closable, reviewed: boolean, now = Date.now()): AppointmentLock {
  const closedAs = appointment.completedAt ? "done" : appointment.noShowAt ? "noShow" : null;
  const stamp = closedAs === "done" ? appointment.completedAt : appointment.noShowAt;
  const canUndo = closedAs !== null && !reviewed && withinUndoWindow(stamp, now);
  return { reviewed, closedAs, canUndo, sealed: closedAs !== null && !reviewed && !canUndo };
}

/** Minutos que quedan para deshacer (redondeado hacia arriba), o 0. */
export function undoMinutesLeft(appointment: Closable, now = Date.now()): number {
  const stamp = appointment.completedAt || appointment.noShowAt;
  if (!withinUndoWindow(stamp, now)) return 0;
  return Math.max(1, Math.ceil((new Date(stamp as string).getTime() + UNDO_WINDOW_MS - now) / 60000));
}

// ---- Historial de cambios de estado (por ahora en este navegador) ----

export type StatusLogEntry = { id: number; customer: string; date: string; time: string; from: string; to: string; at: string };

/** Nombre del estado tal como se ve en el panel. */
export function stateLabel(appointment: Closable & { status: string }): string {
  if (appointment.status === "cancelled") return "Cancelado";
  if (appointment.completedAt) return "Realizado";
  if (appointment.noShowAt) return "No asistió";
  return appointment.status === "confirmed" ? "Confirmado" : "Pendiente";
}

export const MAX_LOG = 200;

export function parseLog(raw: string | null): StatusLogEntry[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (item): item is StatusLogEntry =>
        !!item && typeof item === "object" && typeof item.id === "number" && typeof item.from === "string" && typeof item.to === "string" && typeof item.at === "string"
    );
  } catch {
    return [];
  }
}

export function parseIds(raw: string | null): number[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(saved) ? saved.filter((item): item is number => typeof item === "number") : [];
  } catch {
    return [];
  }
}
