import { businessDbId, staffDbId } from "./dbIds";
import { isSupabaseConfigured, supabase } from "./supabase";
import { withTimeout } from "./storage";

export type TakenSlot = { start: number; end: number }; // en minutos desde las 00:00

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// Horarios ya ocupados de un profesional en una fecha. Usa la función `taken_slots` de Supabase,
// que devuelve solo horas y duraciones (nunca nombres ni teléfonos de clientas).
// Si la base no responde, devuelve [] y la reserva igual se valida al confirmar.
export async function getTakenSlots(slug: string, siteStaffId: number, date: string): Promise<TakenSlot[]> {
  const businessId = businessDbId(slug);

  if (!isSupabaseConfigured || !businessId) {
    return [];
  }

  try {
    const { data, error } = await withTimeout(
      Promise.resolve(
        supabase.rpc("taken_slots", {
          p_business: businessId,
          p_staff: staffDbId(slug, siteStaffId),
          p_date: date,
        })
      ),
      3000
    );

    if (error || !Array.isArray(data)) {
      return [];
    }

    return data.map((row: { slot_time: string; duration: number }) => {
      const start = timeToMinutes(row.slot_time);
      return { start, end: start + Number(row.duration) };
    });
  } catch {
    return [];
  }
}
