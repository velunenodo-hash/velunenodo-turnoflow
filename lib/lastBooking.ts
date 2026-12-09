// "Reservar de nuevo": el último servicio y profesional que esta persona eligió en cada negocio. Se guarda
// solo en el navegador, por negocio, sin nombre ni teléfono. Con el almacenamiento bloqueado, o con datos
// rotos, simplemente no hay tarjeta y nada se rompe.
import { readPref, writePref } from "./panelPrefs";

export const lastBookingKey = (slug: string) => `tf-ultimo-turno-${slug}`;
export const lastBookingHiddenKey = (slug: string) => `tf-ultimo-turno-oculto-${slug}`;

export type LastBooking = { serviceId: number; staffId: number; service: string; staff: string };

const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 120;

/** Interpreta el texto guardado; con cualquier dato roto devuelve null. */
export function parseLastBooking(raw: string | null): LastBooking | null {
  if (!raw) return null;
  try {
    const item: unknown = JSON.parse(raw);
    if (typeof item !== "object" || item === null) return null;
    const { serviceId, staffId, service, staff } = item as Record<string, unknown>;
    return isId(serviceId) && isId(staffId) && isText(service) && isText(staff) ? { serviceId, staffId, service, staff } : null;
  } catch {
    return null;
  }
}

export const readLastBooking = (slug: string) => parseLastBooking(readPref(lastBookingKey(slug)));

/** Se llama al confirmar un turno: guarda la elección y vuelve a mostrar la tarjeta si estaba oculta. */
export function saveLastBooking(slug: string, booking: LastBooking) {
  writePref(lastBookingKey(slug), JSON.stringify(booking));
  writePref(lastBookingHiddenKey(slug), null);
}

export const hideLastBooking = (slug: string) => writePref(lastBookingHiddenKey(slug), "si");
export const isLastBookingHidden = (slug: string) => readPref(lastBookingHiddenKey(slug)) !== null;
