import { toLocalISODate } from "./dates";
import { businessDbId, serviceDbId, staffDbId } from "./dbIds";
import { isSupabaseConfigured, supabase } from "./supabase";
import { withTimeout } from "./storage";
import { validatePersonName, validatePhoneNumber } from "./validation";
import { normalizeArPhone } from "./whatsapp";
import { logWarning } from "./log";

export type BookingInput = {
  slug: string;
  serviceId: number; // id del sitio (data/businesses.ts)
  staffId: number; // id del sitio
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  customer: string;
  phone: string;
};

// `reason: "taken"`: el horario ya lo ocupó otra persona (la pantalla ofrece horarios cercanos).
// `reason: "limit"`: el negocio llegó al tope de reservas del mes (la pantalla ofrece WhatsApp).
export type BookingResult = { ok: true } | { ok: false; message: string; reason?: "taken" | "limit" };

export function validateBookingDetails(customer: string, phone: string): string | null {
  return validatePersonName(customer) ?? validatePhoneNumber(phone);
}

// Guarda la reserva del sitio público como turno "pendiente" en Supabase.
export async function createPublicBooking(input: BookingInput): Promise<BookingResult> {
  const detailsError = validateBookingDetails(input.customer, input.phone);
  if (detailsError) return { ok: false, message: detailsError };

  const today = toLocalISODate();
  if (input.date < today) return { ok: false, message: "Esa fecha ya pasó. Volvé atrás y elegí otra." };

  const businessId = businessDbId(input.slug);
  if (!businessId) return { ok: false, message: "Negocio desconocido." };

  if (!isSupabaseConfigured) {
    return { ok: false, message: "La reserva online no está disponible en este momento. Probá más tarde." };
  }

  try {
    const { error } = await withTimeout(
      Promise.resolve(
        supabase.from("appointments").insert({
          business_id: businessId,
          customer: input.customer.trim(),
          // Se guarda normalizado (+549...): el negocio lo usa para el link de WhatsApp.
          customer_phone: `+${normalizeArPhone(input.phone)}`,
          date: input.date,
          time: input.time,
          status: "pending",
          service_id: serviceDbId(input.slug, input.serviceId),
          staff_id: staffDbId(input.slug, input.staffId),
        })
      )
    );

    if (error) {
      // 23505 = el índice único de la base: ese profesional ya tiene un turno en ese horario
      if (error.code === "23505") {
        return { ok: false, message: "Ese horario ya no está: lo reservó otra persona.", reason: "taken" };
      }
      // La base rechaza con este código cuando el plan gratis llegó a su tope (docs/planes-sql.md).
      if (error.message?.includes("limite_mensual_alcanzado")) {
        const month = input.date.slice(0, 7) === today.slice(0, 7) ? "este" : "ese";
        return { ok: false, message: `Este negocio ya completó sus reservas online de ${month} mes.`, reason: "limit" };
      }
      logWarning("No se pudo guardar la reserva", error);
      return { ok: false, message: "No pudimos guardar tu reserva. Probá de nuevo en unos minutos." };
    }

    return { ok: true };
  } catch (error) {
    logWarning("No se pudo guardar la reserva", error);
    return { ok: false, message: "No pudimos guardar tu reserva. Probá de nuevo en unos minutos." };
  }
}
