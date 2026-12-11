// Reglas para que un turno cerrado no se pueda "arreglar" después (tarea 290): protegen las reseñas.
// - Con reseña (recibida o ya pedida por WhatsApp) el turno queda bloqueado: nada lo cambia ni lo borra.
// - "Realizado" y "No asistió" se pueden deshacer solo durante 30 minutos (por si se tocó por error).
// - Un turno realizado o "No asistió" no se elimina: se archiva (se oculta de la lista, no se borra).
// Desde el 11/12 la base también lo exige (tarea 291, docs/reseñas-protegidas-sql.md): el panel oculta
// los botones y, si igual llega un cambio prohibido, muestra el mensaje de la base (tarea 292).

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

// ---- Lo que la base rechaza (los mismos mensajes que docs/reseñas-protegidas-sql.md) ----
// En Modo ejemplo no hay base: el panel simula estos rechazos en pantalla.

export const DB_RULE_MESSAGES = {
  reviewedChange: "Este turno tiene una reseña y no se puede cambiar.",
  reviewedDelete: "Este turno tiene una reseña y no se puede borrar.",
  closedDelete: "Un turno Realizado o No asistió no se borra: se archiva.",
  pastDelete: "Un turno que ya pasó no se borra: se archiva.",
  doneSealed: "Pasaron más de 30 minutos desde que se marcó Realizado: el turno quedó cerrado.",
  noShowSealed: "Pasaron más de 30 minutos desde que se marcó No asistió: el turno quedó cerrado.",
} as const;

type RuleAppointment = Closable & { status: string; date: string };

/** La base no deja borrarlo (Realizado, No asistió o confirmado que ya pasó): solo se archiva. */
export function mustArchive(appointment: RuleAppointment, today: string): boolean {
  return Boolean(appointment.completedAt || appointment.noShowAt) || (appointment.status === "confirmed" && appointment.date < today);
}

/**
 * Qué respondería la base a un cambio: el mensaje si lo rechaza, o null si lo acepta.
 * "change" es cambiar el estado o el cierre; archivar siempre se acepta.
 */
export function ruleRejection(
  appointment: RuleAppointment,
  kind: "change" | "delete",
  reviewed: boolean,
  today: string,
  now = Date.now()
): string | null {
  if (reviewed) return kind === "delete" ? DB_RULE_MESSAGES.reviewedDelete : DB_RULE_MESSAGES.reviewedChange;
  if (kind === "delete") {
    if (appointment.completedAt || appointment.noShowAt) return DB_RULE_MESSAGES.closedDelete;
    return mustArchive(appointment, today) ? DB_RULE_MESSAGES.pastDelete : null;
  }
  if (appointment.completedAt && !withinUndoWindow(appointment.completedAt, now)) return DB_RULE_MESSAGES.doneSealed;
  if (appointment.noShowAt && !withinUndoWindow(appointment.noShowAt, now)) return DB_RULE_MESSAGES.noShowSealed;
  return null;
}

// ---- Historial de cambios de estado ----
// Con la base real lo anota la base (appointment_status_log); en Modo ejemplo, este navegador.

export type StatusLogEntry = {
  id: number;
  customer: string;
  date: string;
  time: string;
  from: string;
  to: string;
  at: string;
  /** "db" = lo anotó la base; sin dato = este panel. */
  source?: "db";
};

const STATUS_LABELS: Record<string, string> = { pending: "Pendiente", confirmed: "Confirmado", cancelled: "Cancelado" };

type LogRow = { appointment_id: number; changed_at: string; field: string; old_value: string | null; new_value: string | null };
type LogAppointment = Closable & { id: number; customer: string; date: string; time: string; status: string };

/** Pasa una fila del historial de la base al formato del panel ("Realizado → Archivado"). */
export function logEntryFromDb(row: LogRow, appointments: LogAppointment[]): StatusLogEntry {
  const appointment = appointments.find((item) => item.id === row.appointment_id);
  const yes = (value: string | null) => value === "sí" || value === "si";
  const current = appointment ? stateLabel(appointment) : "Turno";
  let from = row.old_value ?? "";
  let to = row.new_value ?? "";
  if (row.field === "status") {
    from = STATUS_LABELS[from] ?? from;
    to = STATUS_LABELS[to] ?? to;
  } else if (row.field === "completed" || row.field === "no_show") {
    const mark = row.field === "completed" ? "Realizado" : "No asistió";
    [from, to] = yes(row.new_value) ? ["Sin cerrar", mark] : [mark, "Sin cerrar"];
  } else if (row.field === "archived") {
    [from, to] = yes(row.new_value) ? [current, "Archivado"] : ["Archivado", current];
  } else if (row.field === "deleted") {
    from = STATUS_LABELS[from] ?? (from || current);
    to = "Eliminado";
  }
  return {
    id: row.appointment_id,
    customer: appointment?.customer ?? `Turno n.º ${row.appointment_id}`,
    date: appointment?.date ?? "",
    time: appointment?.time ?? "",
    from,
    to,
    at: row.changed_at,
    source: "db",
  };
}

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
