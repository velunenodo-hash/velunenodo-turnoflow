// Freno contra reservas automáticas, sin guardar nada nuevo en la base.
// Todo vive en el navegador de quien reserva: sirve contra robots simples y errores de dedo,
// no contra alguien que le mande pedidos a mano a la base (ver docs/seguridad.md).
import { toLocalISODate } from "./dates";
import { readPref, writePref } from "./panelPrefs";

/** Tiempo mínimo entre abrir el formulario y confirmar. */
export const MIN_FORM_MS = 3000;
/** Reservas por teléfono y por día en este navegador. */
export const MAX_BOOKINGS_PER_PHONE_DAY = 3;

export const HONEYPOT_FIELD = "website";

export const HONEYPOT_MESSAGE = "No pudimos enviar tu reserva. Recargá la página y probá de nuevo.";

export const LIMIT_MESSAGE = `Ya hiciste ${MAX_BOOKINGS_PER_PHONE_DAY} reservas hoy con este teléfono. Si necesitás otro turno, escribile al negocio por WhatsApp o probá mañana.`;

const keyFor = (phone: string, day: string) => `tf-reservas-${day}-${phone.replace(/\D/g, "")}`;

export function bookingsToday(phone: string, day = toLocalISODate()): number {
  const count = Number(readPref(keyFor(phone, day)));
  return Number.isFinite(count) && count > 0 ? count : 0;
}

export function limitReached(phone: string, day = toLocalISODate()): boolean {
  return bookingsToday(phone, day) >= MAX_BOOKINGS_PER_PHONE_DAY;
}

export function countBooking(phone: string, day = toLocalISODate()) {
  writePref(keyFor(phone, day), String(bookingsToday(phone, day) + 1));
}

/** Milisegundos que faltan para cumplir el mínimo desde que se abrió el formulario. */
export const remainingWait = (openedAt: number, now = Date.now()) => Math.max(0, MIN_FORM_MS - (now - openedAt));
