// Pasos de confirmar una reserva del público, iguales en la reserva del sitio y en Explorar.
import { HONEYPOT_MESSAGE, LIMIT_MESSAGE, countBooking, limitReached, remainingWait } from "./bookingGuard";
import { createPublicBooking, validateBookingDetails, type BookingInput, type BookingResult } from "./bookings";
import { saveLastBooking } from "./lastBooking";
import { bookingCode, saveMyBooking, type SavedBooking } from "./myBookings";
import { bookingMemoryKey, readPref, writePref } from "./panelPrefs";

/** Lo que la persona puede corregir, sin esperas. `trap` es el campo trampa. */
export function checkBookingForm(customer: string, phone: string, trap: string): string | null {
  const detailsError = validateBookingDetails(customer, phone);
  if (detailsError) return detailsError;
  if (trap.trim()) return HONEYPOT_MESSAGE;
  return limitReached(phone) ? LIMIT_MESSAGE : null;
}

/** Los datos que la persona pidió recordar en este navegador. */
export function readBookingMemory(): { customer: string; phone: string } | null {
  try {
    const data = JSON.parse(readPref(bookingMemoryKey) ?? "null");
    return typeof data?.customer === "string" && typeof data?.phone === "string" ? data : null;
  } catch {
    return null;
  }
}

export async function sendBooking(options: {
  input: BookingInput;
  /** Cuándo se abrió el formulario: no se confirma antes de unos segundos. */
  openedAt: number;
  remember: boolean;
  details: Pick<SavedBooking, "business" | "city" | "address" | "whatsapp" | "mapsQuery" | "service" | "staff" | "duration">;
}): Promise<BookingResult> {
  const { input, openedAt, remember, details } = options;
  const wait = remainingWait(openedAt);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

  const result = await createPublicBooking(input);
  if (!result.ok) return result;

  countBooking(input.phone);
  // Si tildó recordar se guardan; si lo destildó, se borran los que había.
  writePref(bookingMemoryKey, remember ? JSON.stringify({ customer: input.customer.trim(), phone: input.phone.trim() }) : null);
  // Para la página "Mis turnos": sin nombre ni teléfono, solo en este navegador.
  const { slug, date, time, staffId, serviceId } = input;
  saveMyBooking({ code: bookingCode({ slug, date, time, staffId, serviceId }), slug, date, time, ...details });
  // Para "Reservar de nuevo" en el sitio del negocio: el último servicio y profesional.
  saveLastBooking(slug, { serviceId, staffId, service: details.service, staff: details.staff });
  return result;
}
