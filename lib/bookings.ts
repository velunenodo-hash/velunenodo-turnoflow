import { businessDbId, serviceDbId, staffDbId } from "./dbIds";
import { isSupabaseConfigured, supabase } from "./supabase";
import { withTimeout } from "./storage";

export type BookingInput = {
  slug: string;
  serviceId: number; // id del sitio (data/businesses.ts)
  staffId: number; // id del sitio
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  customer: string;
  phone: string;
};

export type BookingResult = { ok: true } | { ok: false; message: string };

export function validateBookingDetails(customer: string, phone: string): string | null {
  if (customer.trim().length < 2) return "Escribí tu nombre.";
  if (phone.replace(/\D/g, "").length < 8) return "Escribí un teléfono válido (con código de área).";
  return null;
}

// Guarda la reserva del sitio público como turno "pendiente" en Supabase.
export async function createPublicBooking(input: BookingInput): Promise<BookingResult> {
  const detailsError = validateBookingDetails(input.customer, input.phone);
  if (detailsError) return { ok: false, message: detailsError };

  const today = new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD en hora local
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
          customer_phone: input.phone.trim(),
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
        return { ok: false, message: "Ese horario ya fue reservado. Volvé atrás y elegí otro." };
      }
      console.warn("No se pudo guardar la reserva:", error);
      return { ok: false, message: "No pudimos guardar tu reserva. Probá de nuevo en unos minutos." };
    }

    return { ok: true };
  } catch (error) {
    console.warn("No se pudo guardar la reserva:", error);
    return { ok: false, message: "No pudimos guardar tu reserva. Probá de nuevo en unos minutos." };
  }
}
